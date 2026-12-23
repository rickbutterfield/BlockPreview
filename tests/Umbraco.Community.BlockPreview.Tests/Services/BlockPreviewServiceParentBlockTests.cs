using System.Reflection;
using System.Runtime.CompilerServices;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Moq;
using NUnit.Framework;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Models.Blocks;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.PropertyEditors.ValueConverters;
using Umbraco.Cms.Core.PublishedCache;
using Umbraco.Community.BlockPreview.Enums;
using Umbraco.Community.BlockPreview.Helpers;
using Umbraco.Community.BlockPreview.Interfaces;
using Umbraco.Community.BlockPreview.Services;

namespace Umbraco.Community.BlockPreview.Tests.Services;

/// <summary>
/// A nested Block Grid block's view can read the block it sits directly inside, and the area it's in (#208).
/// </summary>
[TestFixture]
public class BlockPreviewServiceParentBlockTests
{
    private static readonly Guid SectionTypeKey = Guid.NewGuid();
    private static readonly Guid HeroTypeKey = Guid.NewGuid();
    private static readonly Guid SectionKey = Guid.NewGuid();
    private static readonly Guid SectionSettingsKey = Guid.NewGuid();
    private static readonly Guid SectionAreaKey = Guid.NewGuid();
    private static readonly Guid HeroKey = Guid.NewGuid();
    private static readonly Guid HeroAreaKey = Guid.NewGuid();
    private static readonly Guid ButtonKey = Guid.NewGuid();

    // Section (settings, area "left") > hero (no settings, area "extras") > button
    private static readonly BlockGridConfiguration Config = new()
    {
        Blocks =
        [
            new() { ContentElementTypeKey = SectionTypeKey, Areas = [new() { Key = SectionAreaKey, Alias = "left" }] },
            new() { ContentElementTypeKey = HeroTypeKey, Areas = [new() { Key = HeroAreaKey, Alias = "extras" }] },
        ],
    };

    private readonly Dictionary<Guid, IPublishedElement> _elements = [];

    [SetUp]
    public void SetUp() => _elements.Clear();

    [Test]
    public void BlockInAnArea_GetsItsParentsContentSettingsAndAreaAlias()
    {
        BlockPreviewContext context = SetParentBlock(HeroKey);

        Assert.Multiple(() =>
        {
            Assert.That(context.ParentBlockContent, Is.SameAs(_elements[SectionKey]));
            Assert.That(context.ParentBlockSettings, Is.SameAs(_elements[SectionSettingsKey]));
            Assert.That(context.AreaAlias, Is.EqualTo("left"));
        });
    }

    [Test]
    public void BlockThreeLevelsDown_GetsTheBlockDirectlyAroundIt()
    {
        BlockPreviewContext context = SetParentBlock(ButtonKey);

        Assert.Multiple(() =>
        {
            Assert.That(context.ParentBlockContent, Is.SameAs(_elements[HeroKey]));
            Assert.That(context.AreaAlias, Is.EqualTo("extras"));
        });
    }

    [Test]
    public void ParentWithoutSettings_LeavesOnlySettingsEmpty()
    {
        BlockPreviewContext context = SetParentBlock(ButtonKey);

        Assert.Multiple(() =>
        {
            Assert.That(context.ParentBlockContent, Is.Not.Null);
            Assert.That(context.ParentBlockSettings, Is.Null);
        });
    }

    [Test]
    public void BlockAtTheTopLevel_GetsNothing() => AssertEmpty(SetParentBlock(SectionKey));

    [Test]
    public void ParentWithoutContentData_GetsNothing()
        => AssertEmpty(SetParentBlock(HeroKey, value => value.ContentData.RemoveAll(x => x.Key == SectionKey)));

    [Test]
    public void ParentContentThatCannotBeRead_GetsNothing()
        => AssertEmpty(SetParentBlock(HeroKey, unreadable: SectionKey));

    [Test]
    public void ParentSettingsThatCannotBeRead_GetsNothing()
        => AssertEmpty(SetParentBlock(HeroKey, unreadable: SectionSettingsKey));

