import { expect } from '@open-wc/testing';
import { sanitizePreviewMarkup } from './preview-markup-sanitizer';

/** Parses markup the way lit's unsafeHTML does and lists any element that still carries an event handler. */
function liveHandlers(markup: string): string[] {
    const template = document.createElement('template');
    template.innerHTML = markup;
    return [...template.content.querySelectorAll('*')]
        .filter((element) => [...element.attributes].some((attribute) => /^on/i.test(attribute.name)))
        .map((element) => element.outerHTML);
}

describe('sanitizePreviewMarkup', () => {
    // Output of the server-side PreviewMarkupCleaner for markup that its HTML parser reads
    // differently to the browser's. Each of these ran script in the back office before.
    const serverCleanerBypasses = [
        '<xmp><p title="</xmp><img src=x onerror=alert(1)>"></p></xmp>',
        '<noembed><p title="</noembed><img src=x onerror=alert(1)>"></p></noembed>',
        '<noframes><p title="</noframes><img src=x onerror=alert(1)>"></p></noframes>',
        '<iframe><p title="</iframe><img src=x onerror=alert(1)>"></p></iframe>',
        '<svg><style><img src=x onerror=alert(1)></style></svg>',
        '<img src=x onerror=alert(1)// src=x></img src=x onerror=alert(1)//>',
    ];

    for (const markup of serverCleanerBypasses) {
        it(`leaves no event handler in ${markup}`, () => {
            expect(liveHandlers(sanitizePreviewMarkup(markup))).to.deep.equal([]);
        });
    }

    it('keeps the inert link target the server sets', () => {
        const result = sanitizePreviewMarkup('<a href="javascript:;" data-block-preview-link="true">About</a>');
        expect(result).to.equal('<a href="javascript:;" data-block-preview-link="true">About</a>');
    });

    it('removes any other javascript: link', () => {
        expect(sanitizePreviewMarkup('<a href="javascript:alert(1)">x</a>')).to.equal('<a>x</a>');
    });

    it('keeps a leading style element', () => {
        expect(sanitizePreviewMarkup('<style>.a{color:red}</style><p class="a">x</p>')).to.contain('<style>');
    });

    it('sandboxes a cross-origin embed without top navigation', () => {
        const template = document.createElement('template');
        template.innerHTML = sanitizePreviewMarkup('<iframe src="https://www.youtube.com/embed/x" allowfullscreen></iframe>');
        const iframe = template.content.querySelector('iframe')!;
        const sandbox = iframe.getAttribute('sandbox')!.split(' ');

        expect(iframe.hasAttribute('allowfullscreen')).to.be.true;
        expect(sandbox).to.include('allow-scripts');
        expect(sandbox).to.include('allow-same-origin');
        expect(sandbox).not.to.include('allow-top-navigation');
    });

    it('gives a same-origin iframe an opaque origin', () => {
        const template = document.createElement('template');
        template.innerHTML = sanitizePreviewMarkup('<iframe src="/umbraco"></iframe>');
        expect(template.content.querySelector('iframe')!.getAttribute('sandbox')).not.to.contain('allow-same-origin');
    });

    it('keeps web components but not back office elements', () => {
        const result = sanitizePreviewMarkup('<my-carousel data-x="1" onclick="alert(1)">a</my-carousel><umb-modal>b</umb-modal>');
        expect(result).to.equal('<my-carousel data-x="1">a</my-carousel>b');
    });

    it('keeps the Block Grid area elements that GetPreviewBlockGridItemAreasHtmlAsync writes', () => {
        // Exactly what BlockPreviewTemplateExtensions puts into a preview.
        const areas =
            '<umb-block-grid-areas-container slot="areas"></umb-block-grid-areas-container>' +
            '<umb-block-grid-entries part="area" class="umb-block-grid__area" area-key="7f1f2b4e-1c2d-4e5f-8a9b-0c1d2e3f4a5b"></umb-block-grid-entries>';

        expect(sanitizePreviewMarkup(areas)).to.equal(areas);
    });

    function parse(markup: string) {
        const template = document.createElement('template');
        template.innerHTML = sanitizePreviewMarkup(markup);
        return template.content;
    }

    for (const src of [
        'https://evil.example/redirects-to-our-media',
        'https://www.youtube.com.evil.example/embed/x',
        'https://www.youtube.com/redirect?q=x',
        'https://www.google.com/url?q=x',
        'https://www.google.com/maps/embedded',
        'http://www.youtube.com/embed/x',
        '//evil.example/embed/',
    ]) {
        it(`gives a frame that could redirect here an opaque origin: ${src}`, () => {
            const sandbox = parse(`<iframe src="${src}"></iframe>`).querySelector('iframe')!.getAttribute('sandbox');
            expect(sandbox).to.contain('allow-scripts');
            expect(sandbox).not.to.contain('allow-same-origin');
            expect(sandbox).not.to.contain('escape-sandbox');
        });
    }

    for (const src of [
        'https://www.youtube-nocookie.com/embed/x',
        'https://player.vimeo.com/video/1',
        'https://www.google.com/maps/embed?pb=x',
    ]) {
        it(`lets a known embed keep its own origin: ${src}`, () => {
            expect(parse(`<iframe src="${src}"></iframe>`).querySelector('iframe')!.getAttribute('sandbox')).to.contain('allow-same-origin');
        });
    }

    it('never loosens a sandbox the block view set', () => {
        const sandbox = (value: string) =>
            parse(`<iframe src="https://www.youtube.com/embed/x" sandbox="${value}"></iframe>`).querySelector('iframe')!.getAttribute('sandbox');

        expect(sandbox('')).to.equal('');
        expect(sandbox('allow-scripts allow-top-navigation')).to.equal('allow-scripts');
    });

    it('keeps sprite icons from this document and this site', () => {
        for (const href of ['#icon', '/assets/sprite.svg#icon']) {
            const uses = parse(`<svg><use href="${href}"></use><use xlink:href="${href}"></use></svg>`).querySelectorAll('use');
            expect(uses).to.have.length(2);
            expect(uses[0].getAttribute('href')).to.equal(href);
            expect(uses[1].getAttribute('xlink:href')).to.equal(href);
        }
    });

    it('drops the reference of an icon from anywhere else', () => {
        for (const href of ['https://evil.example/x.svg#icon', 'data:image/svg+xml,<svg id=x></svg>#x', 'javascript:alert(1)']) {
            const uses = parse(`<svg><use href="${href}"></use><use xlink:href="${href}"></use></svg>`).querySelectorAll('use');
            for (const use of uses) {
                expect(use.hasAttribute('href')).to.equal(false);
                expect(use.hasAttribute('xlink:href')).to.equal(false);
            }
        }
    });

    it('keeps range queries working', () => {
        const css = '@media (width <= 600px){.a{color:red}} @media (400px < width){.a{color:red}} @media (width<600px){.a{color:red}}';
        const style = parse(`<style>${css}</style>`).querySelector('style')!;
        document.head.append(style);
        const conditions = [...style.sheet!.cssRules].map((rule) => (rule as CSSMediaRule).conditionText);
        style.remove();

        expect(conditions).to.deep.equal(['(width <= 600px)', '(400px < width)', '(width < 600px)']);
    });

    it('keeps styles whose text contains a tag', () => {
        const style = parse(`<style>/* for <div> */ .a{background-image:url("data:image/svg+xml;utf8,<svg xmlns='x'></svg>");color:red}</style>`).querySelector('style')!;
        document.head.append(style);
        const rule = style.sheet!.cssRules[0] as CSSStyleRule;
        style.remove();

        expect(rule.style.color).to.equal('red');
        expect(rule.style.backgroundImage).to.contain("<svg xmlns='x'></svg>");
    });
});
