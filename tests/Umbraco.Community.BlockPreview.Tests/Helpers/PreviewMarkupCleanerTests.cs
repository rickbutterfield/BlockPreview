using NUnit.Framework;
using Umbraco.Community.BlockPreview.Helpers;

namespace Umbraco.Community.BlockPreview.Tests.Helpers;

[TestFixture]
public class PreviewMarkupCleanerTests
{
    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public void Clean_WithEmptyMarkup_ReturnsItUnchanged(string? markup)
    {
        Assert.That(PreviewMarkupCleaner.Clean(markup!), Is.EqualTo(markup));
    }

    [Test]
    public void Clean_WithLink_DisablesNavigation()
    {
        var result = PreviewMarkupCleaner.Clean("<a href=\"/about\">About</a>");

        Assert.That(result, Is.EqualTo("<a href=\"javascript:;\" data-block-preview-link=\"true\">About</a>"));
    }

    [Test]
    public void Clean_WithFormElements_DisablesThem()
    {
        var result = PreviewMarkupCleaner.Clean("<input type=\"text\"><button>Go</button>");

        Assert.That(result, Does.Contain("<input type=\"text\" disabled=\"disabled\">"));
        Assert.That(result, Does.Contain("<button disabled=\"disabled\">Go</button>"));
    }

    [TestCase("<img src=\"x\" onerror=\"alert(1)\">", "onerror")]
    [TestCase("<div ONCLICK=\"alert(1)\">Text</div>", "ONCLICK")]
    [TestCase("<svg onload=\"alert(1)\"></svg>", "onload")]
    public void Clean_WithEventHandlerAttribute_RemovesIt(string markup, string attribute)
    {
        var result = PreviewMarkupCleaner.Clean(markup);

        Assert.That(result, Does.Not.Contain(attribute).IgnoreCase);
    }

    [TestCase("<script>alert(1)</script><p>Text</p>")]
    [TestCase("<base href=\"https://example.com/\"><p>Text</p>")]
    [TestCase("<meta http-equiv=\"refresh\" content=\"0;url=https://example.com\"><p>Text</p>")]
    public void Clean_WithActiveElement_RemovesItAndKeepsTheRest(string markup)
    {
        var result = PreviewMarkupCleaner.Clean(markup);

        Assert.That(result, Is.EqualTo("<p>Text</p>"));
    }

    [TestCase("<iframe src=\"javascript:alert(1)\"></iframe>")]
    [TestCase("<iframe src=\" JaVaScRiPt:alert(1)\"></iframe>")]
    [TestCase("<iframe src=\"java&#x09;script:alert(1)\"></iframe>")]
    [TestCase("<object data=\"data:text/html,<script>alert(1)</script>\"></object>")]
    [TestCase("<embed src=\"vbscript:msgbox(1)\">")]
    public void Clean_WithScriptUrl_RemovesTheAttribute(string markup)
    {
        var result = PreviewMarkupCleaner.Clean(markup);

        Assert.That(result, Does.Not.Contain("script:").IgnoreCase);
        Assert.That(result, Does.Not.Contain("data:text/html").IgnoreCase);
    }

    [Test]
    public void Clean_WithIframeSrcdoc_RemovesTheAttribute()
    {
        var result = PreviewMarkupCleaner.Clean("<iframe srcdoc=\"<script>alert(1)</script>\"></iframe>");

        Assert.That(result, Is.EqualTo("<iframe></iframe>"));
    }

    [TestCase("<svg><set attributeName=\"onmouseover\" to=\"alert(1)\"/></svg>")]
    [TestCase("<svg><a><animate attributeName=\"href\" values=\"javascript:alert(1)\"/></a></svg>")]
    public void Clean_WithSvgAnimationOfHandlerOrLink_RemovesIt(string markup)
    {
        var result = PreviewMarkupCleaner.Clean(markup);

        Assert.That(result, Does.Not.Contain("<set").And.Not.Contain("<animate"));
    }

