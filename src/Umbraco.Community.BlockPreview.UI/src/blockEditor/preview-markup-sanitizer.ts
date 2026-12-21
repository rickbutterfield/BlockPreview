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
const IFRAME_SANDBOX = 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-presentation';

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

purifier.addHook('afterSanitizeAttributes', (node) => {
    if (node.nodeName !== 'IFRAME') return;

    const element = node as Element;
    let sandbox = IFRAME_SANDBOX;

    // A cross-origin embed keeps its own origin, so it can use its own cookies and storage.
    // A same-origin frame gets an opaque origin instead, so it can't reach into the back office.
    if (isCrossOrigin(element.getAttribute('src'))) {
        sandbox += ' allow-same-origin';
    }

    element.setAttribute('sandbox', sandbox);
});

function isCrossOrigin(src: string | null): boolean {
    if (!src) return false;
    try {
        return new URL(src, window.location.href).origin !== window.location.origin;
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
        ADD_TAGS: ['iframe', 'link'],
        ADD_ATTR: ['allow', 'allowfullscreen', 'area-key', 'part', 'slot', 'frameborder', 'loading', 'referrerpolicy', 'scrolling', 'target'],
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
