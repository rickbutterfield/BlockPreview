import { expect } from '@open-wc/testing';
import {
    BLOCK_PREVIEW_BEFORE_RENDER_EVENT,
    BLOCK_PREVIEW_RENDERED_EVENT,
    BlockPreviewRenderedEvent,
    dispatchBlockPreviewBeforeRender,
    dispatchBlockPreviewRendered,
} from './preview-rendered-event';

/**
 * The rendered event lets scripts (carousels, sliders, …) re-initialise after each
 * preview render. Previews live in shadow DOM, so the event must cross shadow
 * boundaries to reach listeners on `document`.
 */
describe('dispatchBlockPreviewRendered', () => {
    const detailFor = (root: HTMLElement) => ({
        root,
        contentKey: 'content-key',
        contentElementTypeAlias: 'carouselBlock',
        blockEditorAlias: 'mainContent',
        documentKey: 'doc-key',
    });

    it('reaches a document listener from inside a shadow root', () => {
        const host = document.createElement('div');
        document.body.appendChild(host);
        const shadow = host.attachShadow({ mode: 'open' });
        const inner = document.createElement('span');
        shadow.appendChild(inner);
        const root = document.createElement('a');
        shadow.appendChild(root);

        let received: BlockPreviewRenderedEvent | undefined;
        const listener = (e: BlockPreviewRenderedEvent) => (received = e);
        document.addEventListener(BLOCK_PREVIEW_RENDERED_EVENT, listener);
        try {
            dispatchBlockPreviewRendered(inner, detailFor(root));
        } finally {
            document.removeEventListener(BLOCK_PREVIEW_RENDERED_EVENT, listener);
            host.remove();
        }

        expect(received).to.exist;
        expect(received!.detail.root).to.equal(root);
        expect(received!.detail.contentElementTypeAlias).to.equal('carouselBlock');
        expect(received!.detail.blockEditorAlias).to.equal('mainContent');
        expect(received!.detail.documentKey).to.equal('doc-key');
    });

    it('is not cancelable', () => {
        const event = dispatchBlockPreviewRendered(document.createElement('div'), detailFor(document.createElement('a')));
        expect(event.cancelable).to.equal(false);
        expect(event.bubbles).to.equal(true);
        expect(event.composed).to.equal(true);
    });

    it('dispatches beforerender under its own name with the same detail shape', () => {
        const root = document.createElement('a');
        const names: string[] = [];
        const record = (e: Event) => names.push(e.type);
        document.addEventListener(BLOCK_PREVIEW_BEFORE_RENDER_EVENT, record);
        document.addEventListener(BLOCK_PREVIEW_RENDERED_EVENT, record);
        const host = document.createElement('div');
        document.body.appendChild(host);
        try {
            const event = dispatchBlockPreviewBeforeRender(host, detailFor(root));
            dispatchBlockPreviewRendered(host, detailFor(root));
            expect(event.detail.root).to.equal(root);
            expect(event.composed).to.equal(true);
        } finally {
            document.removeEventListener(BLOCK_PREVIEW_BEFORE_RENDER_EVENT, record);
            document.removeEventListener(BLOCK_PREVIEW_RENDERED_EVENT, record);
            host.remove();
        }
        expect(names).to.deep.equal(['blockpreview:beforerender', 'blockpreview:rendered']);
    });
});
