import { DOMPurify } from '@umbraco-cms/backoffice/external/dompurify';

/** The inert link target the server puts on every `<a>` in a preview (see PreviewMarkupCleaner). */
const INERT_LINK_HREF = 'javascript:;';

/** Custom elements whose tag starts with this are the back office's own, and must not be created by preview markup. */
const BACKOFFICE_ELEMENT_PREFIX = 'umb-';

/**
 * The back office elements that preview markup is meant to contain. `GetPreviewBlockGridItemAreasHtmlAsync`
 * writes these so a Block Grid preview can show and edit its areas.
 */
const ALLOWED_BACKOFFICE_ELEMENTS = ['umb-block-grid-areas-container', 'umb-block-grid-entries'];

/**
 * Sandbox for iframes in a preview. Embeds (videos, maps) keep working, but they can
 * never navigate the back office itself, because `allow-top-navigation` is left out.
 */
const IFRAME_SANDBOX = ['allow-scripts', 'allow-popups', 'allow-presentation'];

/** What a known embed gets on top: its own origin, and normal pages for links such as "Watch on YouTube". */
const KNOWN_EMBED_SANDBOX = ['allow-same-origin', 'allow-popups-to-escape-sandbox'];

/**
 * Embeds that don't work without their own origin, because their players need cookies or storage.
 * Every other frame gets an opaque origin. Looking at the `src` of an arbitrary cross-origin frame
 * isn't enough to trust it: it can redirect to a file on the back office's own origin (such as an
 * SVG in the media library) and script the back office from there.
 */
const KNOWN_EMBEDS = [
    'https://www.youtube.com/embed/',
    'https://www.youtube-nocookie.com/embed/',
    'https://player.vimeo.com/video/',
    'https://www.google.com/maps/embed?',
    'https://www.google.com/maps/embed/',
];

/**
 * A DOMPurify instance of our own, so that its hooks never touch the shared instance
 * that the back office uses for `sanitizeHTML`.
 */
const purifier = DOMPurify(window);

purifier.addHook('uponSanitizeAttribute', (node, data) => {
    // Keep the server's inert link target, so preview links still look and behave like links.
    // The click handler cancels them.
    if (node.nodeName === 'A' && data.attrName === 'href' && data.attrValue === INERT_LINK_HREF) {
        data.forceKeepAttr = true;
    }
});

purifier.addHook('beforeSanitizeElements', (node) => {
    // DOMPurify drops a whole <style> element when its text looks like it holds a tag, which an inline
    // SVG data URI or a comment does. Write that character as a CSS escape, which means the same in a
    // string, URL or comment. As an operator, in `(width<600px)`, it only needs a space.
    if (node instanceof HTMLStyleElement && node.textContent) {
        const css = node.textContent.replace(/<(?=\d)/g, '< ').replace(/<(?=[/\w!])/g, '\\3C ');
        if (css !== node.textContent) node.textContent = css;
    }
});

purifier.addHook('afterSanitizeAttributes', (node) => {
    const element = node as Element;

    if (node.nodeName.toLowerCase() === 'use') {
        // An icon may come from this document or a sprite on this site, never from anywhere else.
        for (const name of ['href', 'xlink:href']) {
            if (element.hasAttribute(name) && !isSameOrigin(element.getAttribute(name)!)) element.removeAttribute(name);
        }
        return;
    }

    if (node.nodeName !== 'IFRAME') return;

    const allowed = isKnownEmbed(element.getAttribute('src')) ? [...IFRAME_SANDBOX, ...KNOWN_EMBED_SANDBOX] : IFRAME_SANDBOX;
    // A sandbox set in the block view can only make this stricter.
    const authored = element.getAttribute('sandbox')?.toLowerCase().split(/\s+/);
    element.setAttribute('sandbox', allowed.filter((token) => !authored || authored.includes(token)).join(' '));
});

function isSameOrigin(url: string): boolean {
    try {
        return new URL(url, window.location.href).origin === window.location.origin;
    } catch {
        return false;
    }
}

function isKnownEmbed(src: string | null): boolean {
    if (!src) return false;
    try {
        const { href } = new URL(src, window.location.href);
        return KNOWN_EMBEDS.some((embed) => href.startsWith(embed));
    } catch {
        return false;
    }
}

/**
 * Sanitises rendered preview markup in the browser, right before it is put into the back office.
 *
 * The server already cleans the markup, but it parses HTML with a different parser to the
 * browser's. Markup that one parser reads as text and the other reads as elements (for
 * example inside `<xmp>`, `<noembed>` or an SVG `<style>`) could slip an event handler
 * past the server. Sanitising here, with the browser's own parser, closes that gap.
 * @param {string} markup The markup returned by the preview endpoint.
 * @returns {string} Markup that is safe to render with `unsafeHTML`.
 */
export function sanitizePreviewMarkup(markup: string): string {
    if (!markup) return markup;

    return purifier.sanitize(markup, {
        // Keep leading <style> elements, which DOMPurify would otherwise drop with the <head>.
        FORCE_BODY: true,
        ADD_TAGS: ['iframe', 'link', 'use'],
        ADD_ATTR: ['allow', 'allowfullscreen', 'area-key', 'part', 'slot', 'frameborder', 'loading', 'referrerpolicy', 'sandbox', 'scrolling', 'target'],
        // Let web components in block views through, but never the back office's own elements.
        CUSTOM_ELEMENT_HANDLING: {
            tagNameCheck: (tagName: string) => {
                const name = tagName.toLowerCase();
                return !name.startsWith(BACKOFFICE_ELEMENT_PREFIX) || ALLOWED_BACKOFFICE_ELEMENTS.includes(name);
            },
            attributeNameCheck: (attributeName: string) => !/^on/i.test(attributeName),
            allowCustomizedBuiltInElements: false,
        },
    }) as string;
}
