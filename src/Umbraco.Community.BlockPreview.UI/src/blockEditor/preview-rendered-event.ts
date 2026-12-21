/**
 * Name of the DOM event fired after a block preview's HTML has been rendered
 * (and after every re-render). JavaScript components inside previews, such as
 * carousels or sliders, can listen for it to initialise against the new markup.
 */
export const BLOCK_PREVIEW_RENDERED_EVENT = 'blockpreview:rendered';

export interface BlockPreviewRenderedEventDetail {
    /**
     * The element that wraps the rendered preview HTML. It lives in the preview's
     * shadow root, so query inside it rather than with `document.querySelector`.
     */
    root: HTMLElement;
    /** The block's content key. */
    contentKey?: string;
    /** Alias of the block's content element type. */
    contentElementTypeAlias: string;
    /** Alias of the block editor property the block belongs to. */
    blockEditorAlias: string;
    /** Key of the document being edited. */
    documentKey: string;
}

export type BlockPreviewRenderedEvent = CustomEvent<BlockPreviewRenderedEventDetail>;

/**
 * Dispatches {@link BLOCK_PREVIEW_RENDERED_EVENT} from `host`. The event bubbles and
 * is composed, so it crosses shadow boundaries and reaches `document` listeners.
 */
export function dispatchBlockPreviewRendered(host: EventTarget, detail: BlockPreviewRenderedEventDetail): BlockPreviewRenderedEvent {
    const event = new CustomEvent<BlockPreviewRenderedEventDetail>(BLOCK_PREVIEW_RENDERED_EVENT, {
        bubbles: true,
        composed: true,
        detail,
    });
    host.dispatchEvent(event);
    return event;
}

declare global {
    interface DocumentEventMap {
        [BLOCK_PREVIEW_RENDERED_EVENT]: BlockPreviewRenderedEvent;
    }
}
