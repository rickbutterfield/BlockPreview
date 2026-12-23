using Moq;
using NUnit.Framework;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Community.BlockPreview.Helpers;

namespace Umbraco.Community.BlockPreview.Tests.Helpers;

[TestFixture]
public class UnsavedDocumentOverlayTests
{
    private static IPublishedProperty Property(string alias, object? value)
    {
        var propertyType = Mock.Of<IPublishedPropertyType>(x => x.Alias == alias);
        return Mock.Of<IPublishedProperty>(x => x.Alias == alias && x.PropertyType == propertyType && x.GetValue(It.IsAny<string?>(), It.IsAny<string?>()) == value);
    }

    private static Mock<IPublishedContent> Content(params IPublishedProperty[] properties)
    {
        var content = new Mock<IPublishedContent>();
        content.SetupGet(x => x.Name).Returns("Saved name");
        content.SetupGet(x => x.Properties).Returns(properties);
        foreach (IPublishedProperty property in properties)
            content.Setup(x => x.GetProperty(property.Alias)).Returns(property);
        return content;
    }

    [Test]
    public void Overlay_ReplacesOnlyThePropertiesItIsGiven()
    {
        IPublishedProperty savedTitle = Property("title", "Saved title");
        IPublishedProperty savedSummary = Property("summary", "Saved summary");
        IPublishedProperty unsavedTitle = Property("title", "Unsaved title");

        var overlay = new UnsavedDocumentOverlay(
            Content(savedTitle, savedSummary).Object,
            Mock.Of<IPublishedValueFallback>(),
            name: null,
            property => property.Alias == "title" ? unsavedTitle : null);

        Assert.That(overlay.GetProperty("title"), Is.SameAs(unsavedTitle));
        Assert.That(overlay.GetProperty("TITLE"), Is.SameAs(unsavedTitle));
        Assert.That(overlay.GetProperty("summary"), Is.SameAs(savedSummary));
        Assert.That(overlay.GetProperty("missing"), Is.Null);
        Assert.That(overlay.Properties, Is.EqualTo(new[] { unsavedTitle, savedSummary }));
    }

    [Test]
    public void Overlay_UsesTheEditorsName_WhenItHasOne()
    {
        var withName = new UnsavedDocumentOverlay(Content().Object, Mock.Of<IPublishedValueFallback>(), "Unsaved name", _ => null);
        var withoutName = new UnsavedDocumentOverlay(Content().Object, Mock.Of<IPublishedValueFallback>(), " ", _ => null);

        Assert.That(withName.Name, Is.EqualTo("Unsaved name"));
        Assert.That(withoutName.Name, Is.EqualTo("Saved name"));
    }

    [Test]
    public void Overlay_KeepsTheWrappedContent()
    {
        Mock<IPublishedContent> content = Content();

        var overlay = new UnsavedDocumentOverlay(content.Object, Mock.Of<IPublishedValueFallback>(), null, _ => null);

        Assert.That(overlay.Unwrap(), Is.SameAs(content.Object));
    }

    [TestCase(null, null, "unsaved")]
    [TestCase("en-US", null, "unsaved")]
    [TestCase("da-DK", null, "saved")]
    [TestCase("en-US", "vip", "saved")]
    public void Property_ReturnsTheUnsavedValueOnlyForItsOwnCultureAndTheDefaultSegment(string? culture, string? segment, string expected)
    {
        var propertyType = Mock.Of<IPublishedPropertyType>(x => x.Alias == "title" && x.Variations == ContentVariation.CultureAndSegment);
        IPublishedProperty Returning(string value) => Mock.Of<IPublishedProperty>(x =>
            x.Alias == "title" && x.PropertyType == propertyType && x.GetValue(It.IsAny<string?>(), It.IsAny<string?>()) == value);
        var accessor = Mock.Of<IVariationContextAccessor>(x => x.VariationContext == new VariationContext("en-US", null));

        var property = new UnsavedDocumentProperty(Returning("saved"), Returning("unsaved"), accessor, "en-US");

        Assert.That(property.GetValue(culture, segment), Is.EqualTo(expected));
    }
}
