using System.Reflection;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.AspNetCore.Mvc.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using NUnit.Framework;
using Umbraco.Cms.Core.Actions;
using Umbraco.Cms.Core.Cache;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PublishedCache;
using Umbraco.Cms.Core.Routing;
using Umbraco.Cms.Core.Security.Authorization;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Web;
using Umbraco.Cms.Infrastructure.HybridCache;
using Umbraco.Cms.Infrastructure.Scoping;
using Umbraco.Cms.Web.Common.Authorization;
using Umbraco.Community.BlockPreview.Controllers;
using Umbraco.Community.BlockPreview.Interfaces;
using Umbraco.Community.BlockPreview.Services;

namespace Umbraco.Community.BlockPreview.Tests.Controllers;

/// <summary>
/// Every endpoint that takes a document must check that the user may browse it, before anything is rendered.
/// The endpoints are found by reflection, so a new one without the check fails here.
/// </summary>
[TestFixture]
public class BlockPreviewApiControllerAuthorizationTests
{
    private static readonly Guid NodeKey = Guid.NewGuid();
    private static readonly Guid ParentKey = Guid.NewGuid();
    private static readonly Guid UnsavedKey = Guid.NewGuid();

    private Mock<IBlockPreviewService> _previewService = null!;
    private Mock<IBlockPreviewRequestEnricher> _requestEnricher = null!;
    private Mock<IAuthorizationService> _authorizationService = null!;
    private BlockPreviewApiController _controller = null!;
    private object? _authorizedResource;
    private string? _authorizedPolicy;
    private bool _canBrowse;

    [SetUp]
    public void SetUp()
    {
        _authorizedResource = null;
        _authorizedPolicy = null;

        IPublishedContent document = Mock.Of<IPublishedContent>(x => x.Key == NodeKey);
        var contentCache = new Mock<IPublishedContentCache>();
        contentCache.Setup(x => x.GetById(true, NodeKey)).Returns(document);
        contentCache.Setup(x => x.GetById(true, ParentKey)).Returns(Mock.Of<IPublishedContent>(x => x.Key == ParentKey));

        var umbracoContext = new Mock<IUmbracoContext>();
        umbracoContext.SetupGet(x => x.Content).Returns(contentCache.Object);
        IUmbracoContext? context = umbracoContext.Object;
        var contextAccessor = new Mock<IUmbracoContextAccessor>();
        contextAccessor.Setup(x => x.TryGetUmbracoContext(out context)).Returns(true);

        var router = new Mock<IPublishedRouter>();
        router.Setup(x => x.CreateRequestAsync(It.IsAny<Uri>())).ReturnsAsync(Mock.Of<IPublishedRequestBuilder>());

        _previewService = new Mock<IBlockPreviewService>();
        _requestEnricher = new Mock<IBlockPreviewRequestEnricher>();

        _authorizationService = new Mock<IAuthorizationService>();
        _authorizationService
            .Setup(x => x.AuthorizeAsync(It.IsAny<ClaimsPrincipal>(), It.IsAny<object?>(), It.IsAny<string>()))
            .Callback((ClaimsPrincipal _, object? resource, string policy) => (_authorizedResource, _authorizedPolicy) = (resource, policy))
            .ReturnsAsync(() => _canBrowse ? AuthorizationResult.Success() : AuthorizationResult.Failed());

        // The preview endpoints only render once models have been generated.
        var runtimeCache = new ObjectCacheAppCache();
        runtimeCache.Insert(Constants.CacheKeys.GeneratedModels, () => true);

        _controller = new BlockPreviewApiController(
            router.Object,
            NullLogger<BlockPreviewApiController>.Instance,
            contextAccessor.Object,
            new ContextCultureService(Mock.Of<IVariationContextAccessor>()),
            _previewService.Object,
            Mock.Of<ILanguageService>(),
            Options.Create(new BlockPreviewOptions()),
            Mock.Of<ITypeFinder>(),
            new AppCaches(runtimeCache, Mock.Of<IRequestCache>(), new IsolatedCaches(_ => Mock.Of<IAppPolicyCache>())),
            Mock.Of<IElementsCache>(),
            Mock.Of<IDocumentCacheService>(),
            Mock.Of<IPublishedContentTypeCache>(),
            Mock.Of<IScopeProvider>(),
            _requestEnricher.Object,
            Mock.Of<IBlockPreviewResponseEnricher>(),
            Mock.Of<IEntityService>());

        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                RequestServices = new ServiceCollection().AddSingleton(_authorizationService.Object).BuildServiceProvider(),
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

    private static IEnumerable<TestCaseData> DocumentEndpoints()
        => typeof(BlockPreviewApiController)
            .GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly)
            .Where(method => method.GetCustomAttributes<HttpMethodAttribute>().Any())
            .Where(method => method.GetParameters().Any(parameter => parameter.Name == "nodeKey"))
            .Select(method => new TestCaseData(method).SetArgDisplayNames(method.Name));

