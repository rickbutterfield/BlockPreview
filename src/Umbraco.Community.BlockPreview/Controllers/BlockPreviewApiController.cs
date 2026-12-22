using Asp.Versioning;
using System.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Extensions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Umbraco.Cms.Api.Management.Routing;
using Umbraco.Cms.Core.Actions;
using Umbraco.Cms.Core.Cache;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PublishedCache;
using Umbraco.Cms.Core.Routing;
using Umbraco.Cms.Core.Security;
using Umbraco.Cms.Core.Security.Authorization;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Web;
using Umbraco.Cms.Infrastructure.HybridCache;
using Umbraco.Cms.Infrastructure.Scoping;
using Umbraco.Cms.Web.Common.Authorization;
using Umbraco.Community.BlockPreview.Enums;
using Umbraco.Community.BlockPreview.Helpers;
using Umbraco.Community.BlockPreview.Interfaces;
using Umbraco.Community.BlockPreview.Models;
using Umbraco.Community.BlockPreview.Services;
using Umbraco.Extensions;

namespace Umbraco.Community.BlockPreview.Controllers
{
    /// <summary>
    /// Represents the Block Preview API controller.
    /// </summary>
    [ApiVersion("1.0")]
    [ApiExplorerSettings(GroupName = "BlockPreview")]
    public class BlockPreviewApiController : BlockPreviewApiControllerBase
    {
        private readonly IPublishedRouter _publishedRouter;
        private readonly ILogger<BlockPreviewApiController> _logger;
        private readonly IUmbracoContextAccessor _umbracoContextAccessor;
        private readonly ContextCultureService _contextCultureService;
        private readonly IBlockPreviewService _blockPreviewService;
        private readonly ILanguageService _languageService;
        private readonly IOptions<BlockPreviewOptions> _blockPreviewSettings;
        private readonly IAppPolicyCache _runtimeCache;
        private readonly ITypeFinder _typeFinder;
        private readonly IDocumentCacheService _documentCacheService;
        private readonly IPublishedContentTypeCache _contentTypeCache;
        private readonly IScopeProvider _scopeProvider;
        private readonly IBlockPreviewRequestEnricher _requestEnricher;
        private readonly IBlockPreviewResponseEnricher _responseEnricher;
        private readonly IEntityService _entityService;

        private static readonly TimeSpan CacheDuration = TimeSpan.FromHours(1);

