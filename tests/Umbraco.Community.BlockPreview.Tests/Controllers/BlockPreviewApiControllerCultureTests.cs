using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using NUnit.Framework;
using Umbraco.Cms.Core.Cache;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PublishedCache;
using Umbraco.Cms.Core.Routing;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Web;
using Umbraco.Cms.Infrastructure.HybridCache;
using Umbraco.Cms.Infrastructure.Scoping;
using Umbraco.Community.BlockPreview.Controllers;
using Umbraco.Community.BlockPreview.Interfaces;
using Umbraco.Community.BlockPreview.Services;

namespace Umbraco.Community.BlockPreview.Tests.Controllers;

/// <summary>
/// A block renders in the culture of its content, not in the language of the backoffice user (issue #234).
/// Dictionary items read the UI culture, dates and numbers the current culture, and content the variation context.
/// </summary>
[TestFixture]
[SetCulture("en-US")]
[SetUICulture("en-US")]
public class BlockPreviewApiControllerCultureTests
{
    private static readonly Guid NodeKey = Guid.NewGuid();

    private BlockPreviewApiController _controller = null!;
    private IVariationContextAccessor _variationContextAccessor = null!;
    private (string Culture, string UICulture, string? Variation)? _rendered;

    [SetUp]
    public void SetUp()
    {
        _rendered = null;

        var contentCache = new Mock<IPublishedContentCache>();
        contentCache.Setup(x => x.GetById(true, NodeKey)).Returns(Mock.Of<IPublishedContent>(x => x.Key == NodeKey));

        IUmbracoContext? context = Mock.Of<IUmbracoContext>(x => x.Content == contentCache.Object);
        var contextAccessor = new Mock<IUmbracoContextAccessor>();
        contextAccessor.Setup(x => x.TryGetUmbracoContext(out context)).Returns(true);

        var router = new Mock<IPublishedRouter>();
        router.Setup(x => x.CreateRequestAsync(It.IsAny<Uri>())).ReturnsAsync(Mock.Of<IPublishedRequestBuilder>());

        var authorizationService = new Mock<IAuthorizationService>();
        authorizationService
            .Setup(x => x.AuthorizeAsync(It.IsAny<ClaimsPrincipal>(), It.IsAny<object?>(), It.IsAny<string>()))
            .ReturnsAsync(AuthorizationResult.Success());

        var languageService = new Mock<ILanguageService>();
        languageService.Setup(x => x.GetAllAsync()).Returns(async () =>
        {
            await Task.Yield();
            return [Mock.Of<ILanguage>(x => x.IsoCode == "nl")];
        });

        var variationContextAccessor = new Mock<IVariationContextAccessor>();
        variationContextAccessor.SetupProperty(x => x.VariationContext);
        _variationContextAccessor = variationContextAccessor.Object;

        var previewService = new Mock<IBlockPreviewService>();
        previewService
            .Setup(x => x.RenderGridBlock(It.IsAny<string>(), It.IsAny<IPublishedContent>(), It.IsAny<ControllerContext>(), It.IsAny<BlockRenderOptions>(), It.IsAny<string>(), It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<string?>(), It.IsAny<int?>()))
            .Returns(Render);
        previewService
            .Setup(x => x.RenderListBlock(It.IsAny<string>(), It.IsAny<IPublishedContent>(), It.IsAny<ControllerContext>(), It.IsAny<BlockRenderOptions>(), It.IsAny<string>(), It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<string?>(), It.IsAny<int?>()))
            .Returns(Render);
        previewService
            .Setup(x => x.RenderSingleBlock(It.IsAny<string>(), It.IsAny<IPublishedContent>(), It.IsAny<ControllerContext>(), It.IsAny<BlockRenderOptions>(), It.IsAny<string>(), It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<string?>(), It.IsAny<int?>()))
            .Returns(Render);
        previewService
            .Setup(x => x.RenderRichTextBlock(It.IsAny<string>(), It.IsAny<IPublishedContent>(), It.IsAny<ControllerContext>(), It.IsAny<BlockRenderOptions>()))
            .Returns(Render);

        // The preview endpoints only render once models have been generated.
        var runtimeCache = new ObjectCacheAppCache();
        runtimeCache.Insert(Constants.CacheKeys.GeneratedModels, () => true);

        _controller = new BlockPreviewApiController(
            router.Object,
            NullLogger<BlockPreviewApiController>.Instance,
            contextAccessor.Object,
            new ContextCultureService(_variationContextAccessor),
            previewService.Object,
            languageService.Object,
            Options.Create(new BlockPreviewOptions()),
            Mock.Of<ITypeFinder>(),
            new AppCaches(runtimeCache, Mock.Of<IRequestCache>(), new IsolatedCaches(_ => Mock.Of<IAppPolicyCache>())),
            Mock.Of<IElementsCache>(),
            Mock.Of<IDocumentCacheService>(),
            Mock.Of<IPublishedContentTypeCache>(),
            Mock.Of<IScopeProvider>(),
            Mock.Of<IBlockPreviewRequestEnricher>(),
            Mock.Of<IBlockPreviewResponseEnricher>(),
            Mock.Of<IEntityService>());

        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                RequestServices = new ServiceCollection()
                    .AddSingleton(authorizationService.Object)
                    .BuildServiceProvider(),
                Request = { Scheme = "https", Host = new HostString("localhost") },
            },
        };
    }

    [TearDown]
    public void TearDown()
    {
        (_controller.HttpContext.RequestServices as IDisposable)?.Dispose();
        (_controller as IDisposable)?.Dispose();
    }

    private Task<string> Render()
    {
        _rendered = (CultureInfo.CurrentCulture.Name, CultureInfo.CurrentUICulture.Name, _variationContextAccessor.VariationContext?.Culture);
        return Task.FromResult("<p>Rendered</p>");
    }

    private Task<IActionResult> Preview(string endpoint, string culture, Guid nodeKey)
        => endpoint switch
        {
            "grid" => _controller.PreviewGridBlock("{}", nodeKey, culture: culture),
            "list" => _controller.PreviewListBlock("{}", nodeKey, culture: culture),
            "richText" => _controller.PreviewRichTextMarkup("{}", nodeKey, culture: culture),
            "single" => _controller.PreviewSingleBlock("{}", nodeKey, culture: culture),
            _ => throw new ArgumentOutOfRangeException(nameof(endpoint)),
        };

    [Test]
    public async Task RendersInTheRequestedCulture([Values("grid", "list", "richText", "single")] string endpoint)
    {
        await Preview(endpoint, "de-DE", NodeKey);

        Assert.That(_rendered, Is.EqualTo(("de-DE", "de-DE", "de-DE")));
    }

    [Test]
    public async Task WithoutACulture_RendersInTheOnlyLanguage([Values("grid", "list", "richText", "single")] string endpoint)
    {
        // No document, so the culture comes from the asynchronous language lookup and not from its domains.
        await Preview(endpoint, string.Empty, Guid.Empty);

        Assert.That(_rendered, Is.EqualTo(("nl", "nl", "nl")));
    }

    [Test]
    public async Task WithAnInvalidCultureName_StillRenders([Values("grid", "list", "richText", "single")] string endpoint)
    {
        await Preview(endpoint, "not a culture", NodeKey);

        Assert.That(_rendered, Is.EqualTo(("en-US", "en-US", "not a culture")));
    }
}
