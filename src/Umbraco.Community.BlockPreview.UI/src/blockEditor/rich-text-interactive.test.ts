import { expect, fixture } from '@open-wc/testing';
import { EDITOR_DRAG_EVENTS, EDITOR_EVENTS } from './rich-text-editor-events';
import './rich-text-preview.custom-view.element';

/**
 * The rich text editor listens for mouse, key and input events on an ancestor of every block. If one
 * from an interactive field reaches it, the editor selects the block and the next key deletes it.
 */
describe('interactive components in a rich text preview', () => {
    async function createPreview() {
        // Stands in for the editor: it hears everything, and cancels what it handles.
        const host = await fixture<HTMLElement>('<div><rich-text-preview></rich-text-preview></div>');
        const el = host.querySelector('rich-text-preview') as any;
        el._htmlMarkup = '<h1>Title</h1><div data-block-preview-interactive><input><button type="button">Next</button></div>';
        await el.updateComplete;
        const reached: string[] = [];
        for (const type of [...EDITOR_EVENTS, ...EDITOR_DRAG_EVENTS]) {
            host.addEventListener(type, (event) => {
                reached.push(type);
                event.preventDefault();
            });
        }
        return { root: el.shadowRoot as ShadowRoot, reached };
    }

    /** Returns false when something cancelled the event. */
    const fire = (target: Element, type: string, init: KeyboardEventInit = {}) =>
        target.dispatchEvent(new (type.startsWith('key') ? KeyboardEvent : Event)(type, { bubbles: true, composed: true, cancelable: true, ...init }));

    it('keeps mouse, key and input events away from the editor, without cancelling them', async () => {
        const { root, reached } = await createPreview();
        for (const selector of ['input', 'button']) {
            for (const type of EDITOR_EVENTS) {
                expect(fire(root.querySelector(selector)!, type), `${selector} ${type}`).to.equal(true);
            }
        }
        expect(reached).to.deep.equal([]);
    });

    it('does not let the editor cancel Escape, which would keep a dialog open', async () => {
        const { root, reached } = await createPreview();
        expect(fire(root.querySelector('input')!, 'keydown', { key: 'Escape' })).to.equal(true);
        expect(reached).to.deep.equal([]);
    });

    it('still runs back office shortcuts, once and without the editor', async () => {
        const { root, reached } = await createPreview();
        const heard: string[] = [];
        const shortcuts = (event: KeyboardEvent) => {
            heard.push(`${event.key}:${event.code}:${event.metaKey}:${event.shiftKey}`);
            if (event.key === 's') event.preventDefault();
        };
        window.addEventListener('keydown', shortcuts);
        try {
            const input = root.querySelector('input')!;
            // Cancelled, so the browser doesn't open its own "Save page" as well.
            expect(fire(input, 'keydown', { key: 's', code: 'KeyS', metaKey: true })).to.equal(false);
            expect(fire(input, 'keydown', { key: 'a', code: 'KeyA', metaKey: true, shiftKey: true })).to.equal(true);
            fire(input, 'keydown', { key: 'x', code: 'KeyX' });
        } finally {
            window.removeEventListener('keydown', shortcuts);
        }
        expect(heard).to.deep.equal(['s:KeyS:true:false', 'a:KeyA:true:true']);
        expect(reached).to.deep.equal([]);
    });

    it('keeps drags of text in a field away from the editor, but lets other drags move the block', async () => {
        const { root, reached } = await createPreview();
        for (const type of EDITOR_DRAG_EVENTS) {
            expect(fire(root.querySelector('input')!, type), type).to.equal(true);
        }
        expect(reached).to.deep.equal([]);

        fire(root.querySelector('button')!, 'dragstart');
        expect(reached).to.deep.equal(['dragstart']);
    });

    it('leaves dropped files to the editor, so the browser does not open them instead', async () => {
        const { root, reached } = await createPreview();
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(['x'], 'photo.png', { type: 'image/png' }));
        for (const type of ['dragover', 'drop']) {
            const event = new DragEvent(type, { bubbles: true, composed: true, cancelable: true, dataTransfer });
            expect(root.querySelector('input')!.dispatchEvent(event), type).to.equal(false);
        }
        expect(reached).to.deep.equal(['dragover', 'drop']);
    });

    it('leaves events from the rest of the preview to the editor', async () => {
        const { root, reached } = await createPreview();
        fire(root.querySelector('h1')!, 'mousedown');
        fire(root.querySelector('h1')!, 'keydown');
        expect(reached).to.deep.equal(['mousedown', 'keydown']);
    });

    it('does not take the editor\'s "select the whole block", which would move focus to the editor on a press', async () => {
        const { root } = await createPreview();
        const host = (root.getRootNode() as ShadowRoot).host as HTMLElement;
        host.style.userSelect = 'all';
        expect(getComputedStyle(root.querySelector('h1')!).userSelect).to.equal('all');
        expect(getComputedStyle(root.querySelector('button')!).userSelect).to.equal('text');

        // A view's own rule still wins, such as a carousel that turns selecting off while dragging.
        const own = document.createElement('style');
        own.textContent = 'div { user-select: none }';
        root.append(own);
        expect(getComputedStyle(root.querySelector('button')!).userSelect).to.equal('none');
    });
});