    private static IEnumerable<TestCaseData> ParentEndpoints()
        => DocumentEndpoints().Where(data => ((MethodInfo)data.Arguments[0]!).GetParameters().Any(parameter => parameter.Name == "parentKey"));

    private Task<IActionResult> Call(MethodInfo endpoint, Guid? nodeKey = null, Guid? parentKey = null)
    {
        object?[] arguments = endpoint.GetParameters()
            .Select(parameter => parameter.Name switch
            {
                "nodeKey" => nodeKey ?? NodeKey,
                "parentKey" => parentKey,
                "blockData" => "{}",
                "culture" => "en-US",
                _ when parameter.HasDefaultValue && parameter.DefaultValue != null => parameter.DefaultValue,
                _ when parameter.ParameterType.IsValueType => Activator.CreateInstance(parameter.ParameterType),
                _ => null,
            })
            .ToArray();

        return (Task<IActionResult>)endpoint.Invoke(_controller, arguments)!;
    }

    [Test]
    public void DocumentEndpoints_AreFound()
        => Assert.That(DocumentEndpoints().Count(), Is.EqualTo(11));

    [TestCaseSource(nameof(DocumentEndpoints))]
    public async Task WithoutBrowsePermission_Returns403AndRendersNothing(MethodInfo endpoint)
    {
        _canBrowse = false;

        IActionResult result = await Call(endpoint);

        Assert.That((result as IStatusCodeActionResult)?.StatusCode, Is.EqualTo(StatusCodes.Status403Forbidden));
        Assert.That(_previewService.Invocations, Is.Empty);
        Assert.That(_requestEnricher.Invocations, Is.Empty);
    }

    [TestCaseSource(nameof(DocumentEndpoints))]
    public async Task WithBrowsePermission_Renders(MethodInfo endpoint)
    {
        _canBrowse = true;

        IActionResult result = await Call(endpoint);

        Assert.That((result as IStatusCodeActionResult)?.StatusCode, Is.EqualTo(StatusCodes.Status200OK));
        Assert.That(_previewService.Invocations, Is.Not.Empty);
    }

    [TestCaseSource(nameof(DocumentEndpoints))]
    public async Task ChecksBrowseOnTheRequestedDocument(MethodInfo endpoint)
    {
        await Call(endpoint);

        var resource = _authorizedResource as ContentPermissionResource;
        Assert.That(_authorizedPolicy, Is.EqualTo(AuthorizationPolicies.ContentPermissionByResource));
        Assert.That(resource?.PermissionsToCheck, Is.EquivalentTo(new[] { ActionBrowse.ActionLetter }));
        Assert.That(resource?.ContentKeys, Is.EquivalentTo(new Guid?[] { NodeKey }));
    }

    [Test]
    public void ParentEndpoints_AreFound()
        => Assert.That(ParentEndpoints().Count(), Is.EqualTo(4));

    /// <summary>A made-up node key must not give access to a document named as its parent.</summary>
    [TestCaseSource(nameof(ParentEndpoints))]
    public async Task WithUnsavedNodeUnderAForbiddenParent_Returns403AndRendersNothing(MethodInfo endpoint)
    {
        _canBrowse = false;

        IActionResult result = await Call(endpoint, UnsavedKey, ParentKey);

        Assert.That((result as IStatusCodeActionResult)?.StatusCode, Is.EqualTo(StatusCodes.Status403Forbidden));
        Assert.That((_authorizedResource as ContentPermissionResource)?.ContentKeys, Is.EquivalentTo(new Guid?[] { ParentKey }));
        Assert.That(_previewService.Invocations, Is.Empty);
        Assert.That(_requestEnricher.Invocations, Is.Empty);
    }
}