        /// <summary>
        /// Initializes a new instance of the <see cref="BlockPreviewApiController"/> class.
        /// </summary>
        [ActivatorUtilitiesConstructor]
        public BlockPreviewApiController(
            IPublishedRouter publishedRouter,
            ILogger<BlockPreviewApiController> logger,
            IUmbracoContextAccessor umbracoContextAccessor,
            ContextCultureService contextCultureSwitcher,
            IBlockPreviewService blockPreviewService,
            ILanguageService languageService,
            IOptions<BlockPreviewOptions> blockPreviewSettings,
            ITypeFinder typeFinder,
            AppCaches appCaches,
            IElementsCache elementsCache,
            IDocumentCacheService documentCacheService,
            IPublishedContentTypeCache contentTypeCache,
            IScopeProvider scopeProvider,
            IBlockPreviewRequestEnricher requestEnricher,
            IBlockPreviewResponseEnricher responseEnricher,
            IEntityService entityService)
        {
            _publishedRouter = publishedRouter;
            _logger = logger;
            _umbracoContextAccessor = umbracoContextAccessor;
            _contextCultureService = contextCultureSwitcher;
            _blockPreviewService = blockPreviewService;
            _languageService = languageService;
            _blockPreviewSettings = blockPreviewSettings;
            _typeFinder = typeFinder;
            _runtimeCache = appCaches.RuntimeCache;
            _documentCacheService = documentCacheService;
            _contentTypeCache = contentTypeCache;
            _scopeProvider = scopeProvider;
            _requestEnricher = requestEnricher;
            _responseEnricher = responseEnricher;
            _entityService = entityService;
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="BlockPreviewApiController"/> class.
        /// </summary>
        [Obsolete("Use the constructor with IEntityService parameter instead. Scheduled for removal in v7.")]
        public BlockPreviewApiController(
            IPublishedRouter publishedRouter,
            ILogger<BlockPreviewApiController> logger,
            IUmbracoContextAccessor umbracoContextAccessor,
            ContextCultureService contextCultureSwitcher,
            IBlockPreviewService blockPreviewService,
            ILanguageService languageService,
            IOptions<BlockPreviewOptions> blockPreviewSettings,
            ITypeFinder typeFinder,
            AppCaches appCaches,
            IElementsCache elementsCache,
            IDocumentCacheService documentCacheService,
            IPublishedContentTypeCache contentTypeCache,
            IScopeProvider scopeProvider,
            IBlockPreviewRequestEnricher requestEnricher,
            IBlockPreviewResponseEnricher responseEnricher)
            : this(
                publishedRouter,
                logger,
                umbracoContextAccessor,
                contextCultureSwitcher,
                blockPreviewService,
                languageService,
                blockPreviewSettings,
                typeFinder,
                appCaches,
                elementsCache,
                documentCacheService,
                contentTypeCache,
                scopeProvider,
                requestEnricher,
                responseEnricher,
                StaticServiceProvider.Instance.GetRequiredService<IEntityService>())
        {
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="BlockPreviewApiController"/> class.
        /// </summary>
        [Obsolete("Use the constructor with IBlockPreviewResponseEnricher parameter instead. Scheduled for removal in v7.")]
        public BlockPreviewApiController(
            IPublishedRouter publishedRouter,
            ILogger<BlockPreviewApiController> logger,
            IUmbracoContextAccessor umbracoContextAccessor,
            ContextCultureService contextCultureSwitcher,
            IBlockPreviewService blockPreviewService,
            ILanguageService languageService,
            IOptions<BlockPreviewOptions> blockPreviewSettings,
            ITypeFinder typeFinder,
            AppCaches appCaches,
            IElementsCache elementsCache,
            IDocumentCacheService documentCacheService,
            IPublishedContentTypeCache contentTypeCache,
            IScopeProvider scopeProvider,
            IBlockPreviewRequestEnricher requestEnricher)
            : this(
                publishedRouter,
                logger,
                umbracoContextAccessor,
                contextCultureSwitcher,
                blockPreviewService,
                languageService,
                blockPreviewSettings,
                typeFinder,
                appCaches,
                elementsCache,
                documentCacheService,
                contentTypeCache,
                scopeProvider,
                requestEnricher,
                StaticServiceProvider.Instance.GetRequiredService<IBlockPreviewResponseEnricher>(),
                StaticServiceProvider.Instance.GetRequiredService<IEntityService>())
        {
        }

        #region Public
        /// <summary>
        /// Renders a preview for a grid block using the associated Razor view or ViewComponent.
        /// </summary>
        /// <param name="blockData">The JSON content data of the block.</param>
        /// <param name="nodeKey">The <see cref="Guid"/> that represents the Umbraco node.</param>
        /// <param name="blockEditorAlias">The alias of the block editor</param>
        /// <param name="contentElementAlias">The alias of the content being rendered</param>
        /// <param name="culture">The current culture</param>
        /// <param name="documentTypeUnique">The <see cref="Guid"/> that represents the Umbraco node</param>
        /// <param name="contentUdi">The <see cref="Cms.Core.Udi"/> that represents the content element</param>
        /// <param name="settingsUdi">The <see cref="Cms.Core.Udi"/> that represents the settings element</param>
        /// <param name="blockIndex">The <see cref="int"/> that represents the block index</param>
        /// <param name="parentKey">The key of the node's parent, used while the node has not been saved yet</param>
        /// <param name="documentValuesKey">The key of the editor's unsaved document values, from <see cref="StoreDocumentValues"/></param>
        /// <returns>The markup to render in the preview.</returns>
        [HttpPost("preview/grid")]
        [MapToApiVersion("1.0")]
        [ProducesResponseType(typeof(string), 200)]
        public async Task<IActionResult> PreviewGridBlock(
            [FromBody] string blockData,
            [FromQuery] Guid nodeKey = default,
            [FromQuery] string blockEditorAlias = "",
            [FromQuery] string contentElementAlias = "",
            [FromQuery] string? culture = "",
            [FromQuery] Guid documentTypeUnique = default,
            [FromQuery] string contentUdi = "",
            [FromQuery] string? settingsUdi = default,
            [FromQuery] int? blockIndex = 0,
            [FromQuery] Guid? parentKey = null,
            [FromQuery] Guid? documentValuesKey = null)
        {
            string markup;

            if (CheckGeneratedModelsExist())
            {
                try
                {
                    PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey));
                    if (previewContent == null)
                        return StatusCode(StatusCodes.Status403Forbidden);

                    (IPublishedContent? page, IPublishedContent? content) = previewContent.Value;

                    string? currentCulture = await GetCurrentCulture(culture, page ?? content);
                    _contextCultureService.SetCulture(currentCulture ?? string.Empty);

                    (page, content) = ApplyDocumentValues(page, content, nodeKey, documentValuesKey, currentCulture);

                    await SetupPublishedRequest(currentCulture, page);

                    await _requestEnricher.EnrichAsync(HttpContext, content, blockEditorAlias, contentElementAlias, contentUdi, settingsUdi, blockIndex);

                    markup = await _blockPreviewService.RenderGridBlock(blockData, content!, ControllerContext, blockEditorAlias, documentTypeUnique, contentUdi, settingsUdi, blockIndex);

                    markup = await _responseEnricher.EnrichAsync(markup, HttpContext, content, blockEditorAlias, contentElementAlias, contentUdi, settingsUdi, blockIndex);
                }
                catch (Exception ex)
                {
                    markup = string.Format(Constants.ErrorMessages.ErrorTemplate, string.Format(Constants.ErrorMessages.RenderError, WebUtility.HtmlEncode(ex.Message)));
                    _logger.LogError(ex, string.Format(Constants.ErrorMessages.LoggerError, contentElementAlias));
                }
            }

            else
            {
                markup = string.Format(Constants.ErrorMessages.WarningTemplate, Constants.ErrorMessages.ModelsBuilderError);
            }

            string? cleanMarkup = PreviewMarkupCleaner.Clean(markup);
            return Ok(cleanMarkup);
        }

