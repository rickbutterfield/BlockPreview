using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PropertyEditors;

namespace Umbraco.Community.BlockPreview.Helpers
{
    /// <summary>
    /// A property that holds one value from the editor and converts it with the property's own value converter.
    /// </summary>
    /// <remarks>
    /// Umbraco's own published element is internal, and <c>IBlockElementService</c> only builds elements of element
    /// types, so neither can hold a document's values. The converted value is kept in this property and never in the
    /// site's elements cache: every render makes a new property, so its values would pile up there.
    /// </remarks>
    internal sealed class UnsavedValueProperty : PublishedPropertyBase
    {
        private readonly object? _sourceValue;
        private readonly Lazy<object?> _interValue;
        private readonly Lazy<object?> _objectValue;
        private readonly Func<IPublishedElement> _getOwner;

        /// <summary>
        /// Initializes a new instance of the <see cref="UnsavedValueProperty"/> class.
        /// </summary>
        /// <param name="propertyType">The type of the property.</param>
        /// <param name="sourceValue">The value, in the format a value converter reads from a saved document.</param>
        /// <param name="getOwner">Gets the content the property is on. Only called once a value is read.</param>
        public UnsavedValueProperty(IPublishedPropertyType propertyType, object? sourceValue, Func<IPublishedElement> getOwner)
            : base(propertyType, PropertyCacheLevel.None)
        {
            _sourceValue = sourceValue;
            _getOwner = getOwner;
            _interValue = new Lazy<object?>(() => PropertyType.ConvertSourceToInter(_getOwner(), _sourceValue, preview: true));
            _objectValue = new Lazy<object?>(() => PropertyType.ConvertInterToObject(_getOwner(), ReferenceCacheLevel, _interValue.Value, preview: true));
        }

        /// <inheritdoc />
        public override bool HasValue(string? culture = null, string? segment = null)
            => PropertyType.IsValue(_sourceValue, PropertyValueLevel.Source)
                ?? PropertyType.IsValue(_interValue.Value, PropertyValueLevel.Inter)
                ?? PropertyType.IsValue(_objectValue.Value, PropertyValueLevel.Object)
                ?? false;

        /// <inheritdoc />
        public override object? GetSourceValue(string? culture = null, string? segment = null) => _sourceValue;

        /// <inheritdoc />
        public override object? GetValue(string? culture = null, string? segment = null) => _objectValue.Value;

        /// <inheritdoc />
        public override object? GetDeliveryApiValue(bool expanding, string? culture = null, string? segment = null)
            => PropertyType.ConvertInterToDeliveryApiObject(_getOwner(), ReferenceCacheLevel, _interValue.Value, preview: true, expanding);
    }
}
