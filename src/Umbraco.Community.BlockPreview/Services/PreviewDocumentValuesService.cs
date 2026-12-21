using Umbraco.Cms.Core.Cache;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Models.Blocks;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.PublishedCache;
using Umbraco.Cms.Core.Serialization;
using Umbraco.Cms.Core.Services;
using Umbraco.Community.BlockPreview.Helpers;
using Umbraco.Community.BlockPreview.Interfaces;
using Umbraco.Community.BlockPreview.Models;
using Umbraco.Extensions;

namespace Umbraco.Community.BlockPreview.Services
{
    /// <summary>
    /// Keeps the editor's unsaved document values for a short while and overlays them on the content a preview
    /// renders with.
    /// </summary>
    /// <remarks>
    /// The backoffice posts the values once per change and every block preview then refers to them by key,
    /// so a page with many blocks does not send the whole document with each block.
    /// </remarks>
    internal sealed class PreviewDocumentValuesService
    {
        /// <summary>
        /// How long stored values live after their last use. The backoffice posts them again whenever they change.
        /// </summary>
        internal static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(20);

        private readonly IAppPolicyCache _runtimeCache;
        private readonly IJsonSerializer _jsonSerializer;
        private readonly IContentTypeService _contentTypeService;
        private readonly IBlockDataConverter _blockDataConverter;
        private readonly IPublishedValueFallback _publishedValueFallback;
        private readonly IPublishedModelFactory _publishedModelFactory;
        private readonly IVariationContextAccessor _variationContextAccessor;
        private readonly ICacheManager _cacheManager;

        public PreviewDocumentValuesService(
            AppCaches appCaches,
            IJsonSerializer jsonSerializer,
            IContentTypeService contentTypeService,
            IBlockDataConverter blockDataConverter,
            IPublishedValueFallback publishedValueFallback,
            IPublishedModelFactory publishedModelFactory,
            IVariationContextAccessor variationContextAccessor,
            ICacheManager cacheManager)
        {
            _runtimeCache = appCaches.RuntimeCache;
            _jsonSerializer = jsonSerializer;
            _contentTypeService = contentTypeService;
            _blockDataConverter = blockDataConverter;
            _publishedValueFallback = publishedValueFallback;
            _publishedModelFactory = publishedModelFactory;
            _variationContextAccessor = variationContextAccessor;
            _cacheManager = cacheManager;
        }

        /// <summary>
        /// Stores the document values a user's editor sent.
        /// </summary>
        /// <param name="userKey">The key of the backoffice user. Only this user can read the values back.</param>
        /// <param name="json">The values, as JSON.</param>
        /// <returns>The key to read the values back with, or <c>null</c> when the JSON holds no values.</returns>
        public Guid? Store(Guid userKey, string? json)
        {
            if (string.IsNullOrWhiteSpace(json))
                return null;

            PreviewDocumentValues? values = _jsonSerializer.Deserialize<PreviewDocumentValues>(json);
            if (values == null || values.DocumentTypeKey == Guid.Empty)
                return null;

            var key = Guid.NewGuid();
            _runtimeCache.Insert(CacheKey(userKey, key), () => values, Lifetime, isSliding: true);
            return key;
        }

        /// <summary>
        /// Reads back the document values a user's editor sent.
        /// </summary>
        /// <returns>The values, or <c>null</c> when they expired, were stored on another server or belong to another user.</returns>
        public PreviewDocumentValues? Get(Guid userKey, Guid key)
            => _runtimeCache.Get(CacheKey(userKey, key)) as PreviewDocumentValues;