        /// <summary>
        /// Renders a preview for a grid block using the associated Razor view or ViewComponent.
        /// </summary>
        [NonAction]
        [Obsolete("Use the overload with parentKey instead. Scheduled for removal in v8.")]
        public Task<IActionResult> PreviewGridBlock(
            string blockData,
            Guid nodeKey,
            string blockEditorAlias,
            string contentElementAlias,
            string? culture,
            Guid documentTypeUnique,
            string contentUdi,
            string? settingsUdi,
            int? blockIndex)
            => PreviewGridBlock(blockData, nodeKey, blockEditorAlias, contentElementAlias, culture, documentTypeUnique, contentUdi, settingsUdi, blockIndex, parentKey: null);

        /// <summary>
        /// Renders a preview for a block list block using the associated Razor view or ViewComponent.
        /// </summary>
        /// <param name="blockData">The JSON content data of the block.</param>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="blockEditorAlias">The alias of the block editor</param>
        /// <param name="contentElementAlias">The alias of the content being rendered</param>
        /// <param name="culture">The current culture</param>
        /// <param name="documentTypeUnique">The <see cref="Guid"/> that represents the Umbraco node</param>
        /// <param name="contentUdi">The <see cref="Cms.Core.Udi"/> that represents the content element</param>
        /// <param name="settingsUdi">The <see cref="Cms.Core.Udi"/> that represents the settings element</param>
        /// <param name="blockIndex">The <see cref="int"/> that represents the block index</param>
        /// <param name="parentKey">The key of the node's parent, used while the node has not been saved yet</param>
        /// <param name="documentValuesKey">The key of the editor's unsaved document values, from <see cref="StoreDocumentValues"/></param>
        /// <returns>The markup to render in the preview.</returns>
        [HttpPost("preview/list")]
        [MapToApiVersion("1.0")]
        [ProducesResponseType(typeof(string), 200)]
        public async Task<IActionResult> PreviewListBlock(
            [FromBody] string blockData,
            [FromQuery] Guid nodeKey = default,
            [FromQuery] string blockEditorAlias = "",
            [FromQuery] string contentElementAlias = "",
            [FromQuery] string culture = "",
            [FromQuery] Guid documentTypeUnique = default,
            [FromQuery] string contentUdi = "",
            [FromQuery] string? settingsUdi = default,
            [FromQuery] int? blockIndex = 0,
            [FromQuery] Guid? parentKey = null,
            [FromQuery] Guid? documentValuesKey = null)
        {
            string markup;

            if (CheckGeneratedModelsExist())
            {
                try
                {
                    PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey));
                    if (previewContent == null)
                        return StatusCode(StatusCodes.Status403Forbidden);

                    (IPublishedContent? page, IPublishedContent? content) = previewContent.Value;

                    string? currentCulture = await GetCurrentCulture(culture, page ?? content);
                    _contextCultureService.SetCulture(currentCulture ?? string.Empty);

                    (page, content) = ApplyDocumentValues(page, content, nodeKey, documentValuesKey, currentCulture);

                    await SetupPublishedRequest(currentCulture, page);

                    await _requestEnricher.EnrichAsync(HttpContext, content, blockEditorAlias, contentElementAlias, contentUdi, settingsUdi, blockIndex);

                    markup = await _blockPreviewService.RenderListBlock(blockData, content!, ControllerContext, blockEditorAlias, documentTypeUnique, contentUdi, settingsUdi, blockIndex);

                    markup = await _responseEnricher.EnrichAsync(markup, HttpContext, content, blockEditorAlias, contentElementAlias, contentUdi, settingsUdi, blockIndex);
                }
                catch (Exception ex)
                {
                    markup = string.Format(Constants.ErrorMessages.ErrorTemplate, string.Format(Constants.ErrorMessages.RenderError, WebUtility.HtmlEncode(ex.Message)));
                    _logger.LogError(ex, string.Format(Constants.ErrorMessages.LoggerError, contentElementAlias));
                }
            }

            else
            {
                markup = string.Format(Constants.ErrorMessages.WarningTemplate, Constants.ErrorMessages.ModelsBuilderError);
            }

