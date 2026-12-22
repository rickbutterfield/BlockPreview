using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Extensions;

namespace Umbraco.Community.BlockPreview.Helpers
{
    /// <summary>
    /// A property that returns the editor's unsaved value for the culture being previewed, and the saved value for
    /// any other culture or segment a view asks for.
    /// </summary>
    internal sealed class UnsavedDocumentProperty : IPublishedProperty
    {
        private readonly IPublishedProperty _saved;
        private readonly IPublishedProperty _unsaved;
        private readonly IVariationContextAccessor _variationContextAccessor;
        private readonly string? _culture;

        /// <summary>
        /// Initializes a new instance of the <see cref="UnsavedDocumentProperty"/> class.
        /// </summary>
        /// <param name="saved">The saved property.</param>
        /// <param name="unsaved">The property that holds the editor's value. It has one value, whatever culture it is asked for.</param>
        /// <param name="variationContextAccessor">Gives the culture and segment of a call that names none.</param>
        /// <param name="culture">The culture the unsaved value is in.</param>
        public UnsavedDocumentProperty(IPublishedProperty saved, IPublishedProperty unsaved, IVariationContextAccessor variationContextAccessor, string? culture)
        {
            _saved = saved;
            _unsaved = unsaved;
            _variationContextAccessor = variationContextAccessor;
            _culture = culture;
        }

        /// <inheritdoc />
        public IPublishedPropertyType PropertyType => _saved.PropertyType;

        /// <inheritdoc />
        public string Alias => _saved.Alias;

        /// <inheritdoc />
        public bool HasValue(string? culture = null, string? segment = null)
            => Pick(culture, segment).HasValue(culture, segment);

        /// <inheritdoc />
        public object? GetSourceValue(string? culture = null, string? segment = null)
            => Pick(culture, segment).GetSourceValue(culture, segment);

        /// <inheritdoc />
        public object? GetValue(string? culture = null, string? segment = null)
            => Pick(culture, segment).GetValue(culture, segment);

        /// <inheritdoc />
        public object? GetDeliveryApiValue(bool expanding, string? culture = null, string? segment = null)
            => Pick(culture, segment).GetDeliveryApiValue(expanding, culture, segment);

        private IPublishedProperty Pick(string? culture, string? segment)
        {
            ContentVariation variations = PropertyType.Variations;
            _variationContextAccessor.ContextualizeVariation(variations, Alias, ref culture, ref segment);

            bool sameCulture = !variations.VariesByCulture() || string.Equals(culture, _culture, StringComparison.OrdinalIgnoreCase);
            bool defaultSegment = !variations.VariesBySegment() || string.IsNullOrEmpty(segment);

            return sameCulture && defaultSegment ? _unsaved : _saved;
        }
    }
}
