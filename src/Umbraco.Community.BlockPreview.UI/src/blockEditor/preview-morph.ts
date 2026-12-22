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

    // Idiomorph moves id'd elements it needs to reorder, reparent or drop through a
    // holding element it appends to document.documentElement, i.e. outside this shadow
    // root. Nested Umbraco elements would disconnect there with no context providers
    // above them. Only morph when every id'd element sits at the same place (same id,
    // same order, same ancestor tags); otherwise replace the markup, which is what
    // every refresh did before.
    if (idLayout(target) !== idLayout(fragment)) {
        target.replaceChildren(fragment);
        return;
    }

    Idiomorph.morph(target, fragment, {
        morphStyle: 'innerHTML',
        // ignoreActiveValue/restoreFocus are left off: Idiomorph checks
        // document.activeElement, which is never inside this shadow root, so they'd do
        // nothing here. Focus still survives because focused nodes are kept, not rebuilt.
        // Previews have no head of their own to merge.
        head: { style: 'none' },
        callbacks: {
            // A frame loads with the sandbox it has when its src changes, and Idiomorph sets
            // attributes in markup order. Set the sandbox first, so a page that replaces a
            // trusted embed never loads with the embed's looser sandbox.
            beforeNodeMorphed: (oldNode: Node, newNode: Node) => {
                if (oldNode instanceof HTMLIFrameElement && newNode instanceof Element) {
                    const sandbox = newNode.getAttribute('sandbox');
                    if (sandbox !== null && sandbox !== oldNode.getAttribute('sandbox')) {
                        oldNode.setAttribute('sandbox', sandbox);
                    }
                }
                return true;
            },
        },
    });
}

/** Each id'd element's id and ancestor tag path below `root`, in document order. */
function idLayout(root: ParentNode): string {
    return Array.from(root.querySelectorAll('[id]'), (el) => {
        const path: string[] = [];
        for (let node = el.parentElement; node && node !== root; node = node.parentElement) {
            path.push(node.tagName);
        }
        return `${path.reverse().join('>')}#${el.id}`;
    }).join('\n');
}