            string? cleanMarkup = PreviewMarkupCleaner.Clean(markup);
            return Ok(cleanMarkup);
        }

        /// <summary>
        /// Renders a preview for a block list block using the associated Razor view or ViewComponent.
        /// </summary>
        [NonAction]
        [Obsolete("Use the overload with parentKey instead. Scheduled for removal in v8.")]
        public Task<IActionResult> PreviewListBlock(
            string blockData,
            Guid nodeKey,
            string blockEditorAlias,
            string contentElementAlias,
            string culture,
            Guid documentTypeUnique,
            string contentUdi,
            string? settingsUdi,
            int? blockIndex)
            => PreviewListBlock(blockData, nodeKey, blockEditorAlias, contentElementAlias, culture, documentTypeUnique, contentUdi, settingsUdi, blockIndex, parentKey: null);

        /// <summary>
        /// Renders a preview for a rich text block using the associated Razor view or ViewComponent.
        /// </summary>
        /// <param name="blockData">The JSON content data of the block.</param>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="blockEditorAlias">The alias of the block editor</param>
        /// <param name="contentElementAlias">The alias of the content being rendered</param>
        /// <param name="culture">The current culture</param>
        /// <param name="documentTypeUnique">The <see cref="Guid"/> that represents the Umbraco node</param>
        /// <param name="parentKey">The key of the node's parent, used while the node has not been saved yet</param>
        /// <param name="documentValuesKey">The key of the editor's unsaved document values, from <see cref="StoreDocumentValues"/></param>
        /// <returns>The markup to render in the preview.</returns>
        [HttpPost("preview/rte")]
        [MapToApiVersion("1.0")]
        [ProducesResponseType(typeof(string), 200)]
        public async Task<IActionResult> PreviewRichTextMarkup(
            [FromBody] string blockData,
            [FromQuery] Guid nodeKey = default,
            [FromQuery] string blockEditorAlias = "",
            [FromQuery] string contentElementAlias = "",
            [FromQuery] string culture = "",
            [FromQuery] Guid documentTypeUnique = default,
            [FromQuery] Guid? parentKey = null,
            [FromQuery] Guid? documentValuesKey = null)
        {
            string markup;

            if (CheckGeneratedModelsExist())
            {
                try
                {
                    PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey));
                    if (previewContent == null)
                        return StatusCode(StatusCodes.Status403Forbidden);

                    (IPublishedContent? page, IPublishedContent? content) = previewContent.Value;

                    string? currentCulture = await GetCurrentCulture(culture, page ?? content);
                    _contextCultureService.SetCulture(currentCulture ?? string.Empty);

                    (page, content) = ApplyDocumentValues(page, content, nodeKey, documentValuesKey, currentCulture);

                    await SetupPublishedRequest(currentCulture, page);

                    await _requestEnricher.EnrichAsync(HttpContext, content, blockEditorAlias, contentElementAlias);

                    markup = await _blockPreviewService.RenderRichTextBlock(blockData, content!, ControllerContext);

                    markup = await _responseEnricher.EnrichAsync(markup, HttpContext, content, blockEditorAlias, contentElementAlias);
                }
                catch (Exception ex)
                {
                    markup = string.Format(Constants.ErrorMessages.ErrorTemplate, string.Format(Constants.ErrorMessages.RenderError, WebUtility.HtmlEncode(ex.Message)));
                    _logger.LogError(ex, string.Format(Constants.ErrorMessages.LoggerError, contentElementAlias));
                }
            }

            else
            {
                markup = string.Format(Constants.ErrorMessages.WarningTemplate, Constants.ErrorMessages.ModelsBuilderError);
            }

            string? cleanMarkup = PreviewMarkupCleaner.Clean(markup);
            return Ok(cleanMarkup);
        }

        /// <summary>
        /// Renders a preview for a rich text block using the associated Razor view or ViewComponent.
        /// </summary>
        [NonAction]
        [Obsolete("Use the overload with parentKey instead. Scheduled for removal in v8.")]
        public Task<IActionResult> PreviewRichTextMarkup(
            string blockData,
            Guid nodeKey,
            string blockEditorAlias,
            string contentElementAlias,
            string culture,
            Guid documentTypeUnique)
            => PreviewRichTextMarkup(blockData, nodeKey, blockEditorAlias, contentElementAlias, culture, documentTypeUnique, parentKey: null);

        /// <summary>
        /// Renders a preview for a single block using the associated Razor view or ViewComponent.
        /// </summary>
        /// <param name="blockData">The JSON content data of the block.</param>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="blockEditorAlias">The alias of the block editor</param>
        /// <param name="contentElementAlias">The alias of the content being rendered</param>
        /// <param name="culture">The current culture</param>
        /// <param name="documentTypeUnique">The <see cref="Guid"/> that represents the Umbraco node</param>
        /// <param name="contentUdi">The <see cref="Cms.Core.Udi"/> that represents the content element</param>
        /// <param name="settingsUdi">The <see cref="Cms.Core.Udi"/> that represents the settings element</param>
        /// <param name="blockIndex">The <see cref="int"/> that represents the block index</param>
        /// <param name="parentKey">The key of the node's parent, used while the node has not been saved yet</param>
        /// <param name="documentValuesKey">The key of the editor's unsaved document values, from <see cref="StoreDocumentValues"/></param>
        /// <returns>The markup to render in the preview.</returns>
        [HttpPost("preview/single")]
        [MapToApiVersion("1.0")]
        [ProducesResponseType(typeof(string), 200)]
        public async Task<IActionResult> PreviewSingleBlock(
            [FromBody] string blockData,
            [FromQuery] Guid nodeKey = default,
            [FromQuery] string blockEditorAlias = "",
            [FromQuery] string contentElementAlias = "",
            [FromQuery] string culture = "",
            [FromQuery] Guid documentTypeUnique = default,
            [FromQuery] string contentUdi = "",
            [FromQuery] string? settingsUdi = default,
            [FromQuery] int? blockIndex = 0,
            [FromQuery] Guid? parentKey = null,
            [FromQuery] Guid? documentValuesKey = null)
        {
            string markup;

            if (CheckGeneratedModelsExist())
            {
                try
                {
                    PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey));
                    if (previewContent == null)
                        return StatusCode(StatusCodes.Status403Forbidden);

                    (IPublishedContent? page, IPublishedContent? content) = previewContent.Value;

                    string? currentCulture = await GetCurrentCulture(culture, page ?? content);
                    _contextCultureService.SetCulture(currentCulture ?? string.Empty);

                    (page, content) = ApplyDocumentValues(page, content, nodeKey, documentValuesKey, currentCulture);

                    await SetupPublishedRequest(currentCulture, page);

                    await _requestEnricher.EnrichAsync(HttpContext, content, blockEditorAlias, contentElementAlias, contentUdi, settingsUdi, blockIndex);

                    markup = await _blockPreviewService.RenderSingleBlock(blockData, content!, ControllerContext, blockEditorAlias, documentTypeUnique, contentUdi, settingsUdi, blockIndex);

                    markup = await _responseEnricher.EnrichAsync(markup, HttpContext, content, blockEditorAlias, contentElementAlias, contentUdi, settingsUdi, blockIndex);
                }
                catch (Exception ex)
                {
                    markup = string.Format(Constants.ErrorMessages.ErrorTemplate, string.Format(Constants.ErrorMessages.RenderError, WebUtility.HtmlEncode(ex.Message)));
                    _logger.LogError(ex, string.Format(Constants.ErrorMessages.LoggerError, contentElementAlias));
                }
            }

            else
            {
                markup = string.Format(Constants.ErrorMessages.WarningTemplate, Constants.ErrorMessages.ModelsBuilderError);
            }

            string? cleanMarkup = PreviewMarkupCleaner.Clean(markup);
            return Ok(cleanMarkup);
        }

        /// <summary>
        /// Renders a preview for a single block using the associated Razor view or ViewComponent.
        /// </summary>
        [NonAction]
        [Obsolete("Use the overload with parentKey instead. Scheduled for removal in v8.")]
        public Task<IActionResult> PreviewSingleBlock(
            string blockData,
            Guid nodeKey,
            string blockEditorAlias,
            string contentElementAlias,
            string culture,
            Guid documentTypeUnique,
            string contentUdi,
            string? settingsUdi,
            int? blockIndex)
            => PreviewSingleBlock(blockData, nodeKey, blockEditorAlias, contentElementAlias, culture, documentTypeUnique, contentUdi, settingsUdi, blockIndex, parentKey: null);

        /// <summary>
        /// Stores the editor's unsaved document values for the previews to render with.
        /// </summary>
        /// <param name="documentValues">The document type key, names and property values the editor holds, as JSON.</param>
        /// <returns>The key the preview endpoints take as <c>documentValuesKey</c>, or an empty string when nothing was stored.</returns>
        /// <remarks>
        /// The values are kept in memory for a short while, for the current backoffice user only, and are never saved.
        /// </remarks>
        [HttpPost("preview/document-values")]
        [MapToApiVersion("1.0")]
        [RequestSizeLimit(PreviewDocumentValuesService.MaxRequestBytes)]
        [ProducesResponseType(typeof(string), 200)]
        public IActionResult StoreDocumentValues([FromBody] string documentValues)
        {
            Guid? userKey = GetCurrentUserKey();
            if (userKey == null)
                return Ok(string.Empty);

            try
            {
                Guid? key = HttpContext.RequestServices
                    .GetRequiredService<PreviewDocumentValuesService>()
                    .Store(userKey.Value, documentValues);

                return Ok(key?.ToString() ?? string.Empty);
            }
            catch (Exception ex)
            {
                // The previews still render without the unsaved values, so never fail the editor over them.
                _logger.LogWarning(ex, "BlockPreview: Could not read the unsaved document values");
                return Ok(string.Empty);
            }
        }

        /// <summary>
        /// Retrieves the stylesheet paths for a single block preview.
        /// </summary>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="documentTypeUnique">The unique identifier for the document type.</param>
        /// <returns>A list of stylesheet paths if configured; otherwise, an empty list.</returns>
        [HttpGet("preview/single/stylesheets")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(IEnumerable<string>))]
        public async Task<IActionResult> GetSingleBlockStylesheets(
            [FromQuery] Guid nodeKey = default,
            [FromQuery] Guid documentTypeUnique = default)
        {
            PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey: null));
            if (previewContent == null)
                return StatusCode(StatusCodes.Status403Forbidden);

            IPublishedContent? content = previewContent.Value.Content;

            await _requestEnricher.EnrichAsync(HttpContext, content);

            var stylesheetPaths = await _blockPreviewService.GetStylesheetPaths(BlockType.SingleBlock, content!, ControllerContext);

            return Ok(stylesheetPaths);
        }

        /// <summary>
        /// Loads the in-memory settings from appsettings.json
        /// </summary>
        /// <returns><see cref="BlockPreviewOptions">Block Preview settings</see></returns>
        [HttpGet("settings")]
        [ProducesResponseType(typeof(BlockPreviewOptions), 200)]
        public BlockPreviewOptions GetSettings()
        {
            var settings = _blockPreviewSettings.Value;

            // If any block type has IgnoredContentTypes configured (and ContentTypes is not set), compute ContentTypes dynamically
            if (ShouldApplyIgnoredContentTypes(settings.BlockGrid) ||
                ShouldApplyIgnoredContentTypes(settings.BlockList) ||
                ShouldApplyIgnoredContentTypes(settings.RichText) ||
                ShouldApplyIgnoredContentTypes(settings.SingleBlock))
            {
                var allElementAliases = _runtimeCache.GetCacheItem(Constants.CacheKeys.ElementAliases, () =>
                {
                    var contentTypeService = HttpContext.RequestServices.GetRequiredService<IContentTypeService>();
                    return contentTypeService.GetAll()
                        .Where(ct => ct.IsElement)
                        .Select(ct => ct.Alias)
                        .ToList();
                }, CacheDuration) ?? [];

                return new BlockPreviewOptions
                {
                    BlockGrid = ApplyIgnoredContentTypes(settings.BlockGrid, allElementAliases),
                    BlockList = ApplyIgnoredContentTypes(settings.BlockList, allElementAliases),
                    RichText = ApplyIgnoredContentTypes(settings.RichText, allElementAliases),
                    SingleBlock = ApplyIgnoredContentTypes(settings.SingleBlock, allElementAliases)
                };
            }

            return settings;
        }

        private static bool ShouldApplyIgnoredContentTypes(BlockTypeSettings? blockTypeSettings) =>
            blockTypeSettings?.IgnoredContentTypes.Count > 0 &&
            (blockTypeSettings.ContentTypes == null || blockTypeSettings.ContentTypes.Count == 0);

        private static BlockTypeSettings ApplyIgnoredContentTypes(BlockTypeSettings original, List<string> allElementAliases)
        {
            // Only apply if ContentTypes is not explicitly set
            if (original.ContentTypes?.Count > 0 || original.IgnoredContentTypes.Count == 0)
            {
                return original;
            }

            return new BlockTypeSettings
            {
                Enabled = original.Enabled,
                ViewLocations = original.ViewLocations,
                ContentTypes = allElementAliases
                    .Except(original.IgnoredContentTypes, StringComparer.OrdinalIgnoreCase)
                    .ToList(),
                IgnoredContentTypes = original.IgnoredContentTypes,
#pragma warning disable CS0618 // Type or member is obsolete
                Stylesheet = original.Stylesheet,
#pragma warning restore CS0618 // Type or member is obsolete
                Stylesheets = original.Stylesheets
            };
        }


        /// <summary>
        /// Retrieves the stylesheet path for a grid block preview.
        /// </summary>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="documentTypeUnique">The unique identifier for the document type.</param>
        /// <returns>The stylesheet path if configured; otherwise, a 404 response.</returns>
        [Obsolete("Use GetGridStylesheets instead to support multiple stylesheets. Scheduled for removal in v7.")]
        [HttpGet("preview/grid/stylesheet")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(string))]
        public async Task<IActionResult> GetGridStylesheet(
            [FromQuery] Guid nodeKey = default,
            [FromQuery] Guid documentTypeUnique = default)
        {
            PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey: null));
            if (previewContent == null)
                return StatusCode(StatusCodes.Status403Forbidden);

            IPublishedContent? content = previewContent.Value.Content;

            await _requestEnricher.EnrichAsync(HttpContext, content);

