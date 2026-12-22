/** What the rich text editor acts on, from any element inside it, to select and edit its content. */
export const EDITOR_EVENTS = [
    'mousedown', 'keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'cut', 'copy', 'paste',
    'compositionstart', 'compositionupdate', 'compositionend',
];

/** Drags the editor would take as moving the block, or dropping into the document. */
export const EDITOR_DRAG_EVENTS = ['dragstart', 'dragenter', 'dragover', 'drop'];
