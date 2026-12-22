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

        /// <summary>
        /// The most document values kept per user. Each store replaces the least recently used beyond this, so a user editing
        /// for a long time, or posting in a loop, holds a bounded amount of memory. It leaves room for a few
        /// documents open in other tabs.
        /// </summary>
        internal const int MaxEntriesPerUser = 5;

        /// <summary>
        /// The largest request body the store endpoint accepts. Block editor values, the largest ones, are not sent.
        /// </summary>
        internal const long MaxRequestBytes = 2 * 1024 * 1024;

        private readonly IAppPolicyCache _runtimeCache;
        private readonly IJsonSerializer _jsonSerializer;
        private readonly IContentTypeService _contentTypeService;
        private readonly IBlockDataConverter _blockDataConverter;
        private readonly IPublishedValueFallback _publishedValueFallback;
        private readonly IPublishedModelFactory _publishedModelFactory;
        private readonly IVariationContextAccessor _variationContextAccessor;

        public PreviewDocumentValuesService(
            AppCaches appCaches,
            IJsonSerializer jsonSerializer,
            IContentTypeService contentTypeService,
            IBlockDataConverter blockDataConverter,
            IPublishedValueFallback publishedValueFallback,
            IPublishedModelFactory publishedModelFactory,
            IVariationContextAccessor variationContextAccessor)
        {
            _runtimeCache = appCaches.RuntimeCache;
            _jsonSerializer = jsonSerializer;
            _contentTypeService = contentTypeService;
            _blockDataConverter = blockDataConverter;
            _publishedValueFallback = publishedValueFallback;
            _publishedModelFactory = publishedModelFactory;
            _variationContextAccessor = variationContextAccessor;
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
            UserEntries entries = GetUserEntries(userKey);
            lock (entries)
            {
                entries.Add(key, values);
            }

            return key;
        }

        /// <summary>
        /// Reads back the document values a user's editor sent.
        /// </summary>
        /// <returns>The values, or <c>null</c> when they expired, were replaced, were stored on another server or belong to another user.</returns>
        public PreviewDocumentValues? Get(Guid userKey, Guid key)
        {
            if (_runtimeCache.Get(CacheKey(userKey)) is not UserEntries entries)
                return null;

            lock (entries)
            {
                return entries.Get(key);
            }
        }

        private UserEntries GetUserEntries(Guid userKey)
            => _runtimeCache.GetCacheItem(CacheKey(userKey), () => new UserEntries(), Lifetime, isSliding: true)!;

        /// <summary>
        /// Overlays the editor's values on content of the same document type.
        /// </summary>
        /// <param name="content">The saved content.</param>
        /// <param name="values">The editor's unsaved values.</param>
        /// <param name="culture">The culture the preview renders in.</param>
        /// <param name="isStandIn">
        /// Whether <paramref name="content"/> is another document, standing in for one that is not saved yet. Nothing of
        /// that document's own values shows then: a property the editor has not filled in is empty.
        /// </param>
        /// <returns>The overlaid content, or <paramref name="content"/> when the values are for another document type.</returns>
        public IPublishedContent Apply(IPublishedContent content, PreviewDocumentValues values, string? culture, bool isStandIn = false)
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

            // A detached element of the document's type converts the values with the normal value converters. It gets no
            // cache manager: every render makes a new element, so its values would pile up in the site's elements cache.
            var element = new PublishedElement(content.ContentType, Guid.NewGuid(), sourceValues, previewing: true, PropertyCacheLevel.None, variationContext, cacheManager: null);
            PublishedElement? blank = isStandIn
                ? new PublishedElement(content.ContentType, Guid.NewGuid(), [], previewing: true, PropertyCacheLevel.None, variationContext, cacheManager: null)
                : null;

            var overlay = new UnsavedDocumentOverlay(
                content,
                _publishedValueFallback,
                name,
                property =>
                {
                    IPublishedProperty saved = blank?.GetProperty(property.Alias) ?? property;
                    return sourceValues.ContainsKey(property.Alias) && element.GetProperty(property.Alias) is IPublishedProperty unsaved
                        ? new UnsavedDocumentProperty(saved, unsaved, _variationContextAccessor, culture)
                        : saved;
                },
                isStandIn);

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

        private static string CacheKey(Guid userKey)
            => string.Format(Constants.CacheKeys.DocumentValues, userKey);

        /// <summary>
        /// One user's most recently used document values, least recent first. Callers lock it.
        /// </summary>
        private sealed class UserEntries
        {
            private readonly LinkedList<(Guid Key, PreviewDocumentValues Values)> _entries = new();

            public void Add(Guid key, PreviewDocumentValues values)
            {
                _entries.AddLast((key, values));
                while (_entries.Count > MaxEntriesPerUser)
                    _entries.RemoveFirst();
            }

            public PreviewDocumentValues? Get(Guid key)
            {
                for (LinkedListNode<(Guid Key, PreviewDocumentValues Values)>? node = _entries.First; node != null; node = node.Next)
                {
                    if (node.Value.Key != key)
                        continue;

                    // Values that are still in use outlive ones that are not.
                    _entries.Remove(node);
                    _entries.AddLast(node);
                    return node.Value.Values;
                }

                return null;
            }
        }
    }
}