#pragma warning disable CS0618 // Type or member is obsolete
            String? stylesheetPath = await _blockPreviewService.GetStylesheetPath(BlockType.BlockGrid, content!, ControllerContext);
#pragma warning restore CS0618 // Type or member is obsolete

            if (string.IsNullOrWhiteSpace(stylesheetPath))
            {
                return Ok(string.Empty);
            }
            return Ok(stylesheetPath);
        }

        /// <summary>
        /// Retrieves the stylesheet paths for a grid block preview.
        /// </summary>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="documentTypeUnique">The unique identifier for the document type.</param>
        /// <returns>A list of stylesheet paths if configured; otherwise, a 404 response.</returns>
        [HttpGet("preview/grid/stylesheets")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(IEnumerable<string>))]
        public async Task<IActionResult> GetGridStylesheets(
            [FromQuery] Guid nodeKey = default,
            [FromQuery] Guid documentTypeUnique = default)
        {
            PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey: null));
            if (previewContent == null)
                return StatusCode(StatusCodes.Status403Forbidden);

            IPublishedContent? content = previewContent.Value.Content;

            await _requestEnricher.EnrichAsync(HttpContext, content);

            var stylesheetPaths = await _blockPreviewService.GetStylesheetPaths(BlockType.BlockGrid, content!, ControllerContext);

            return Ok(stylesheetPaths);
        }

        /// <summary>
        /// Retrieves the stylesheet path for a list block preview.
        /// </summary>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="documentTypeUnique">The unique identifier for the document type.</param>
        /// <returns>The stylesheet path if configured; otherwise, a 404 response.</returns>
        [Obsolete("Use GetListStylesheets instead to support multiple stylesheets. Scheduled for removal in v7.")]
        [HttpGet("preview/list/stylesheet")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(string))]
        public async Task<IActionResult> GetListStylesheet(
            [FromQuery] Guid nodeKey = default,
            [FromQuery] Guid documentTypeUnique = default)
        {
            PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey: null));
            if (previewContent == null)
                return StatusCode(StatusCodes.Status403Forbidden);

            IPublishedContent? content = previewContent.Value.Content;

            await _requestEnricher.EnrichAsync(HttpContext, content);

