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
    // Parse with a <template> ourselves rather than handing Idiomorph the string. Given
    // a string, Idiomorph parses anything mentioning </html>, </head> or </body> as a
    // whole document and would morph real <html>/<head>/<body> elements into the
    // preview. A template parses the markup as a fragment, the way unsafeHTML did, and
    // its scripts stay inert.
    const template = document.createElement('template');
    template.innerHTML = markup;
    const fragment = template.content;

    // Idiomorph moves id'd elements it needs to reorder or drop through a holding
    // element it appends to document.documentElement, i.e. outside this shadow root.
    // Nested Umbraco elements would disconnect there with no context providers above
    // them. Only morph when the ids line up exactly (so nothing needs moving);
    // otherwise replace the markup, which is what every refresh did before.
    if (!sameIdSequence(target, fragment)) {
        target.replaceChildren(fragment);
        return;
    }

    Idiomorph.morph(target, fragment, {
        morphStyle: 'innerHTML',
        // Both options read document.activeElement, which is the outer shadow host while
        // focus is inside a preview, so they rarely apply here. Focus and typed values
        // survive a refresh because unchanged nodes are kept, not because of these.
        ignoreActiveValue: true,
        restoreFocus: true,
        // Previews have no head of their own to merge.
        head: { style: 'none' },
    });
}

function sameIdSequence(a: ParentNode, b: ParentNode): boolean {
    const idsA = Array.from(a.querySelectorAll('[id]'), (el) => el.id);
    const idsB = Array.from(b.querySelectorAll('[id]'), (el) => el.id);
    return idsA.length === idsB.length && idsA.every((id, i) => id === idsB[i]);
}
