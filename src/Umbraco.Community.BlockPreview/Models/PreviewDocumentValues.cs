namespace Umbraco.Community.BlockPreview.Models
{
    /// <summary>
    /// The unsaved values of the document being edited, as the backoffice editor holds them.
    /// </summary>
    internal sealed class PreviewDocumentValues
    {
        /// <summary>
        /// The key of the document's own document type. The values only overlay content of this type.
        /// </summary>
        public Guid DocumentTypeKey { get; set; }

        /// <summary>
        /// The document's name per culture. The invariant name has a <c>null</c> culture.
        /// </summary>
        public List<PreviewDocumentVariantName> Names { get; set; } = [];

        /// <summary>
        /// The property values, in the editor's format.
        /// </summary>
        public List<PreviewDocumentPropertyValue> Values { get; set; } = [];
    }

    /// <summary>
    /// The document's name in one culture.
    /// </summary>
    internal sealed class PreviewDocumentVariantName
    {
        /// <summary>The culture, or <c>null</c> for an invariant document.</summary>
        public string? Culture { get; set; }

        /// <summary>The name.</summary>
        public string? Name { get; set; }
    }

    /// <summary>
    /// One property value of the document, in the editor's format.
    /// </summary>
    internal sealed class PreviewDocumentPropertyValue
    {
        /// <summary>The property alias.</summary>
        public string Alias { get; set; } = string.Empty;

        /// <summary>The culture, or <c>null</c> for an invariant property.</summary>
        public string? Culture { get; set; }

        /// <summary>The segment, or <c>null</c> for the default segment.</summary>
        public string? Segment { get; set; }

        /// <summary>The value, as the property editor holds it in the backoffice.</summary>
        public object? Value { get; set; }
    }
}
