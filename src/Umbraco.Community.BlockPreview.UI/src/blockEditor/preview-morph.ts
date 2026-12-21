import { Idiomorph } from 'idiomorph';

/**
 * Patches fresh preview markup into `target`'s children, keeping every node that
 * still matches instead of replacing the whole subtree.
 *
 * Swapping the markup wholesale (what `unsafeHTML` does whenever its value changes)
 * throws away the DOM on every refresh: scroll position inside the preview, focus,
 * anything a script attached to the old nodes, and every nested
 * `<umb-block-grid-entries>` area along with the child previews it had already
 * rendered. Morphing keeps the nodes that are still there and only touches what
 * actually changed.
 *
 * Nested Umbraco elements are safe to morph: their own content lives in their shadow
 * roots, which Idiomorph never descends into, so only their attributes are compared.
 */
export function morphPreviewMarkup(target: Element, markup: string): void {
    Idiomorph.morph(target, markup, {
        morphStyle: 'innerHTML',
        // Don't overwrite the value of a field the editor is typing into.
        ignoreActiveValue: true,
        restoreFocus: true,
    });
}