#pragma warning disable CS0618 // Type or member is obsolete
            String? stylesheetPath = await _blockPreviewService.GetStylesheetPath(BlockType.BlockList, content!, ControllerContext);
#pragma warning restore CS0618 // Type or member is obsolete

            if (string.IsNullOrWhiteSpace(stylesheetPath))
            {
                return Ok(string.Empty);
            }
            return Ok(stylesheetPath);
        }

        /// <summary>
        /// Retrieves the stylesheet paths for a list block preview.
        /// </summary>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="documentTypeUnique">The unique identifier for the document type.</param>
        /// <returns>A list of stylesheet paths if configured; otherwise, a 404 response.</returns>
        [HttpGet("preview/list/stylesheets")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(IEnumerable<string>))]
        public async Task<IActionResult> GetListStylesheets(
            [FromQuery] Guid nodeKey = default,
            [FromQuery] Guid documentTypeUnique = default)
        {
            PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey: null));
            if (previewContent == null)
                return StatusCode(StatusCodes.Status403Forbidden);

            IPublishedContent? content = previewContent.Value.Content;

            await _requestEnricher.EnrichAsync(HttpContext, content);

            var stylesheetPaths = await _blockPreviewService.GetStylesheetPaths(BlockType.BlockList, content!, ControllerContext);

            return Ok(stylesheetPaths);
        }

        /// <summary>
        /// Retrieves the stylesheet path for a rich text block preview.
        /// </summary>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="documentTypeUnique">The unique identifier for the document type.</param>
        /// <returns>The stylesheet path if configured; otherwise, a 404 response.</returns>
        [Obsolete("Use GetRteStylesheets instead to support multiple stylesheets. Scheduled for removal in v7.")]
        [HttpGet("preview/rte/stylesheet")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(string))]
        public async Task<IActionResult> GetRteStylesheet(
            [FromQuery] Guid nodeKey = default,
            [FromQuery] Guid documentTypeUnique = default)
        {
            PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey: null));
            if (previewContent == null)
                return StatusCode(StatusCodes.Status403Forbidden);

            IPublishedContent? content = previewContent.Value.Content;

            await _requestEnricher.EnrichAsync(HttpContext, content);