    [Test]
    public void Clean_WithSvgAnimationOfOtherAttribute_KeepsIt()
    {
        const string markup = "<svg><circle r=\"5\"><animate attributeName=\"r\" values=\"5;10\"></animate></circle></svg>";

        // HtmlAgilityPack writes attribute names in lower case, which browsers accept for SVG too.
        Assert.That(PreviewMarkupCleaner.Clean(markup), Is.EqualTo(markup).IgnoreCase);
    }

    [TestCase("<img src=\"/media/image.jpg\" alt=\"Image\">")]
    [TestCase("<img src=\"data:image/png;base64,iVBORw0KGgo=\" alt=\"Inline\">")]
    [TestCase("<iframe src=\"https://www.youtube.com/embed/abc\"></iframe>")]
    [TestCase("<style>.block { color: red; }</style><div class=\"block\" style=\"margin: 0\">Text</div>")]
    [TestCase("<p data-online=\"true\">Text</p>")]
    [TestCase("<svg><style>.cls-1{fill:red}</style><path class=\"cls-1\"></path></svg>")]
    [TestCase("<svg><use href=\"/assets/sprite.svg#icon\"></use></svg>")]
    public void Clean_WithSafeMarkup_LeavesItUnchanged(string markup)
    {
        Assert.That(PreviewMarkupCleaner.Clean(markup), Is.EqualTo(markup));
    }

    [TestCase("<xmp><p title=\"</xmp><img src=x onerror=alert(1)>\"></p></xmp>")]
    [TestCase("<noembed><p title=\"</noembed><img src=x onerror=alert(1)>\"></p></noembed>")]
    [TestCase("<noframes><p title=\"</noframes><img src=x onerror=alert(1)>\"></p></noframes>")]
    [TestCase("<noscript><p title=\"</noscript><img src=x onerror=alert(1)>\"></p></noscript>")]
    [TestCase("<iframe><p title=\"</iframe><img src=x onerror=alert(1)>\"></p></iframe>")]
    [TestCase("<svg><style><img src=x onerror=alert(1)></style></svg>")]
    [TestCase("<math><style><img src=x onerror=alert(1)></style></math>")]
    public void Clean_WithMarkupTheBrowserParsesDifferently_RemovesTheHiddenHandler(string markup)
    {
        var result = PreviewMarkupCleaner.Clean(markup);

        Assert.That(result, Does.Not.Contain("onerror").IgnoreCase);
    }

    [Test]
    public void Clean_WithHtmlStyleElement_KeepsIt()
    {
        var result = PreviewMarkupCleaner.Clean("<style>.a{color:red}</style><p class=\"a\">Text</p>");

        Assert.That(result, Is.EqualTo("<style>.a{color:red}</style><p class=\"a\">Text</p>"));
    }

    [TestCase("<div data-block-preview-interactive><p><button>Next</button></p></div>")]
    [TestCase("<button data-block-preview-interactive>Next</button>")]
    [TestCase("<div data-block-preview-interactive><input type=\"radio\"><select></select><textarea></textarea></div>")]
    public void Clean_WithControlsInAnInteractiveComponent_LeavesThemEnabled(string markup)
    {
        Assert.That(PreviewMarkupCleaner.Clean(markup), Does.Not.Contain("disabled"));
    }

    [Test]
    public void Clean_WithLinksInAnInteractiveComponent_MarksOnlyTheOnesTheViewMarked()
    {
        var result = PreviewMarkupCleaner.Clean("<div data-block-preview-interactive><a href=\"#2\">2</a><a href=\"/x\" data-block-preview-link>Edit</a></div>");

        Assert.That(result, Does.Contain("<a href=\"javascript:;\">2</a>"));
        Assert.That(result, Does.Contain("data-block-preview-link=\"true\">Edit</a>").Or.Contain("data-block-preview-link>Edit</a>"));
    }

    [Test]
    public void Clean_WithAnInteractiveComponent_StillDisablesControlsOutsideIt()
    {
        var result = PreviewMarkupCleaner.Clean("<div data-block-preview-interactive><button>Next</button></div><button>Buy</button>");

        Assert.That(result, Is.EqualTo("<div data-block-preview-interactive><button>Next</button></div><button disabled=\"disabled\">Buy</button>"));
    }
}