        /// <summary>
        /// Overlays the editor's values on content of the same document type.
        /// </summary>
        /// <param name="content">The saved content.</param>
        /// <param name="values">The editor's unsaved values.</param>
        /// <param name="culture">The culture the preview renders in.</param>
        /// <returns>The overlaid content, or <paramref name="content"/> when the values are for another document type.</returns>
        public IPublishedContent Apply(IPublishedContent content, PreviewDocumentValues values, string? culture)
        {
            if (content.ContentType.Key != values.DocumentTypeKey)
                return content;

            IContentType? contentType = _contentTypeService.Get(values.DocumentTypeKey);
            if (contentType == null)
                return content;

            var propertyTypes = contentType.CompositionPropertyTypes
                .ToDictionary(propertyType => propertyType.Alias, StringComparer.OrdinalIgnoreCase);

            IReadOnlyList<PreviewDocumentPropertyValue> selected = SelectValues(
                values.Values,
                alias => propertyTypes.TryGetValue(alias, out IPropertyType? propertyType) ? propertyType.VariesByCulture() : null,
                culture);

            // The editor holds values in its own format. Run them through the property editors the same way as a
            // block's values, so the value converters get what they would read from a saved document.
            var item = new BlockItemData(Guid.NewGuid(), contentType.Key, contentType.Alias)
            {
                Values = selected
                    .Select(value => new BlockPropertyValue
                    {
                        Alias = value.Alias,
                        Value = value.Value,
                        PropertyType = propertyTypes[value.Alias],
                    })
                    .ToList(),
            };
            _blockDataConverter.FormatBlockData([item]);

            Dictionary<string, object?> sourceValues = item.Values.ToDictionary(value => value.Alias, value => value.Value, StringComparer.OrdinalIgnoreCase);
            VariationContext variationContext = _variationContextAccessor.VariationContext ?? new VariationContext(culture);
            string? name = SelectName(values.Names, culture, contentType.VariesByCulture());

            // A detached element of the document's type converts the values with the normal value converters.
            var element = new PublishedElement(content.ContentType, Guid.NewGuid(), sourceValues, previewing: true, PropertyCacheLevel.None, variationContext, _cacheManager);

            var overlay = new UnsavedDocumentOverlay(
                content,
                _publishedValueFallback,
                name,
                propertyType => sourceValues.ContainsKey(propertyType.Alias) ? element.GetProperty(propertyType.Alias) : null);

            // Wrap the overlay in the generated model, so views that cast the page to it keep working.
            return _publishedModelFactory.CreateModel(overlay) as IPublishedContent ?? overlay;
        }

        /// <summary>
        /// Picks the value of each property that applies to the culture the preview renders in.
        /// </summary>
        /// <param name="values">The values the editor sent.</param>
        /// <param name="variesByCulture">Whether a property varies by culture, or <c>null</c> when the document type has no such property.</param>
        /// <param name="culture">The culture the preview renders in.</param>
        internal static IReadOnlyList<PreviewDocumentPropertyValue> SelectValues(
            IEnumerable<PreviewDocumentPropertyValue> values,
            Func<string, bool?> variesByCulture,
            string? culture)
        {
            var selected = new Dictionary<string, PreviewDocumentPropertyValue>(StringComparer.OrdinalIgnoreCase);

            foreach (PreviewDocumentPropertyValue value in values)
            {
                // Segments are not previewed: only the default segment stands in for the saved value.
                if (string.IsNullOrWhiteSpace(value.Alias) || !string.IsNullOrEmpty(value.Segment))
                    continue;

                bool? varies = variesByCulture(value.Alias);
                if (varies == null)
                    continue;

                string? expectedCulture = varies.Value ? culture : null;
                if (value.Culture.NullOrWhiteSpaceAsNull().InvariantEquals(expectedCulture.NullOrWhiteSpaceAsNull()))
                    selected[value.Alias] = value;
            }

            return selected.Values.ToList();
        }

        /// <summary>
        /// Picks the document's name in the culture the preview renders in.
        /// </summary>
        internal static string? SelectName(IEnumerable<PreviewDocumentVariantName> names, string? culture, bool variesByCulture)
        {
            string? expectedCulture = variesByCulture ? culture : null;
            return names
                .FirstOrDefault(name => name.Culture.NullOrWhiteSpaceAsNull().InvariantEquals(expectedCulture.NullOrWhiteSpaceAsNull()))
                ?.Name;
        }

        private static string CacheKey(Guid userKey, Guid key)
            => string.Format(Constants.CacheKeys.DocumentValues, userKey, key);
    }
}
