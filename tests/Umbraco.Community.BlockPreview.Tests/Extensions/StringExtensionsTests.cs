using NUnit.Framework;
using Umbraco.Community.BlockPreview.Extensions;

namespace Umbraco.Community.BlockPreview.Tests.Extensions;

/// <summary>
/// Previews render in the content's culture, but aliases and view names are not text in that language.
/// Turkish upper-cases "i" to "\u0130", which would look for a view that does not exist.
/// </summary>
[TestFixture]
public class StringExtensionsTests
{
    [Test]
    [SetCulture("tr-TR")]
    public void ToPascalCase_IgnoresTheCurrentCulture()
        => Assert.That("imageBlock".ToPascalCase(), Is.EqualTo("ImageBlock"));

    [Test]
    [SetCulture("tr-TR")]
    public void ToCamelCase_IgnoresTheCurrentCulture()
        => Assert.That("ImageBlock".ToCamelCase(), Is.EqualTo("imageBlock"));
}
