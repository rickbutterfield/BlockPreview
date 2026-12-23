using Moq;
using NUnit.Framework;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Community.BlockPreview.Helpers;

namespace Umbraco.Community.BlockPreview.Tests.Helpers;

[TestFixture]
public class UnsavedValuePropertyTests
{
    private readonly IPublishedElement _owner = Mock.Of<IPublishedElement>();
    private Mock<IPublishedPropertyType> _type = null!;

    [SetUp]
    public void SetUp()
    {
        _type = new Mock<IPublishedPropertyType>();
        _type.SetupGet(x => x.Alias).Returns("title");
        _type.SetupGet(x => x.CacheLevel).Returns(PropertyCacheLevel.Elements);
        _type.SetupGet(x => x.DeliveryApiCacheLevel).Returns(PropertyCacheLevel.Elements);
        _type.Setup(x => x.IsValue(It.IsAny<object?>(), It.IsAny<PropertyValueLevel>())).Returns((bool?)null);
        _type.Setup(x => x.ConvertSourceToInter(_owner, It.IsAny<object?>(), true))
            .Returns((IPublishedElement _, object? source, bool _) => $"inter({source})");
        _type.Setup(x => x.ConvertInterToObject(_owner, PropertyCacheLevel.None, It.IsAny<object?>(), true))
            .Returns((IPublishedElement _, PropertyCacheLevel _, object? inter, bool _) => $"object({inter})");
        _type.Setup(x => x.ConvertInterToDeliveryApiObject(_owner, PropertyCacheLevel.None, It.IsAny<object?>(), true, It.IsAny<bool>()))
            .Returns((IPublishedElement _, PropertyCacheLevel _, object? inter, bool _, bool expanding) => $"api({inter}, {expanding})");
    }

    [Test]
    public void Values_RunThroughThePropertysConverter()
    {
        var property = new UnsavedValueProperty(_type.Object, "New title", () => _owner);

        Assert.That(property.Alias, Is.EqualTo("title"));
        Assert.That(property.GetSourceValue(), Is.EqualTo("New title"));
        Assert.That(property.GetValue(), Is.EqualTo("object(inter(New title))"));
        Assert.That(property.GetDeliveryApiValue(expanding: true), Is.EqualTo("api(inter(New title), True)"));
    }

    [Test]
    public void GetValue_ConvertsOnce()
    {
        var property = new UnsavedValueProperty(_type.Object, "New title", () => _owner);

        property.GetValue();
        property.GetValue("en-US");

        _type.Verify(x => x.ConvertInterToObject(It.IsAny<IPublishedElement>(), It.IsAny<PropertyCacheLevel>(), It.IsAny<object?>(), It.IsAny<bool>()), Times.Once);
    }

    [TestCase(PropertyValueLevel.Source, "New title")]
    [TestCase(PropertyValueLevel.Inter, "inter(New title)")]
    [TestCase(PropertyValueLevel.Object, "object(inter(New title))")]
    public void HasValue_AsksTheConverterAtEachLevelUntilItKnows(PropertyValueLevel level, string value)
    {
        _type.Setup(x => x.IsValue(value, level)).Returns(true);

        Assert.That(new UnsavedValueProperty(_type.Object, "New title", () => _owner).HasValue(), Is.True);
    }

    [Test]
    public void HasValue_WhenNoLevelKnows_IsFalse()
        => Assert.That(new UnsavedValueProperty(_type.Object, "New title", () => _owner).HasValue(), Is.False);
}
