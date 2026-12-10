using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Community.BlockPreview.Enums;

namespace Umbraco.Community.BlockPreview.Interfaces
{
    /// <summary>
    /// Resolves the Library element behind a block whose layout item has <c>IsExternalContent</c> set, for the
    /// backoffice user making the request.
    /// </summary>
    /// <remarks>
    /// The element key comes from the client, so an implementation must check that the current user may browse the
    /// element before it returns any of its content.
    /// </remarks>
    public interface IExternalElementResolver
    {
        /// <summary>
        /// Resolves a Library element in its draft (preview) state for the current backoffice user.
        /// </summary>
        /// <param name="elementKey">The key of the Library element.</param>
        /// <returns>
        /// A successful attempt with <see cref="ExternalElementStatus.Success"/> and the element, or a failed attempt with
        /// <see cref="ExternalElementStatus.NotFound"/> or <see cref="ExternalElementStatus.NotPermitted"/> and no result.
        /// </returns>
        Task<Attempt<IPublishedElement?, ExternalElementStatus>> ResolveAsync(Guid elementKey);
    }
}
