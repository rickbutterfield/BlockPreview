using Umbraco.Cms.Core.Models.PublishedContent;

namespace Umbraco.Community.BlockPreview.Helpers
{
    /// <summary>
    /// The content a preview renders with.
    /// </summary>
    /// <param name="Page">The content that stands in for the current page on the published request.</param>
    /// <param name="Content">The content that owns the block data and goes to the enrichers and the renderer.</param>
    internal readonly record struct PreviewContent(IPublishedContent? Page, IPublishedContent? Content);

    /// <summary>
    /// Resolves the content a preview renders with, including for a node that has not been saved yet.
    /// </summary>
    internal static class PreviewContentResolver
    {
        /// <summary>
        /// Resolves the page and the content for a preview.
        /// </summary>
        /// <param name="nodeKey">The key of the node being edited.</param>
        /// <param name="parentKey">The key of the node's parent, used while the node has not been saved yet.</param>
        /// <param name="getById">Looks up content by key.</param>
        /// <param name="getDocumentOfType">Finds a document of the node's own type.</param>
        public static PreviewContent Resolve(
            Guid? nodeKey,
            Guid? parentKey,
            Func<Guid, IPublishedContent?> getById,
            Func<IPublishedContent?> getDocumentOfType)
        {
            IPublishedContent? node = nodeKey.HasValue ? getById(nodeKey.Value) : null;
            if (node != null)
                return new PreviewContent(node, node);

            // A node that has not been saved yet is not in the cache. Its parent sits where the node will,
            // so the preview renders within the same site, ancestors and domain culture.
            IPublishedContent? parent = parentKey.HasValue ? getById(parentKey.Value) : null;

            // The parent usually has another document type, so it only owns the block data when no document
            // of the node's own type exists yet.
            return new PreviewContent(parent, getDocumentOfType() ?? parent);
        }

        /// <summary>
        /// Puts the editor's unsaved values on the content that represents the node being edited.
        /// </summary>
        /// <param name="preview">The resolved content.</param>
        /// <param name="nodeKey">The key of the node being edited.</param>
        /// <param name="overlay">Overlays the values on content. The flag tells whether the content is a stand-in for a new node.</param>
        /// <remarks>
        /// A saved node is both the page and the content, so they share one overlay. A new node's page is its parent,
        /// which is another document and is never overlaid, even when it has the same type. The stand-in that owns a
        /// new node's block data is, so it never shows another document's values.
        /// </remarks>
        public static PreviewContent Overlay(PreviewContent preview, Guid nodeKey, Func<IPublishedContent, bool, IPublishedContent> overlay)
        {
            (IPublishedContent? page, IPublishedContent? content) = preview;

            if (page != null && page.Key == nodeKey)
            {
                IPublishedContent node = overlay(page, false);
                return new PreviewContent(node, node);
            }

            return content == null || ReferenceEquals(content, page)
                ? preview
                : new PreviewContent(page, overlay(content, true));
        }

        /// <summary>
        /// Limits the content a preview renders with to what the current user may browse.
        /// </summary>
        /// <param name="preview">The resolved content.</param>
        /// <param name="canBrowse">Whether the current user may browse a document.</param>
        /// <returns>The content to render with, or <c>null</c> when the user may not browse the page.</returns>
        /// <remarks>
        /// The base controller only requires back office access. Without this check any back office user could render
        /// a document's draft through a block view, including documents outside their start nodes. The page is the
        /// node itself, or its parent while the node is new, so the user must be allowed to browse it. A new node also
        /// borrows another document of its type to own the block data: when the user may not browse that one, the
        /// parent owns the block data instead, as it does when no document of the type exists.
        /// </remarks>
        public static async Task<PreviewContent?> AuthorizeAsync(PreviewContent preview, Func<IPublishedContent, Task<bool>> canBrowse)
        {
            if (preview.Page != null && !await canBrowse(preview.Page))
                return null;

            if (preview.Content != null && !ReferenceEquals(preview.Content, preview.Page) && !await canBrowse(preview.Content))
                return new PreviewContent(preview.Page, preview.Page);

            return preview;
        }
    }
}