    [Test]
    public void SameLibraryElementInTwoBlocks_GetsTheParentOfTheOneWithTheLayoutKey()
    {
        // The section's area holds a hero, whose own area holds the same element again.
        Guid inSection = Guid.NewGuid(), inHero = Guid.NewGuid(), cardKey = Guid.NewGuid();
        void AddCards(BlockGridValue value)
        {
            BlockGridLayoutAreaItem sectionArea = value.GetLayouts()!.Single().Areas[0];
            BlockGridLayoutAreaItem heroArea = sectionArea.Items[0].Areas[0];
            sectionArea.Items = [.. sectionArea.Items, new BlockGridLayoutItem(cardKey) { Key = inSection, IsExternalContent = true }];
            heroArea.Items = [new BlockGridLayoutItem(cardKey) { Key = inHero, IsExternalContent = true }];
        }

        Assert.That(SetParentBlock(cardKey, AddCards, layoutKey: inSection).AreaAlias, Is.EqualTo("left"));
    }

    [Test]
    public void LibraryParent_ComesFromTheLibrary()
    {
        IPublishedElement element = Mock.Of<IPublishedElement>(x => x.ContentType == Mock.Of<IPublishedContentType>(t => t.Key == SectionTypeKey));

        BlockPreviewContext context = SetLibraryParent(Attempt.SucceedWithStatus<IPublishedElement?, ExternalElementStatus>(ExternalElementStatus.Success, element));

        Assert.Multiple(() =>
        {
            Assert.That(context.ParentBlockContent, Is.SameAs(element));
            Assert.That(context.AreaAlias, Is.EqualTo("left"));
        });
    }

    [Test]
    public void LibraryParentTheUserMayNotSee_GetsNothing()
        => AssertEmpty(SetLibraryParent(Attempt.FailWithStatus<IPublishedElement?, ExternalElementStatus>(ExternalElementStatus.NotPermitted, null)));

    [Test]
    public void ConvertToModel_WithAGeneratedModel_ReturnsThatModel()
    {
        var contentType = Mock.Of<IPublishedContentType>(x => x.Key == SectionTypeKey && x.Alias == "section" && x.IsElement);
        var element = Mock.Of<IPublishedElement>(x => x.ContentType == contentType);
        var contentTypes = Mock.Of<IPublishedContentTypeCache>(x => x.Get(PublishedItemType.Content, SectionTypeKey) == contentType);
        var models = Mock.Of<IPublishedModelFactory>(x => x.GetModelType("section") == typeof(SectionModel));

        BlockPreviewService service = CreateService();
        SetField(service, "_blockEditorConverter", new BlockEditorConverter(contentTypes, models, null!, null!, null!));
        SetField(service, "_blockModelFactory", new BlockModelFactory(Mock.Of<IPublishedValueFallback>()));

        // A view casts the value to its model, so a plain element would read as null there.
        Assert.That(Invoke(service, "ConvertToModel", element), Is.TypeOf<SectionModel>());
    }

    [Test]
    public void ViewData_HoldsTheParentValues()
    {
        BlockPreviewContext context = SetParentBlock(HeroKey);

        ViewDataDictionary viewData = CreateViewData(context);

        Assert.Multiple(() =>
        {
            Assert.That(viewData["parentBlockContent"], Is.SameAs(context.ParentBlockContent));
            Assert.That(viewData["parentBlockSettings"], Is.SameAs(context.ParentBlockSettings));
            Assert.That(viewData["areaAlias"], Is.EqualTo("left"));
        });
    }

    [Test]
    public void ViewData_ForABlockAtTheTopLevel_HasNoneOfTheKeys()
        => Assert.That(CreateViewData(SetParentBlock(SectionKey)).Keys,
            Has.None.AnyOf("parentBlockContent", "parentBlockSettings", "areaAlias"));

    [Test]
    public void Find_BlockWithAreasInsideAnotherBlock_ReturnsItsOwnItem()
    {
        BlockGridLayoutItem[] layout = CreateLayout();

        GridLayoutMatch? match = GridLayoutMatch.Find(layout, layout[0].Areas[0].Items[0]);

        // Returning the outer item here would cost the nested block its own areas.
        Assert.That(match!.Item, Is.SameAs(layout[0].Areas[0].Items[0]));
    }

    private static void AssertEmpty(BlockPreviewContext context) => Assert.Multiple(() =>
    {
        Assert.That(context.ParentBlockContent, Is.Null);
        Assert.That(context.ParentBlockSettings, Is.Null);
        Assert.That(context.AreaAlias, Is.Null);
    });

