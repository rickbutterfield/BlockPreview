import { expect } from '@open-wc/testing';
import { ACTION_BAR_GAP, findNestedEntry, getParentActionOffset, NestedActionOverlapController } from './nested-action-overlap';

/**
 * Regression tests for issue #332 — "Layout action buttons cover grid item action buttons".
 *
 * A Block Grid block's action bar and the action bar of a block nested in one of its
 * areas are both pinned to the top-right corner of their entry. When the nested block
 * sits flush with that corner the parent's bar covers the child's. While a nested
 * block is hovered, the parent's bar is slid left just far enough to clear it.
 */
describe('getParentActionOffset (issue #332)', () => {
    const bar = (left: number, top: number, width = 100, height = 32) => new DOMRect(left, top, width, height);

    it('shifts the parent bar to sit left of an overlapping child bar', () => {
        const parent = bar(500, 8);
        const child = bar(500, 9);

        expect(getParentActionOffset(parent, child, 0)).to.equal(100 + ACTION_BAR_GAP);
    });

    it('does not shift when the child bar is below the parent bar', () => {
        const parent = bar(500, 8);
        const child = bar(500, 69);

        expect(getParentActionOffset(parent, child, 0)).to.equal(0);
    });

    it('does not shift when the child bar is to the left of the parent bar', () => {
        const parent = bar(500, 8);
        const child = bar(300, 8);

        expect(getParentActionOffset(parent, child, 0)).to.equal(0);
    });

    it('measures from the unshifted position so the offset is stable once applied', () => {
        const child = bar(500, 9);
        const offset = getParentActionOffset(bar(500, 8), child, 0);

        const shiftedParent = bar(500 - offset, 8);
        expect(getParentActionOffset(shiftedParent, child, offset)).to.equal(offset);
    });
});

describe('findNestedEntry (issue #332)', () => {
    it('returns the entry nested directly inside the parent', () => {
        const parent = document.createElement('umb-block-grid-entry');
        const child = document.createElement('umb-block-grid-entry');
        const grandchild = document.createElement('umb-block-grid-entry');
        const target = document.createElement('div');

        const path = [target, grandchild, document.createElement('div'), child, document.createElement('div'), parent, document.body];

        expect(findNestedEntry(path, parent)).to.equal(child);
    });

    it('returns undefined when the pointer is over the parent itself', () => {
        const parent = document.createElement('umb-block-grid-entry');
        const target = document.createElement('div');

        expect(findNestedEntry([target, parent, document.body], parent)).to.equal(undefined);
    });

    it('returns undefined when the parent is not in the path', () => {
        const parent = document.createElement('umb-block-grid-entry');
        const other = document.createElement('umb-block-grid-entry');

        expect(findNestedEntry([document.createElement('div'), other], parent)).to.equal(undefined);
    });
});

describe('NestedActionOverlapController (issue #332)', () => {
    const PARENT_WIDTH = 118;
    const CHILD_WIDTH = 93;

    let parent: HTMLElement;
    let child: HTMLElement;
    let sibling: HTMLElement;
    let surface: HTMLElement;
    let controller: NestedActionOverlapController;

    /** An entry whose action bar is pinned to its top-right corner, as Umbraco renders it. */
    function createEntry(style: string, barWidth: number) {
        const entry = document.createElement('umb-block-grid-entry');
        entry.style.cssText = `display: block; ${style}`;
        entry.attachShadow({ mode: 'open' }).innerHTML =
            `<div id="actions" style="position: absolute; top: 6px; right: 6px; width: ${barWidth}px; height: 32px"></div>`;
        return entry;
    }

    const barOf = (entry: HTMLElement) => entry.shadowRoot!.querySelector('#actions')!;
    const barRect = (entry: HTMLElement) => barOf(entry).getBoundingClientRect();

    function movePointer(target: Element, x = 0, y = 0) {
        target.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, composed: true, clientX: x, clientY: y }));
    }

    beforeEach(() => {
        parent = createEntry('position: fixed; inset: 0 auto auto 0; width: 600px; height: 300px', PARENT_WIDTH);

        // The preview renders inside the parent entry's shadow tree, with the nested entries inside its own.
        const preview = document.createElement('div');
        surface = document.createElement('div');
        child = createEntry('position: absolute; top: 0; right: 0; width: 150px; height: 100px', CHILD_WIDTH);
        sibling = createEntry('position: absolute; top: 0; left: 0; width: 150px; height: 100px', CHILD_WIDTH);
        preview.attachShadow({ mode: 'open' }).append(surface, child, sibling);
        parent.shadowRoot!.prepend(preview);
        document.body.append(parent);

        controller = new NestedActionOverlapController();
        controller.attach(preview);
    });

    afterEach(() => {
        controller.detach();
        parent.remove();
    });

    it('moves the parent bar clear of the nested bar, and back when the pointer leaves the nested block', () => {
        const start = barRect(parent).left;

        movePointer(child, 500, 80);
        expect(barRect(parent).right).to.equal(barRect(child).left - ACTION_BAR_GAP);

        movePointer(surface, 300, 200);
        expect(barRect(parent).left).to.equal(start);
    });

    it('moves the bar back when the pointer goes to a sibling whose bar is not covered', () => {
        const start = barRect(parent).left;
        movePointer(child, 500, 80);

        movePointer(sibling, 50, 80);

        expect(barRect(parent).left).to.equal(start);
    });

    it('holds the position across the gap between the bars, where the pointer is over the layout', () => {
        movePointer(child, 500, 80);
        const shifted = barRect(parent);

        movePointer(surface, shifted.right + ACTION_BAR_GAP / 2, shifted.top + 10);
        expect(barRect(parent).left).to.equal(shifted.left);

        movePointer(barOf(parent), shifted.left + 10, shifted.top + 10);
        expect(barRect(parent).left).to.equal(shifted.left);
    });

    it('does not move the nested bar', () => {
        const start = barRect(child).left;

        movePointer(child, 500, 80);

        expect(barRect(child).left).to.equal(start);
    });

    it('resets and stops listening when detached', () => {
        const start = barRect(parent).left;
        movePointer(child, 500, 80);

        controller.detach();
        expect(barRect(parent).left).to.equal(start);

        movePointer(child, 500, 80);
        expect(barRect(parent).left).to.equal(start);
    });
});
