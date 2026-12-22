using Moq;
using NUnit.Framework;
using Umbraco.Cms.Core.Cache;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.PublishedCache;
using Umbraco.Cms.Core.Serialization;
using Umbraco.Cms.Core.Services;
using Umbraco.Community.BlockPreview.Interfaces;
using Umbraco.Community.BlockPreview.Models;
using Umbraco.Community.BlockPreview.Services;

namespace Umbraco.Community.BlockPreview.Tests.Services;

[TestFixture]
public class PreviewDocumentValuesServiceTests
{
    private static readonly Guid DocumentTypeKey = Guid.NewGuid();
    private static readonly Guid UserKey = Guid.NewGuid();

    private Mock<IJsonSerializer> _jsonSerializer = null!;
    private Mock<IContentTypeService> _contentTypeService = null!;
    private PreviewDocumentValuesService _service = null!;

    [SetUp]
    public void SetUp()
    {
        _jsonSerializer = new Mock<IJsonSerializer>();
        _contentTypeService = new Mock<IContentTypeService>();

        var appCaches = new AppCaches(
            new ObjectCacheAppCache(),
            Mock.Of<IRequestCache>(),
            new IsolatedCaches(_ => Mock.Of<IAppPolicyCache>()));

        _service = new PreviewDocumentValuesService(
            appCaches,
            _jsonSerializer.Object,
            _contentTypeService.Object,
            Mock.Of<IBlockDataConverter>(),
            Mock.Of<IPublishedModelFactory>(),
            Mock.Of<IVariationContextAccessor>(x => x.VariationContext == new VariationContext("en-US", null)));
    }

    private void Deserializes(string json, PreviewDocumentValues? values)
        => _jsonSerializer.Setup(x => x.Deserialize<PreviewDocumentValues>(json)).Returns(values);

    [Test]
    public void Store_ThenGet_ReturnsTheValuesToTheSameUserOnly()
    {
        var values = new PreviewDocumentValues { DocumentTypeKey = DocumentTypeKey };
        Deserializes("{}", values);

        Guid? key = _service.Store(UserKey, "{}");

        Assert.That(key, Is.Not.Null);
        Assert.That(_service.Get(UserKey, key!.Value), Is.SameAs(values));
        Assert.That(_service.Get(Guid.NewGuid(), key.Value), Is.Null);
        Assert.That(_service.Get(UserKey, Guid.NewGuid()), Is.Null);
    }

