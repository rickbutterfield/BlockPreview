using Umbraco.Cms.Core.Models.PublishedContent;

namespace Umbraco.Community.BlockPreview.Helpers
{
    /// <summary>
    /// Wraps saved content and swaps in the values the editor has not saved yet, so a preview renders what the
    /// editor sees. Nothing is written: the overlay only lives for one preview request.
    /// </summary>
    /// <remarks>
    /// The key, the position in the tree and every property the overlay does not replace still come from the
    /// wrapped content, so navigation, URLs and ancestors behave as they do for that content.
    /// </remarks>
    internal sealed class UnsavedDocumentOverlay : PublishedContentWrapped
    {
        private readonly string? _name;
        private readonly IPublishedProperty[] _properties;
        private readonly Dictionary<string, IPublishedProperty> _propertiesByAlias;

        /// <summary>
        /// Initializes a new instance of the <see cref="UnsavedDocumentOverlay"/> class.
        /// </summary>
        /// <param name="content">The saved content to overlay.</param>
        /// <param name="publishedValueFallback">The published value fallback.</param>
        /// <param name="name">The editor's name for the document. Blank keeps the saved name, unless the content is a stand-in.</param>
        /// <param name="createProperty">
        /// Gets the property that replaces a saved one. Returns <c>null</c> to keep the saved property.
        /// </param>
        /// <param name="isStandIn">Whether the content is another document, standing in for one that is not saved yet.</param>
        public UnsavedDocumentOverlay(
            IPublishedContent content,
            IPublishedValueFallback publishedValueFallback,
            string? name,
            Func<IPublishedProperty, IPublishedProperty?> createProperty,
            bool isStandIn = false)
            : base(content, publishedValueFallback)
        {
            _name = !string.IsNullOrWhiteSpace(name) ? name : isStandIn ? string.Empty : null;

            _properties = content.Properties
                .Select(property => createProperty(property) ?? property)
                .ToArray();

            _propertiesByAlias = _properties.ToDictionary(property => property.Alias, StringComparer.OrdinalIgnoreCase);
        }

        /// <inheritdoc />
        public override string Name => _name ?? base.Name;

        /// <inheritdoc />
        public override IEnumerable<IPublishedProperty> Properties => _properties;

        /// <inheritdoc />
        public override IPublishedProperty? GetProperty(string alias)
            => _propertiesByAlias.TryGetValue(alias, out IPublishedProperty? property) ? property : null;
    }
}