#pragma warning disable CS0618 // Type or member is obsolete
            String? stylesheetPath = await _blockPreviewService.GetStylesheetPath(BlockType.RichText, content!, ControllerContext);
#pragma warning restore CS0618 // Type or member is obsolete

            if (string.IsNullOrWhiteSpace(stylesheetPath))
            {
                return Ok(string.Empty);
            }
            return Ok(stylesheetPath);
        }

        /// <summary>
        /// Retrieves the stylesheet paths for a rich text block preview.
        /// </summary>
        /// <param name="nodeKey">The key of the node.</param>
        /// <param name="documentTypeUnique">The unique identifier for the document type.</param>
        /// <returns>A list of stylesheet paths if configured; otherwise, a 404 response.</returns>
        [HttpGet("preview/rte/stylesheets")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(IEnumerable<string>))]
        public async Task<IActionResult> GetRteStylesheets(
            [FromQuery] Guid nodeKey = default,
            [FromQuery] Guid documentTypeUnique = default)
        {
            PreviewContent? previewContent = await AuthorizePreviewContentAsync(GetPreviewContent(nodeKey, documentTypeUnique, parentKey: null));
            if (previewContent == null)
                return StatusCode(StatusCodes.Status403Forbidden);

            IPublishedContent? content = previewContent.Value.Content;

            await _requestEnricher.EnrichAsync(HttpContext, content);

            var stylesheetPaths = await _blockPreviewService.GetStylesheetPaths(BlockType.RichText, content!, ControllerContext);

            return Ok(stylesheetPaths);
        }
        #endregion

        #region Private
        private bool CheckGeneratedModelsExist()
        {
            return _runtimeCache.GetCacheItem(Constants.CacheKeys.GeneratedModels, () =>
            {
                return _typeFinder.FindClassesWithAttribute<PublishedModelAttribute>().Any();
            }, CacheDuration);
        }

        /// <summary>
        /// Finds the culture to render in. The caller must pass it to <see cref="ContextCultureService.SetCulture"/>
        /// itself, before <see cref="ApplyDocumentValues"/>: cultures set in here would not reach the caller.
        /// </summary>
        private async Task<string?> GetCurrentCulture(string? culture, IPublishedContent? content = null)
        {
            var currentCulture = string.IsNullOrWhiteSpace(culture) || culture == "undefined"
                ? null
                : culture;

            // Try domain-based culture from the content
            currentCulture ??= content?.GetCultureFromDomains();

            // If only one language is configured, use it regardless of default flag
            if (string.IsNullOrEmpty(currentCulture))
            {
                var allLanguages = await _languageService.GetAllAsync();
                var languages = allLanguages.ToList();
                currentCulture = languages.Count == 1
                    ? languages[0].IsoCode
                    : await _languageService.GetDefaultIsoCodeAsync();
            }

            return currentCulture;
        }

        private async Task SetupPublishedRequest(string? culture, IPublishedContent? content = null)
        {
            if (!_umbracoContextAccessor.TryGetUmbracoContext(out IUmbracoContext? context))
                return;

            var requestUrl = new Uri(Request.GetDisplayUrl());
            var requestBuilder = await _publishedRouter.CreateRequestAsync(requestUrl);

            if (content != null)
                requestBuilder.SetPublishedContent(content);

            context.PublishedRequest = requestBuilder.Build();
        }

        /// <summary>
        /// Checks that the current user may browse the content a preview renders with.
        /// </summary>
        /// <returns>The content to render with, or <c>null</c> when the user may not browse the page.</returns>
        private Task<PreviewContent?> AuthorizePreviewContentAsync(PreviewContent preview)
            => PreviewContentResolver.AuthorizeAsync(preview, CanBrowseAsync);

        /// <summary>
        /// Checks that the current user may browse a document, with the check Umbraco uses for its own document endpoints.
        /// </summary>
        private async Task<bool> CanBrowseAsync(IPublishedContent content)
        {
            var authorizationService = HttpContext.RequestServices.GetRequiredService<IAuthorizationService>();

            AuthorizationResult result = await authorizationService.AuthorizeAsync(
                User,
                ContentPermissionResource.WithKeys(ActionBrowse.ActionLetter, content.Key),
                AuthorizationPolicies.ContentPermissionByResource);

            return result.Succeeded;
        }

        private Guid? GetCurrentUserKey()
            => HttpContext.RequestServices.GetService<IBackOfficeSecurityAccessor>()?.BackOfficeSecurity?.CurrentUser?.Key;

        /// <summary>
        /// Swaps the editor's unsaved values into the content that has the document's own type.
        /// </summary>
        private PreviewContent ApplyDocumentValues(IPublishedContent? page, IPublishedContent? content, Guid nodeKey, Guid? documentValuesKey, string? culture)
        {
            if (documentValuesKey is not Guid key || key == Guid.Empty || GetCurrentUserKey() is not Guid userKey)
                return new PreviewContent(page, content);

            var service = HttpContext.RequestServices.GetRequiredService<PreviewDocumentValuesService>();
            PreviewDocumentValues? values = service.Get(userKey, key);
            if (values == null)
            {
                // The backoffice stores the values again and repeats the request when it sees this.
                Response.Headers[Constants.Headers.DocumentValuesMissing] = "true";
                return new PreviewContent(page, content);
            }

            return PreviewContentResolver.Overlay(
                new PreviewContent(page, content),
                nodeKey,
                (document, isStandIn) => service.Apply(document, values, culture, isStandIn));
        }

        private PreviewContent GetPreviewContent(Guid? nodeKey, Guid? documentTypeUnique, Guid? parentKey)
        {
            if (!_umbracoContextAccessor.TryGetUmbracoContext(out IUmbracoContext? context))
                return default;

            // A Library element is not a page, so it must not reach the document cache (see IsLibraryElement).
            Guid? documentKey = nodeKey.HasValue && IsLibraryElement(nodeKey.Value, documentTypeUnique) ? null : nodeKey;

            return PreviewContentResolver.Resolve(
                documentKey,
                parentKey,
                key => context.Content?.GetById(preview: true, key),
                () => GetDocumentOfType(nodeKey, documentTypeUnique));
        }

        private IPublishedContent? GetDocumentOfType(Guid? nodeKey, Guid? documentTypeUnique)
        {
            var publishedContentType = _contentTypeCache.Get(PublishedItemType.Content, documentTypeUnique.GetValueOrDefault());

            if (publishedContentType == null)
                return null;

            var contentCacheKey = string.Format(Constants.CacheKeys.Content, nodeKey);
            using var scope = _scopeProvider.CreateScope();
            var cacheItem = _runtimeCache.GetCacheItem(contentCacheKey, () =>
            {
                return _documentCacheService.GetByContentType(publishedContentType).FirstOrDefault();
            }, CacheDuration);
            scope.Complete();
            return cacheItem;
        }

        /// <summary>
        /// Whether <paramref name="nodeKey"/> is a Library element rather than a document. A Library element is not a
        /// page: asking the document cache for it builds an element model and throws when that can't be cast to
        /// <see cref="IPublishedContent"/>, and there is no page to render a block against.
        /// </summary>
        private bool IsLibraryElement(Guid nodeKey, Guid? documentTypeUnique)
        {
            // Only an element type can own a Library element, so skip the lookup for ordinary documents. A block nested
            // in an element type on a page also has an element owner type, but its nodeKey is the page's, so ask the
            // entity service whether the key is an element. Get returns null for a key that doesn't exist yet (an unsaved
            // page) or isn't an element; GetObjectType would throw for a missing key. The answer isn't cached: a key that
            // isn't an element yet (an unsaved one) can become one.
            // A request can leave the owner type out. The type cache throws for an empty key, which would end the request
            // before the user's access to the page is checked.
            if (nodeKey == Guid.Empty
                || documentTypeUnique is not Guid ownerTypeKey
                || ownerTypeKey == Guid.Empty
                || _contentTypeCache.Get(PublishedItemType.Content, ownerTypeKey)?.IsElement != true)
                return false;

            return _entityService.Get(nodeKey, Umbraco.Cms.Core.Models.UmbracoObjectTypes.Element) != null;
        }

        #endregion
    }
}
