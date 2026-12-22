using Moq;
using NUnit.Framework;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Community.BlockPreview.Helpers;

namespace Umbraco.Community.BlockPreview.Tests.Helpers;

[TestFixture]
public class PreviewContentResolverTests
{
    private static readonly Guid NodeKey = Guid.NewGuid();
    private static readonly Guid ParentKey = Guid.NewGuid();

    private readonly IPublishedContent _node = Mock.Of<IPublishedContent>();
    private readonly IPublishedContent _parent = Mock.Of<IPublishedContent>();
    private readonly IPublishedContent _documentOfType = Mock.Of<IPublishedContent>();

    private Func<Guid, IPublishedContent?> Cache(bool nodeSaved) => key =>
        key == NodeKey && nodeSaved ? _node
        : key == ParentKey ? _parent
        : null;

    [Test]
    public void Resolve_WithSavedNode_UsesNodeAsPageAndContent()
    {
        var documentOfTypeRequested = false;

        var result = PreviewContentResolver.Resolve(
            NodeKey,
            ParentKey,
            Cache(nodeSaved: true),
            () => { documentOfTypeRequested = true; return _documentOfType; });

        Assert.That(result.Page, Is.SameAs(_node));
        Assert.That(result.Content, Is.SameAs(_node));
        Assert.That(documentOfTypeRequested, Is.False);
    }

    [Test]
    public void Resolve_WithUnsavedNode_UsesParentAsPageAndDocumentOfTypeAsContent()
    {
        var result = PreviewContentResolver.Resolve(NodeKey, ParentKey, Cache(nodeSaved: false), () => _documentOfType);

        Assert.That(result.Page, Is.SameAs(_parent));
        Assert.That(result.Content, Is.SameAs(_documentOfType));
    }

    [Test]
    public void Resolve_WithUnsavedNodeAndNoDocumentOfType_UsesParentAsPageAndContent()
    {
        var result = PreviewContentResolver.Resolve(NodeKey, ParentKey, Cache(nodeSaved: false), () => null);

        Assert.That(result.Page, Is.SameAs(_parent));
        Assert.That(result.Content, Is.SameAs(_parent));
    }

    [Test]
    public void Resolve_WithUnsavedNodeAndNoParent_LeavesPageEmptyAndUsesDocumentOfTypeAsContent()
    {
        var result = PreviewContentResolver.Resolve(NodeKey, parentKey: null, Cache(nodeSaved: false), () => _documentOfType);

        Assert.That(result.Page, Is.Null);
        Assert.That(result.Content, Is.SameAs(_documentOfType));
    }
}

[TestFixture]
public class PreviewContentResolverAuthorizeTests
{
    private readonly IPublishedContent _node = Mock.Of<IPublishedContent>();
    private readonly IPublishedContent _parent = Mock.Of<IPublishedContent>();
    private readonly IPublishedContent _documentOfType = Mock.Of<IPublishedContent>();

    private static Func<IPublishedContent, Task<bool>> Browsable(params IPublishedContent[] allowed)
        => content => Task.FromResult(allowed.Contains(content));

    [Test]
    public async Task Authorize_SavedNodeTheUserCanBrowse_KeepsIt()
    {
        PreviewContent? result = await PreviewContentResolver.AuthorizeAsync(new PreviewContent(_node, _node), Browsable(_node));

        Assert.That(result, Is.EqualTo(new PreviewContent(_node, _node)));
    }

    [Test]
    public async Task Authorize_SavedNodeTheUserCannotBrowse_IsForbidden()
    {
        PreviewContent? result = await PreviewContentResolver.AuthorizeAsync(new PreviewContent(_node, _node), Browsable());

        Assert.That(result, Is.Null);
    }

    [Test]
    public async Task Authorize_NewNodeUnderAParentTheUserCannotBrowse_IsForbidden()
    {
        PreviewContent? result = await PreviewContentResolver.AuthorizeAsync(
            new PreviewContent(_parent, _documentOfType),
            Browsable(_documentOfType));

        Assert.That(result, Is.Null);
    }

    [Test]
    public async Task Authorize_NewNodeWhoseStandInTheUserCanBrowse_KeepsTheStandIn()
    {
        PreviewContent? result = await PreviewContentResolver.AuthorizeAsync(
            new PreviewContent(_parent, _documentOfType),
            Browsable(_parent, _documentOfType));

        Assert.That(result, Is.EqualTo(new PreviewContent(_parent, _documentOfType)));
    }

    [Test]
    public async Task Authorize_NewNodeWhoseStandInTheUserCannotBrowse_LetsTheParentOwnTheBlockData()
    {
        PreviewContent? result = await PreviewContentResolver.AuthorizeAsync(
            new PreviewContent(_parent, _documentOfType),
            Browsable(_parent));

        Assert.That(result, Is.EqualTo(new PreviewContent(_parent, _parent)));
    }

    [Test]
    public async Task Authorize_StandInWithoutAPageTheUserCannotBrowse_DropsIt()
    {
        PreviewContent? result = await PreviewContentResolver.AuthorizeAsync(
            new PreviewContent(null, _documentOfType),
            Browsable());

        Assert.That(result, Is.EqualTo(new PreviewContent(null, null)));
    }

    private static readonly Guid OverlayNodeKey = Guid.NewGuid();

    private static IPublishedContent Document(Guid key) => Mock.Of<IPublishedContent>(x => x.Key == key);

    [Test]
    public void Overlay_OnASavedNode_SharesOneOverlayBetweenThePageAndTheContent()
    {
        IPublishedContent node = Document(OverlayNodeKey);
        IPublishedContent overlaid = Document(OverlayNodeKey);
        var calls = new List<(IPublishedContent, bool)>();

        PreviewContent result = PreviewContentResolver.Overlay(new PreviewContent(node, node), OverlayNodeKey, (content, isStandIn) =>
        {
            calls.Add((content, isStandIn));
            return overlaid;
        });

        Assert.That(calls, Is.EqualTo(new[] { (node, false) }));
        Assert.That(result.Page, Is.SameAs(overlaid));
        Assert.That(result.Content, Is.SameAs(overlaid));
    }

    [Test]
    public void Overlay_OnANewNode_OverlaysTheStandInAndNeverTheParent()
    {
        IPublishedContent parent = Document(Guid.NewGuid());
        IPublishedContent standIn = Document(Guid.NewGuid());
        IPublishedContent overlaid = Document(Guid.NewGuid());
        var calls = new List<(IPublishedContent, bool)>();

        PreviewContent result = PreviewContentResolver.Overlay(new PreviewContent(parent, standIn), OverlayNodeKey, (content, isStandIn) =>
        {
            calls.Add((content, isStandIn));
            return overlaid;
        });

        Assert.That(calls, Is.EqualTo(new[] { (standIn, true) }));
        Assert.That(result.Page, Is.SameAs(parent));
        Assert.That(result.Content, Is.SameAs(overlaid));
    }

    [Test]
    public void Overlay_WhenTheParentOwnsTheBlockData_ChangesNothing()
    {
        IPublishedContent parent = Document(Guid.NewGuid());

        PreviewContent result = PreviewContentResolver.Overlay(new PreviewContent(parent, parent), OverlayNodeKey, (_, _) =>
            throw new InvalidOperationException("the parent must not be overlaid"));

        Assert.That(result.Page, Is.SameAs(parent));
        Assert.That(result.Content, Is.SameAs(parent));
    }
}