    private static BlockGridLayoutItem[] CreateLayout()
    {
        var hero = new BlockGridLayoutItem(HeroKey)
        {
            Areas = [new BlockGridLayoutAreaItem(HeroAreaKey) { Items = [new BlockGridLayoutItem(ButtonKey)] }],
        };
        return [new BlockGridLayoutItem(SectionKey, SectionSettingsKey) { Areas = [new BlockGridLayoutAreaItem(SectionAreaKey) { Items = [hero] }] }];
    }

    private BlockPreviewContext SetParentBlock(Guid contentKey, Action<BlockGridValue>? change = null, Guid? unreadable = null, Guid? layoutKey = null)
    {
        var value = new BlockGridValue(CreateLayout())
        {
            ContentData =
            [
                new BlockItemData { Key = SectionKey, ContentTypeKey = SectionTypeKey },
                new BlockItemData { Key = HeroKey, ContentTypeKey = HeroTypeKey },
                new BlockItemData { Key = ButtonKey },
            ],
            SettingsData = [new BlockItemData { Key = SectionSettingsKey }],
        };
        change?.Invoke(value);

        var converter = new Mock<IBlockDataConverter>();
        converter
            .Setup(x => x.ConvertToElement(It.IsAny<BlockItemData>(), It.IsAny<IPublishedContent>(), "da-DK"))
            .Returns((BlockItemData data, IPublishedElement _, string? _) => data.Key == unreadable
                ? throw new System.Text.Json.JsonException()
                : _elements[data.Key] = Mock.Of<IPublishedElement>());

        // The constructor takes several services this doesn't need, so set only the one it reads. The elements have
        // no content type, which means no generated model: they come back as they are.
        BlockPreviewService service = CreateService();
        SetField(service, "_blockDataConverter", converter.Object);

        var context = new BlockPreviewContext(new ControllerContext(), Mock.Of<IPublishedContent>(), "block", BlockType.BlockGrid);
        SetParentBlock(service, context, value, BlockPreviewService.FindLayoutItem(value.GetLayouts(), layoutKey, contentKey));
        return context;
    }

    private static BlockPreviewContext SetLibraryParent(Attempt<IPublishedElement?, ExternalElementStatus> result)
    {
        var hero = new BlockGridLayoutItem(HeroKey);
        var value = new BlockGridValue(
            [new BlockGridLayoutItem(SectionKey) { IsExternalContent = true, Areas = [new BlockGridLayoutAreaItem(SectionAreaKey) { Items = [hero] }] }]);

        BlockPreviewService service = CreateService();
        SetField(service, "_externalElementResolver", Mock.Of<IExternalElementResolver>(x => x.ResolveAsync(SectionKey) == Task.FromResult(result)));
        SetField(service, "_blockEditorConverter", new BlockEditorConverter(Mock.Of<IPublishedContentTypeCache>(), null!, null!, null!, null!));

        var context = new BlockPreviewContext(new ControllerContext(), Mock.Of<IPublishedContent>(), "block", BlockType.BlockGrid);
        SetParentBlock(service, context, value, hero);
        return context;
    }

    private static ViewDataDictionary CreateViewData(BlockPreviewContext context)
        => ((Task<ViewDataDictionary>)Invoke(CreateService(), "CreateViewDataAsync", null, context, false)!).GetAwaiter().GetResult();

    private static void SetParentBlock(BlockPreviewService service, BlockPreviewContext context, BlockGridValue value, IBlockLayoutItem? layoutItem)
        => ((Task)Invoke(service, "SetParentBlockAsync", context, new BlockEditorData<BlockGridValue, BlockGridLayoutItem>([], value), Config, layoutItem, "da-DK")!)
            .GetAwaiter().GetResult();

    private static BlockPreviewService CreateService()
        => (BlockPreviewService)RuntimeHelpers.GetUninitializedObject(typeof(BlockPreviewService));

    private static void SetField(BlockPreviewService service, string name, object value)
        => typeof(BlockPreviewService).GetField(name, BindingFlags.NonPublic | BindingFlags.Instance)!.SetValue(service, value);

    private static object? Invoke(BlockPreviewService service, string name, params object?[] arguments)
    {
        MethodInfo? method = typeof(BlockPreviewService).GetMethod(name, BindingFlags.NonPublic | BindingFlags.Instance);
        Assert.That(method, Is.Not.Null, $"BlockPreviewService no longer has a method named {name}; update this test.");
        return method!.Invoke(service, arguments);
    }

    private class SectionModel(IPublishedElement content, IPublishedValueFallback fallback) : PublishedElementModel(content, fallback);
}
