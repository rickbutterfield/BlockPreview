/**
 * Name of the DOM event fired after a block preview's HTML has been rendered
 * (and after every re-render). JavaScript components inside previews, such as
 * carousels or sliders, can listen for it to initialise against the new markup.
 */
export const BLOCK_PREVIEW_RENDERED_EVENT = 'blockpreview:rendered';

/**
 * Name of the DOM event fired just before a preview that is already on the page is
 * updated in place (its markup is patched, or its stylesheets are applied) or replaced
 * by an error message. Scripts can tear down components here, while the DOM is still the
 * one they were built on. Followed by {@link BLOCK_PREVIEW_RENDERED_EVENT} once there is
 * a preview on the page again. The pair also fires after a block is moved, such as by
 * drag-sorting. Not fired when the block itself is removed.
 */
export const BLOCK_PREVIEW_BEFORE_RENDER_EVENT = 'blockpreview:beforerender';

/** What both preview events carry. */
export interface BlockPreviewEventDetail {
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

/** Either preview event; tell them apart by `type`. */
export type BlockPreviewEvent = CustomEvent<BlockPreviewEventDetail>;

function dispatchPreviewEvent(type: string, host: EventTarget, detail: BlockPreviewEventDetail): BlockPreviewEvent {
    const event = new CustomEvent<BlockPreviewEventDetail>(type, {
        bubbles: true,
        composed: true,
        detail,
    });
    host.dispatchEvent(event);
    return event;
}

/**
 * Dispatches {@link BLOCK_PREVIEW_RENDERED_EVENT} from `host`. The event bubbles and
 * is composed, so it crosses shadow boundaries and reaches `document` listeners.
 */
export function dispatchBlockPreviewRendered(host: EventTarget, detail: BlockPreviewEventDetail): BlockPreviewEvent {
    return dispatchPreviewEvent(BLOCK_PREVIEW_RENDERED_EVENT, host, detail);
}

/** Dispatches {@link BLOCK_PREVIEW_BEFORE_RENDER_EVENT} from `host`, bubbling and composed. */
export function dispatchBlockPreviewBeforeRender(host: EventTarget, detail: BlockPreviewEventDetail): BlockPreviewEvent {
    return dispatchPreviewEvent(BLOCK_PREVIEW_BEFORE_RENDER_EVENT, host, detail);
}

declare global {
    interface DocumentEventMap {
        [BLOCK_PREVIEW_RENDERED_EVENT]: BlockPreviewEvent;
        [BLOCK_PREVIEW_BEFORE_RENDER_EVENT]: BlockPreviewEvent;
    }
}