    [Test]
    public void Store_KeepsOnlyTheMostRecentValuesPerUser()
    {
        Deserializes("{}", new PreviewDocumentValues { DocumentTypeKey = DocumentTypeKey });

        Guid[] keys = Enumerable.Range(0, PreviewDocumentValuesService.MaxEntriesPerUser + 1)
            .Select(_ => _service.Store(UserKey, "{}")!.Value)
            .ToArray();

        Assert.That(_service.Get(UserKey, keys[0]), Is.Null, "the oldest values should be replaced");
        Assert.That(keys.Skip(1).Select(key => _service.Get(UserKey, key)), Has.All.Not.Null);
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public void Store_WithoutJson_StoresNothing(string? json)
    {
        Assert.That(_service.Store(UserKey, json), Is.Null);
    }

    [Test]
    public void Store_WithoutADocumentType_StoresNothing()
    {
        Deserializes("{}", new PreviewDocumentValues());

        Assert.That(_service.Store(UserKey, "{}"), Is.Null);
    }

    [Test]
    public void Apply_ToContentOfAnotherType_ReturnsTheContentUnchanged()
    {
        var contentType = Mock.Of<IPublishedContentType>(x => x.Key == Guid.NewGuid());
        var content = Mock.Of<IPublishedContent>(x => x.ContentType == contentType);

        IPublishedContent result = _service.Apply(content, new PreviewDocumentValues { DocumentTypeKey = DocumentTypeKey }, "en-US");

        Assert.That(result, Is.SameAs(content));
        _contentTypeService.Verify(x => x.Get(It.IsAny<Guid>()), Times.Never);
    }

    private static PreviewDocumentPropertyValue Value(string alias, string? culture, string? segment = null)
        => new() { Alias = alias, Culture = culture, Segment = segment, Value = $"{alias}:{culture}:{segment}" };

    [Test]
    public void SelectValues_PicksTheCultureForVariantPropertiesAndTheInvariantValueOtherwise()
    {
        var values = new[]
        {
            Value("title", "en-US"),
            Value("title", "da-DK"),
            Value("title", "en-US", "vip"),
            Value("theme", null),
            Value("theme", "en-US"),
            Value("removed", null),
        };

        bool? VariesByCulture(string alias) => alias switch
        {
            "title" => true,
            "theme" => false,
            _ => null,
        };

        IReadOnlyList<PreviewDocumentPropertyValue> selected = PreviewDocumentValuesService.SelectValues(values, VariesByCulture, "en-us");

        Assert.That(selected.Select(x => x.Value), Is.EquivalentTo(new[] { "title:en-US:", "theme::" }));
    }

    [Test]
    public void SelectValues_WithoutACulture_SkipsVariantProperties()
    {
        IReadOnlyList<PreviewDocumentPropertyValue> selected = PreviewDocumentValuesService.SelectValues(
            [Value("title", "en-US")],
            _ => true,
            culture: null);

        Assert.That(selected, Is.Empty);
    }

    [Test]
    public void SelectName_PicksTheNameForTheCulture()
    {
        var names = new[]
        {
            new PreviewDocumentVariantName { Culture = "en-US", Name = "Hello" },
            new PreviewDocumentVariantName { Culture = "da-DK", Name = "Hej" },
            new PreviewDocumentVariantName { Culture = null, Name = "Invariant" },
        };

        Assert.That(PreviewDocumentValuesService.SelectName(names, "da-dk", variesByCulture: true), Is.EqualTo("Hej"));
        Assert.That(PreviewDocumentValuesService.SelectName(names, "da-DK", variesByCulture: false), Is.EqualTo("Invariant"));
        Assert.That(PreviewDocumentValuesService.SelectName(names, "fr-FR", variesByCulture: true), Is.Null);
    }

    [Test]
    public void Get_KeepsValuesThatAreStillInUse()
    {
        Deserializes("{}", new PreviewDocumentValues { DocumentTypeKey = DocumentTypeKey });
        Guid inUse = _service.Store(UserKey, "{}")!.Value;
        Guid unused = _service.Store(UserKey, "{}")!.Value;

        for (var i = 0; i < PreviewDocumentValuesService.MaxEntriesPerUser; i++)
        {
            Assert.That(_service.Get(UserKey, inUse), Is.Not.Null);
            _service.Store(UserKey, "{}");
        }

        Assert.That(_service.Get(UserKey, inUse), Is.Not.Null);
        Assert.That(_service.Get(UserKey, unused), Is.Null);
    }

    private static IPublishedPropertyType PublishedPropertyType(string alias, ContentVariation variations)
    {
        var type = new Mock<IPublishedPropertyType>();
        type.SetupGet(x => x.Alias).Returns(alias);
        type.SetupGet(x => x.Variations).Returns(variations);
        type.SetupGet(x => x.CacheLevel).Returns(PropertyCacheLevel.Element);
        type.SetupGet(x => x.DeliveryApiCacheLevel).Returns(PropertyCacheLevel.Element);
        type.SetupGet(x => x.DeliveryApiCacheLevelForExpansion).Returns(PropertyCacheLevel.Element);
        type.Setup(x => x.IsValue(It.IsAny<object?>(), It.IsAny<PropertyValueLevel>()))
            .Returns((object? value, PropertyValueLevel _) => value is string text && text.Length > 0);
        type.Setup(x => x.ConvertSourceToInter(It.IsAny<IPublishedElement>(), It.IsAny<object?>(), It.IsAny<bool>()))
            .Returns((IPublishedElement _, object? source, bool _) => source);
        type.Setup(x => x.ConvertInterToObject(It.IsAny<IPublishedElement>(), It.IsAny<PropertyCacheLevel>(), It.IsAny<object?>(), It.IsAny<bool>()))
            .Returns((IPublishedElement _, PropertyCacheLevel _, object? inter, bool _) => inter);
        return type.Object;
    }

    private static IPublishedProperty SavedProperty(IPublishedPropertyType type)
    {
        var property = new Mock<IPublishedProperty>();
        property.SetupGet(x => x.Alias).Returns(type.Alias);
        property.SetupGet(x => x.PropertyType).Returns(type);
        property.Setup(x => x.GetValue(It.IsAny<string?>(), It.IsAny<string?>()))
            .Returns((string? culture, string? _) => $"saved {type.Alias} {culture}".TrimEnd());
        property.Setup(x => x.HasValue(It.IsAny<string?>(), It.IsAny<string?>())).Returns(true);
        return property.Object;
    }

    /// <summary>
    /// A page with a culture-variant title, an invariant theme and an invariant body, previewed in en-US.
    /// </summary>
    private IPublishedContent ApplyToPage(bool isStandIn, string? name, params PreviewDocumentPropertyValue[] values)
    {
        (string Alias, ContentVariation Variations)[] definitions =
            [("title", ContentVariation.Culture), ("theme", ContentVariation.Nothing), ("body", ContentVariation.Nothing)];

        IPropertyType[] propertyTypes = definitions
            .Select(x => Mock.Of<IPropertyType>(type => type.Alias == x.Alias && type.Variations == x.Variations))
            .ToArray();
        _contentTypeService.Setup(x => x.Get(DocumentTypeKey)).Returns(Mock.Of<IContentType>(x =>
            x.Key == DocumentTypeKey && x.Alias == "page" && x.Variations == ContentVariation.Culture && x.CompositionPropertyTypes == propertyTypes));

        IPublishedPropertyType[] publishedTypes = definitions.Select(x => PublishedPropertyType(x.Alias, x.Variations)).ToArray();
        var publishedType = new Mock<IPublishedContentType>();
        publishedType.SetupGet(x => x.Key).Returns(DocumentTypeKey);
        publishedType.SetupGet(x => x.PropertyTypes).Returns(publishedTypes);
        publishedType.Setup(x => x.GetPropertyIndex(It.IsAny<string>()))
            .Returns((string alias) => Array.FindIndex(publishedTypes, type => type.Alias == alias));

        IPublishedProperty[] saved = publishedTypes.Select(SavedProperty).ToArray();
        var content = new Mock<IPublishedContent>();
        content.SetupGet(x => x.Name).Returns("Saved name");
        content.SetupGet(x => x.ContentType).Returns(publishedType.Object);
        content.SetupGet(x => x.Properties).Returns(saved);

        return _service.Apply(
            content.Object,
            new PreviewDocumentValues
            {
                DocumentTypeKey = DocumentTypeKey,
                Names = [new PreviewDocumentVariantName { Culture = "en-US", Name = name }],
                Values = [.. values],
            },
            "en-US",
            isStandIn);
    }

    private static PreviewDocumentPropertyValue Unsaved(string alias, string? culture, object? value)
        => new() { Alias = alias, Culture = culture, Value = value };

    [Test]
    public void Apply_ToASavedDocument_ReplacesOnlyTheValuesTheEditorSent()
    {
        IPublishedContent page = ApplyToPage(isStandIn: false, "New name", Unsaved("title", "en-US", "New title"), Unsaved("theme", null, "dark"));

        Assert.That(page.Name, Is.EqualTo("New name"));
        Assert.That(page.GetProperty("title")!.GetValue(), Is.EqualTo("New title"));
        Assert.That(page.GetProperty("title")!.GetValue("en-us"), Is.EqualTo("New title"));
        Assert.That(page.GetProperty("theme")!.GetValue(), Is.EqualTo("dark"));
        Assert.That(page.GetProperty("theme")!.GetValue("da-DK"), Is.EqualTo("dark"), "an invariant value applies to every culture");
        Assert.That(page.GetProperty("body")!.GetValue(), Is.EqualTo("saved body"));
    }

    [Test]
    public void Apply_ForAnotherCulture_KeepsTheSavedValue()
    {
        IPublishedContent page = ApplyToPage(isStandIn: false, "New name", Unsaved("title", "en-US", "New title"));

        Assert.That(page.GetProperty("title")!.GetValue("da-DK"), Is.EqualTo("saved title da-DK"));
    }

    [Test]
    public void Apply_WithAClearedValue_ShowsItCleared()
    {
        IPublishedContent page = ApplyToPage(isStandIn: false, "New name", Unsaved("title", "en-US", string.Empty));

        Assert.That(page.GetProperty("title")!.HasValue(), Is.False);
        Assert.That(page.GetProperty("title")!.HasValue("da-DK"), Is.True, "a view can still fall back to another language");
    }

    [Test]
    public void Apply_ToAStandIn_ShowsNothingOfThatDocument()
    {
        IPublishedContent page = ApplyToPage(isStandIn: true, name: null, Unsaved("title", "en-US", "New title"));

        Assert.That(page.Name, Is.Empty);
        Assert.That(page.GetProperty("title")!.GetValue(), Is.EqualTo("New title"));
        Assert.That(page.GetProperty("title")!.GetValue("da-DK"), Is.Null);
        Assert.That(page.GetProperty("theme")!.GetValue(), Is.Null);
        Assert.That(page.Properties.Select(property => property.GetValue()), Has.None.StartsWith("saved"));
    }

    [Test]
    public void Apply_GivesConvertersTheOverlay_SoTheyReadOtherUnsavedValues()
    {
        IPublishedElement? owner = null;
        IPublishedContent page = ApplyToPage(isStandIn: false, "New name", Unsaved("title", "en-US", "New title"), Unsaved("theme", null, "dark"));
        Mock.Get(page.GetProperty("title")!.PropertyType)
            .Setup(x => x.ConvertSourceToInter(It.IsAny<IPublishedElement>(), It.IsAny<object?>(), It.IsAny<bool>()))
            .Returns((IPublishedElement element, object? source, bool _) => { owner = element; return source; });

        page.GetProperty("title")!.GetValue();

        Assert.That(owner?.GetProperty("theme")?.GetValue(), Is.EqualTo("dark"));
    }
}
