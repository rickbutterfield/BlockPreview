import BlockPreviewContext from '../context/block-preview.context';
import { BLOCK_PREVIEW_CONTEXT } from '../context/block-preview.context-token';
import { BlockContext } from './types';
import { sanitizePreviewMarkup } from './preview-markup-sanitizer';
import { BlockPreviewEventDetail, dispatchBlockPreviewBeforeRender, dispatchBlockPreviewRendered } from './preview-rendered-event';
import { css, html, ifDefined, nothing, property, PropertyValueMap, query, state } from '@umbraco-cms/backoffice/external/lit';
import { UMB_BLOCK_MANAGER_CONTEXT, UMB_BLOCK_WORKSPACE_CONTEXT, UmbBlockDataType, type UmbBlockExposeModel } from '@umbraco-cms/backoffice/block';
import type { UmbBlockEditorCustomViewConfiguration, UmbBlockEditorCustomViewElement } from '@umbraco-cms/backoffice/block-custom-view';
import { UmbContextConsumer } from '@umbraco-cms/backoffice/context-api';
import { UMB_PARENT_ENTITY_CONTEXT } from '@umbraco-cms/backoffice/entity';
import type { Observable } from '@umbraco-cms/backoffice/external/rxjs';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import { UMB_PROPERTY_DATASET_CONTEXT } from '@umbraco-cms/backoffice/property';
import { UmbApiError } from '@umbraco-cms/backoffice/resources';
import { resolvePreviewCulture } from './preview-culture';
import { resolveLayoutKey, type LayoutItemLike } from './layout-key';
import type { UmbContentWorkspaceContext } from '@umbraco-cms/backoffice/content';
import { observeMultiple } from '@umbraco-cms/backoffice/observable-api';
import { buildDocumentValuesPayload, DocumentValuesSource } from './document-values';
import { morphPreviewMarkup } from './preview-morph';
import { Debouncer, PREVIEW_REFRESH_DEBOUNCE_MS } from './render-scheduler';

/** Umbraco elements that make up a block's action bar / resize affordances. A click
 *  whose composed path passes through one of these did not target the block body. */
const BLOCK_ACTION_ELEMENTS = ['UUI-ACTION-BAR', 'UMB-BLOCK-ACTION', 'UMB-BLOCK-SCALE-HANDLER'];

/**
 * Controls that open or toggle on click, so the click must not be cancelled. The browser runs their
 * behaviour instead of the anchor's. That isn't so for other fields (text inputs, selects): they work
 * with the click cancelled, and without that the browser would follow the anchor.
 */
const TOGGLE_CONTROLS = 'summary, label, input[type="checkbox"], input[type="radio"]';

/** Whether the browser answers a click with the clicked control's own toggle rather than the anchor around it. */
function clickToggles(path: Element[]): boolean {
    // Only the innermost control counts: a text field wrapped in a label doesn't toggle.
    const control = path.find(x => x.matches('a, button, input, select, textarea, summary, label'));
    if (!control?.matches(TOGGLE_CONTROLS)) return false;
    return !(control instanceof HTMLLabelElement) || !!control.control;
}

/**
 * Decides whether a click should cancel the preview anchor's navigation.
 *
 * Each preview is wrapped in an `<a class="block-preview-edit">`; when a Block Grid
 * block has areas, its child block entries — including their action bars — render
 * *inside* that anchor. A click on a child action (delete/copy/…) must not follow
 * the ancestor anchor's href (issue #312). Returns true when the click originated in
 * a block action bar or resize handle, except for the edit button, which carries its
 * own `block/edit` href and should be allowed through to open the block workspace.
 */
export function isBlockActionNavigation(path: EventTarget[]): boolean {
    const inActionBar = path.some((x) => x instanceof Element && BLOCK_ACTION_ELEMENTS.includes(x.tagName));
    if (!inActionBar) {
        return false;
    }
    const isEditButton = path.some(
        (x) => x instanceof Element && x.tagName === 'UUI-BUTTON' && (x.getAttribute('href') ?? '').includes('block/edit'),
    );
    return !isEditButton;
}

/**
 * Abstract base class for block preview custom view elements.
 * Extracts shared behavior (lifecycle, rendering, click handling, validation,
 * context observation helpers, and CSS) so that block-type-specific subclasses
 * only implement the parts that differ.
 */
export abstract class BlockPreviewBaseElement<TContext extends BlockContext = BlockContext>
    extends UmbLitElement
    implements UmbBlockEditorCustomViewElement {

    protected _blockPreviewContext?: BlockPreviewContext;
    protected _workspaceContextResolved: boolean = false;

    /**
     * The content type that OWNS the block-editor property being previewed.
     * For a top-level block editor this is the document type; but when the block
     * editor is nested inside an element type, the property is declared on that
     * element type — from the block workspace the editor sits in — not on the root document.
     * Undefined until (and unless) that block workspace is resolved.
     */
    protected _ownerContentTypeUnique?: string;

    /** Whether the document is still being created, and so does not exist on the server yet. */
    protected _isNewDocument: boolean = false;

    /** The document's unsaved state, overlaid on the server so previews render what the editor sees. */
    protected _documentValues?: DocumentValuesSource;

    #documentValuesSnapshot?: string;

    @property({ attribute: false, hasChanged: (val: any, old: any) => JSON.stringify(val) !== JSON.stringify(old) })
    content?: UmbBlockDataType;

    @property({ attribute: false, hasChanged: (val: any, old: any) => JSON.stringify(val) !== JSON.stringify(old) })
    settings?: UmbBlockDataType;

    @property({ attribute: false })
    contentKey?: string;

    @property({ attribute: false })
    config?: UmbBlockEditorCustomViewConfiguration;

    @property({ attribute: false })
    unpublished?: boolean;

    @property({ attribute: false })
    icon?: string;

    @property({ attribute: false })
    label?: string;

    @state()
    protected _htmlMarkup: string = '';

    @state()
    protected _isLoading: boolean = false;

    @state()
    protected _error: string | null = null;

    protected _stylesheetsAdopted: boolean = false;

    protected _requestId: number = 0;

    protected _isConnected: boolean = false;

    private _exposes: ReadonlyArray<UmbBlockExposeModel> = [];

    /** Tracks pointerdown position on the <a> tag to distinguish clicks from drags. */
    private _pointerStartPos: { x: number; y: number } | null = null;

    /** Coalesces bursts of changes to the block or the document (typing) into one preview request. */
    #refreshDebouncer = new Debouncer();

    /**
     * A debounced refresh was cancelled by a disconnect (e.g. a sort/drag); run it on
     * reconnect. Stays set on an element removed for good, which is harmless.
     */
    #refreshPending = false;

    /** Finds the block workspace the block editor sits in, starting from the editor's own element. */
    #ownerWorkspaceConsumer?: UmbContextConsumer<typeof UMB_BLOCK_WORKSPACE_CONTEXT.TYPE>;

    /** The preview anchor. Lit renders it empty; its children are morphed in by hand. */
    @query('a.block-preview-edit')
    private _previewAnchor?: HTMLAnchorElement | null;

    /** The anchor and markup last morphed, so a new anchor (or new markup) is patched once. */
    #morphedAnchor?: Element;
    #morphedMarkup?: string;

    /** A move is waiting to be announced to scripts (see #announceMovedPreview). */
    #movePending = false;

    /** Subclass provides a concrete block context object with block-type-specific fields. */
    protected abstract _blockContext: TContext;

    /** Set up all context observers (sort mode, property dataset, workspace). */
    protected abstract setupContextObservers(): Promise<void> | void;

    /** Observe the block entry context for content/settings keys and element type info. */
    protected abstract observeBlockValue(): void;

    /** Call the appropriate BlockPreviewService API method and return the result. */
    protected abstract callPreviewApi(): Promise<{ data?: string | null; error?: unknown; documentValuesMissing?: boolean }>;

    /** Fetch stylesheet paths from the appropriate BlockPreviewService endpoint. */
    protected abstract fetchStylesheets(): Promise<string[] | undefined>;

    constructor() {
        super();
        this.consumeContext(BLOCK_PREVIEW_CONTEXT, async (context) => {
            this._blockPreviewContext = context;
            // Shared across all block types: resolve the owning content type from the
            // block workspace around the editor when nested, so no individual view can silently
            // miss it. Harmless for top-level previews (no block workspace to observe).
            this.observeOwnerContentType();
            this.observeParentEntity();
            await this.setupContextObservers();
        });
    }

    override connectedCallback() {
        super.connectedCallback();
        this._isConnected = true;
        // Capture phase: Umbraco 17.5+ wraps block actions in <umb-block-action>, which
        // stops the click before it can bubble to this preview's <a>. Running in capture
        // lets us cancel the unwanted ancestor navigation before propagation is stopped.
        this.addEventListener('click', this._handleAnchorNavGuard, { capture: true });
        if (this.#refreshPending) {
            this.#refreshPending = false;
            // Reconnecting can itself schedule a refresh, which this render already covers.
            this.#refreshDebouncer.cancel();
            this.renderBlockPreview();
        }
        this.#announceMovedPreview();
    }

    override disconnectedCallback() {
        super.disconnectedCallback();
        this._isConnected = false;
        this.#refreshDebouncer.cancel();
        this.removeEventListener('click', this._handleAnchorNavGuard, { capture: true });
    }

    /**
     * Cancels the preview anchor's default navigation when a click targets a nested
     * block's action bar rather than the block body (issue #312). Does not stop
     * propagation, so the action button's own handler still runs.
     */
    private _handleAnchorNavGuard = (event: Event) => {
        if (isBlockActionNavigation(event.composedPath())) {
            event.preventDefault();
        }
    };

    protected override willUpdate(changedProperties: PropertyValueMap<any> | Map<PropertyKey, unknown>) {
        super.willUpdate(changedProperties);
        // An error or empty markup takes the preview off the page. Let scripts tear down while it is still there.
        if ((this._error || !this._htmlMarkup) && this.#morphedAnchor?.isConnected) {
            dispatchBlockPreviewBeforeRender(this, this.#previewEventDetail(this.#morphedAnchor));
            this.#morphedAnchor = undefined;
            this.#morphedMarkup = undefined;
        }
    }

    protected override updated(_changedProperties: PropertyValueMap<any> | Map<PropertyKey, unknown>) {
        super.updated(_changedProperties);
        this.#morphPreview();
        if (_changedProperties.has('content') || _changedProperties.has('settings')) {
            if (this._htmlMarkup) {
                // Already showing a preview: wait for the editor to pause before asking
                // for a new one, rather than sending a request per keystroke.
                this.scheduleRefresh();
            } else {
                this.renderBlockPreview();
            }
        }
    }

    /** Renders again once the editor pauses, whether the block or the document around it changed. */
    protected scheduleRefresh() {
        this.#refreshPending = true;
        this.#refreshDebouncer.schedule(PREVIEW_REFRESH_DEBOUNCE_MS, () => {
            this.#refreshPending = false;
            this.renderBlockPreview();
        });
    }

    /**
     * Patches `_htmlMarkup` into the preview anchor instead of replacing it, so scroll,
     * focus, script state and nested area previews survive a refresh. Runs after each
     * Lit update; does nothing unless the anchor or the markup has changed.
     */
    #morphPreview() {
        const anchor = this._previewAnchor;
        if (!anchor) {
            this.#morphedAnchor = undefined;
            this.#morphedMarkup = undefined;
            return;
        }
        if (anchor === this.#morphedAnchor && this._htmlMarkup === this.#morphedMarkup) {
            return;
        }
        // Scripts in the page (carousels, sliders, …) get a chance to tear down
        // components while the DOM is still the one they were built on, then to set
        // them up again on the patched markup.
        if (anchor === this.#morphedAnchor) {
            dispatchBlockPreviewBeforeRender(this, this.#previewEventDetail(anchor));
        }
        morphPreviewMarkup(anchor, this._htmlMarkup);
        this.#morphedAnchor = anchor;
        this.#morphedMarkup = this._htmlMarkup;
        dispatchBlockPreviewRendered(this, this.#previewEventDetail(anchor));
    }

    /**
     * A move, such as a drag-sort, takes the preview off the page and puts it back, and
     * scripts may have stopped their components in between. Fire the usual pair, so one
     * that did stop starts again and one that didn't is torn down first, not doubled up.
     * Waits a microtask so that several moves in a row are announced once.
     */
    #announceMovedPreview() {
        if (!this.#morphedAnchor || this.#movePending) return;
        this.#movePending = true;
        queueMicrotask(() => {
            this.#movePending = false;
            const anchor = this.#morphedAnchor;
            if (!anchor?.isConnected) return;
            dispatchBlockPreviewBeforeRender(this, this.#previewEventDetail(anchor));
            dispatchBlockPreviewRendered(this, this.#previewEventDetail(anchor));
        });
    }

    #previewEventDetail(anchor: Element): BlockPreviewEventDetail {
        return {
            root: anchor as HTMLElement,
            contentKey: this.contentKey,
            contentElementTypeAlias: this._blockContext.contentElementTypeAlias,
            blockEditorAlias: this._blockContext.blockEditorAlias,
            documentKey: this._blockContext.unique,
        };
    }

    // region Shared context observers

    protected observePropertyDataset() {
        this.consumeContext(UMB_PROPERTY_DATASET_CONTEXT, (instance) => {
            if (instance) {
                this._blockContext.culture = instance.getVariantId().culture ?? '';
            }
        });
    }

    // endregion

    // region Workspace helpers

    /**
     * Shared handler called once the workspace context provides a unique + documentTypeUnique.
     * Sets up block context, triggers block value observation, and loads stylesheets.
     */
    protected async handleWorkspaceData(unique: string | undefined, documentTypeUnique: string | undefined) {
        if (!this._isConnected || !documentTypeUnique) {
            return;
        }

        this._blockContext.unique = unique?.toString() ?? '';
        this._blockPreviewContext?.setUnique(this._blockContext.unique);

        // Prefer the owning element type (nested block editor) over the root document
        // type, so the server can resolve the block-editor property on the type that
        // actually declares it. Falls back to the document type for top-level editors.
        this._blockContext.documentTypeUnique = this._ownerContentTypeUnique ?? documentTypeUnique;
        this._blockPreviewContext?.setDocumentTypeUnique(this._blockContext.documentTypeUnique);
        this._workspaceContextResolved = true;

        this.observeBlockValue();
        await this.fetchAndLoadStylesheets();
    }

    /**
     * Observe the block workspace the block editor sits in, to resolve the content type that owns
     * the block-editor property. The document/node key still comes from the content workspace
     * (see #297); only the owning content type differs when nested.
     *
     * The lookup starts from the editor's own element, not from this preview. A block with inline
     * editing on hosts a block workspace around its areas, so for a block in one of those areas the
     * workspace nearest the preview is that block's, which doesn't own the editor (#151).
     */
    protected observeOwnerContentType() {
        this.consumeContext(UMB_BLOCK_MANAGER_CONTEXT, (manager) => {
            this.#ownerWorkspaceConsumer?.destroy();
            this.#ownerWorkspaceConsumer = undefined;
            if (!manager) return;

            this.#ownerWorkspaceConsumer = new UmbContextConsumer(
                manager.getHostElement(),
                UMB_BLOCK_WORKSPACE_CONTEXT,
                (context) => this.#observeOwnerWorkspace(context),
            );
            this.#ownerWorkspaceConsumer.hostConnected();
        });
    }

    #observeOwnerWorkspace(context: typeof UMB_BLOCK_WORKSPACE_CONTEXT.TYPE | undefined) {
        this.observe(
            context?.content.structure.contentTypeUniques,
            (contentTypeUniques) => {
                const owner = contentTypeUniques?.[0];
                if (!owner || owner === this._ownerContentTypeUnique) return;
                this._ownerContentTypeUnique = owner;

                if (this._blockContext.documentTypeUnique === owner) return;
                this._blockContext.documentTypeUnique = owner;
                this._blockPreviewContext?.setDocumentTypeUnique(owner);

                // If the workspace already resolved with the (wrong) document type and
                // rendered, re-render now that the owning type is known.
                if (this._workspaceContextResolved) {
                    this.renderBlockPreview();
                }
            },
            '_observeOwnerContentType',
        );
    }

    /**
     * Observe the parent of the document. A document that has not been saved yet cannot be
     * found on the server, which then renders the preview against this parent instead.
     */
    protected observeParentEntity() {
        this.consumeContext(UMB_PARENT_ENTITY_CONTEXT, (context) => {
            if (!context) return;
            this.observe(context.parent, (parent) => {
                const parentUnique = parent?.unique ?? '';
                if (parentUnique === this._blockContext.parentUnique) return;
                this._blockContext.parentUnique = parentUnique;

                // The parent resolves asynchronously, so blocks that already exist when a
                // document is created (e.g. from a blueprint) may have rendered without it.
                if (this._isNewDocument && this._workspaceContextResolved) {
                    this.renderBlockPreview();
                }
            });
        });
    }

    /** Tracks whether the document workspace is creating a new document. */
    protected observeIsNewDocument(isNew: Observable<boolean | undefined> | undefined) {
        this.observe(isNew, (value) => {
            this._isNewDocument = value === true;
        });
    }

    /**
     * Observe the document's unsaved values and name. They are overlaid on the server, so a block view that reads
     * the page (for example `Umbraco.AssignedContentItem`) sees what the editor sees rather than the saved values.
     * A change re-renders the preview once the editor pauses, so typing does not send a request per keystroke.
     */
    protected observeDocumentValues(context: UmbContentWorkspaceContext | undefined) {
        // Only a full content workspace exposes its values. Without them the preview renders the saved values.
        if (!context?.values || !context.variants || !context.structure?.contentTypeUniques) return;
        this.observe(
            observeMultiple([context.values, context.variants, context.structure.contentTypeUniques]),
            ([values, variants, contentTypeUniques]) => {
                this._documentValues = {
                    documentTypeKey: contentTypeUniques?.[0],
                    values: values as DocumentValuesSource['values'],
                    variants: variants as DocumentValuesSource['variants'],
                };

                const snapshot = JSON.stringify(buildDocumentValuesPayload(this._documentValues, this.previewCulture));
                const previous = this.#documentValuesSnapshot;
                this.#documentValuesSnapshot = snapshot;

                // The first values arrive with the workspace, which renders the preview anyway.
                if (previous === undefined || previous === snapshot || !this._workspaceContextResolved) return;

                this.scheduleRefresh();
            },
            '_observeDocumentValues',
        );
    }

    /**
     * Fallback workspace observation via UMB_BLOCK_WORKSPACE_CONTEXT.
     * Used when the primary workspace context is unavailable (e.g. nested block editing).
     */
    protected observeBlockWorkspaceFallback() {
        if (this._workspaceContextResolved || !this._blockPreviewContext || this._blockContext.unique !== '') {
            return;
        }

        this.consumeContext(UMB_BLOCK_WORKSPACE_CONTEXT, async (context) => {
            if (context) {
                this.observe(context.content.structure.contentTypeUniques, async (contentTypeUniques) => {
                    const documentTypeUnique = contentTypeUniques[0];
                    if (!this._isConnected || !documentTypeUnique) {
                        return;
                    }

                    // Try to get unique from context, then fallback to extraction
                    this._blockContext.unique = this._blockPreviewContext?.getUnique() ?? '';
                    if (!this._blockContext.unique && this._blockContext.workspaceEditContentPath) {
                        this._blockContext.unique = this.extractUniqueFromWorkspacePath(this._blockContext.workspaceEditContentPath);
                    }

                    this._blockContext.documentTypeUnique = this._ownerContentTypeUnique ?? documentTypeUnique;
                    this.observeBlockValue();
                    await this.fetchAndLoadStylesheets();
                });
            }
        });
    }

    protected async fetchAndLoadStylesheets() {
        if (this._stylesheetsAdopted || !this._blockPreviewContext) return;
        const data = await this.fetchStylesheets();
        if (data && data.length > 0) {
            const sheets = await Promise.all(
                data.map(href => this._blockPreviewContext!.getOrCreateStylesheet(href))
            );
            // Another call may have adopted them while these were loading.
            if (this._stylesheetsAdopted) return;
            const shadowRoot = this.renderRoot as ShadowRoot;
            const anchor = this.#morphedAnchor;
            const showingPreview = !!anchor?.isConnected;
            // A preview that rendered before its styles arrived was measured unstyled:
            // let scripts tear down and set up again now that the styles apply.
            if (showingPreview) dispatchBlockPreviewBeforeRender(this, this.#previewEventDetail(anchor!));
            shadowRoot.adoptedStyleSheets = [...shadowRoot.adoptedStyleSheets, ...sheets];
            this._stylesheetsAdopted = true;
            if (showingPreview) dispatchBlockPreviewRendered(this, this.#previewEventDetail(anchor!));
        }
    }

    // endregion

    // region Preview rendering

    protected resolveUniqueFromContext() {
        if (this._blockPreviewContext != null && this._blockContext.unique === '') {
            this._blockContext.unique = this._blockPreviewContext.getUnique();
            if (!this._blockContext.unique && this._blockContext.workspaceEditContentPath) {
                this._blockContext.unique = this.extractUniqueFromWorkspacePath(this._blockContext.workspaceEditContentPath);
            }
        }
        if (this._blockPreviewContext != null && this._blockContext.documentTypeUnique === '') {
            this._blockContext.documentTypeUnique = this._blockPreviewContext.getDocumentTypeUnique();
        }
    }

    /**
     * The culture to render the preview in: the culture being edited, or the culture the
     * block was first created in when it hasn't been created in this one yet (#340).
     */
    protected get previewCulture(): string {
        return resolvePreviewCulture(this._blockContext.culture, this._blockContext.contentUdi, this._exposes);
    }

    /**
     * Stores the block value's exposes and re-renders an existing preview when they change
     * the preview culture, e.g. once the block is created in the culture being edited.
     */
    protected setExposes(exposes: ReadonlyArray<UmbBlockExposeModel> | undefined) {
        const previousCulture = this.previewCulture;
        this._exposes = exposes ?? [];

        if (this._htmlMarkup && this.previewCulture !== previousCulture) {
            this.renderBlockPreview();
        }
    }

    /** Records the block's layout identity once its entry context has provided the layout item. */
    protected applyLayoutIdentity(layout: LayoutItemLike | undefined) {
        this._blockContext.layoutKey = resolveLayoutKey(layout, this._blockContext.contentUdi);
        this._blockContext.isExternalContent = !!layout?.isExternalContent;
    }

    /** The layout key for the preview request, omitted while the block has none yet. */
    protected get layoutKeyQuery(): string | undefined {
        return this._blockContext.layoutKey || undefined;
    }

    protected async renderBlockPreview() {
        if (!this._isConnected) {
            return;
        }

        this.resolveUniqueFromContext();

        if (!this.validatePreviewData()) {
            return;
        }

        this._isLoading = true;
        this._error = null;

        const requestId = ++this._requestId;
        // Umbraco clears the consumed context if the block leaves the page while this is waiting.
        const previewContext = this._blockPreviewContext!;

        try {
            if (!await this.#updateDocumentValuesKey(requestId, previewContext)) return;

            let result = await previewContext.requestQueue.enqueue(() =>
                this.callPreviewApi()
            );

            if (this._requestId !== requestId) return;

            const missingKey = result.documentValuesMissing ? this._blockContext.documentValuesKey : undefined;
            if (missingKey) {
                // The server restarted, or dropped the values after a while. Store them again and retry
                // once: without that, every later preview would silently render the saved values.
                previewContext.forgetDocumentValuesKey(missingKey);
                if (!await this.#updateDocumentValuesKey(requestId, previewContext)) return;

                if (this._blockContext.documentValuesKey) {
                    result = await previewContext.requestQueue.enqueue(() =>
                        this.callPreviewApi()
                    );

                    if (this._requestId !== requestId) return;
                }
            }

            const { data, error } = result;

            if (data != null) {
                this._htmlMarkup = sanitizePreviewMarkup(data);
                this._isLoading = false;
            }
            else if (error) {
                this._error = UmbApiError.isUmbApiError(error) ? error.message : this.localize.term('blockPreview_renderError');
                this._isLoading = false;
            }
            else {
                this._isLoading = false;
            }
        } catch (error) {
            if (this._requestId !== requestId) return;
            this._error = this.localize.term('blockPreview_renderFailed');
            this._isLoading = false;
            console.error('Block preview error:', error);
        }
    }

    /**
     * Stores the document's unsaved values and puts their key on the block context.
     * @returns {Promise<boolean>} False when a newer render started meanwhile. The key is left alone then,
     * because that render may be queued and still has to send its own.
     */
    async #updateDocumentValuesKey(requestId: number, previewContext: BlockPreviewContext): Promise<boolean> {
        const key = this._documentValues
            ? await previewContext.getDocumentValuesKey(
                buildDocumentValuesPayload(this._documentValues, this.previewCulture))
            : undefined;

        if (this._requestId !== requestId) return false;
        this._blockContext.documentValuesKey = key;
        return true;
    }

    /**
     * Validates that sufficient data is available for a preview request.
     * Subclasses may override to add additional checks (e.g. contentUdi).
     */
    protected validatePreviewData(): boolean {
        const context = this._blockContext;
        return !!(
            context.unique !== '' &&
            context.blockEditorAlias !== '' &&
            context.contentElementTypeAlias !== ''
        );
    }

    // endregion

    // region Utilities

    protected extractUniqueFromWorkspacePath(path: string): string {
        // Extract the document unique from the workspace edit path
        // Pattern: /workspace/document/edit/{unique}/
        const match = path.match(/\/workspace\/document\/edit\/([a-f0-9-]{36})/i);
        return match ? match[1] : '';
    }

    protected _handlePointerDown(event: PointerEvent) {
        this._pointerStartPos = { x: event.clientX, y: event.clientY };
    }

    protected _handleClick(event: PointerEvent) {
        const path = event.composedPath();
        const ownIndex = event.currentTarget ? path.indexOf(event.currentTarget) : -1;
        const insideOwnAnchor = (ownIndex >= 0 ? path.slice(0, ownIndex) : path).filter(x => x instanceof Element);
        const isInteractive = insideOwnAnchor.some(x => x.hasAttribute('data-block-preview-interactive'));

        // Detect drag/resize interactions: if the pointer moved significantly between
        // pointerdown and click, suppress the navigation. This prevents the edit modal
        // from opening when the user finishes resizing a grid block.
        const pointerType = 'pointerType' in event ? (event as PointerEvent).pointerType : '';
        if (pointerType !== '') {
            if (!this._pointerStartPos && !isInteractive) {
                // Pointer click with no corresponding pointerdown on this element —
                // likely a resize/drag that ended over our <a> tag. Not so in an interactive
                // component: clicking a <label> sends a second click to its control.
                event.preventDefault();
                event.stopPropagation();
                return;
            }
            const dx = Math.abs(event.clientX - (this._pointerStartPos?.x ?? event.clientX));
            const dy = Math.abs(event.clientY - (this._pointerStartPos?.y ?? event.clientY));
            this._pointerStartPos = null;
            if (dx > 5 || dy > 5) {
                event.preventDefault();
                event.stopPropagation();
                return;
            }
        }
        this._pointerStartPos = null;

        // Cancel navigation for clicks on a nested block's action bar / resize handle
        // (delete, copy, …) so the parent block's <a> doesn't navigate when interacting
        // with child blocks inside areas. Shares its decision with the capture-phase
        // guard; the edit button carries its own block/edit href and is allowed through.
        if (isBlockActionNavigation(path)) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }

        // Handle custom links within the preview. An explicit link wins over an
        // interactive wrapper, so it still navigates inside an interactive area.
        const containsLink = path.filter(x => x instanceof Element && x.tagName === 'A' && x.hasAttribute('data-block-preview-link')) as Element[];
        if (containsLink.length > 0) {
            event.preventDefault();
            event.stopPropagation();
            const blockPreviewEdit = path.find(x => x instanceof Element && x.tagName === 'A' && x.classList.contains('block-preview-edit'));
            if (blockPreviewEdit instanceof Element) {
                window.history.pushState({}, '', blockPreviewEdit.getAttribute('href'));
            } else {
                window.history.pushState({}, '', this._blockContext.workspaceEditContentPath);
            }
            return;
        }

        // Leave clicks on nested blocks, and on an area's own buttons, alone. A block or area
        // sitting in this one's interactive wrapper still opens what it normally would.
        if (insideOwnAnchor.some(x => x.matches('a.block-preview-edit, umb-block-grid-entries'))) return;

        // Interactive components (carousel arrows, tabs, …) opt out of opening the block editor.
        if (isInteractive) {
            // Umbraco's router listens on window and follows the anchor even when the click's
            // default was prevented, so the click has to stop here. The component's own handlers
            // sit inside the anchor and have already run.
            event.stopPropagation();
            if (!clickToggles(insideOwnAnchor)) {
                event.preventDefault();
            }
            return;
        }

        // All other clicks fall through to the <a> element's default behavior,
        // which navigates to this block's edit workspace.
    }

    /** A form in a preview must never submit: that would navigate the back office away. */
    protected _handleSubmit(event: Event) {
        event.preventDefault();
    }

    // endregion

    // region Rendering

    override render() {
        // The loader only stands in for a preview that has never rendered. On a refresh
        // the current preview stays on screen until the new markup is morphed in, so the
        // block doesn't collapse to a loading bar and back (shifting the page) each time.
        // The anchor has no child bindings: #morphPreview() owns its children.
        return html`
            ${this._isLoading && !this._htmlMarkup
                ? html`<div class="preview-alert preview-alert-info"><uui-loader></uui-loader> <umb-localize key="blockPreview_loading">Loading preview...</umb-localize></div>`
                : this._error
                    ? html`<div class="preview-alert preview-alert-error" role="alert">${this._error}</div>`
                    : this._htmlMarkup
                        ? html`<a
                            href=${ifDefined(this._blockContext.workspaceEditContentPath)}
                            @pointerdown=${this._handlePointerDown}
                            @click=${this._handleClick}
                            @submit=${this._handleSubmit}
                            aria-label=${this.localize.term('blockPreview_editBlock')}
                            class="block-preview-edit"
							title=${ifDefined(this._blockContext.contentElementTypeAlias)}
                            aria-busy=${this._isLoading ? 'true' : 'false'}
                        ></a>`
                        : nothing}
        `;
    }

    // endregion

    static styles = [
        css`
            a.block-preview-edit {
                display: block;
                color: inherit;
                text-decoration: inherit;
                border: 1px solid transparent;
                border-radius: 2px;
            }

            a.block-preview-edit:hover {
                border-color: var(--uui-color-interactive-emphasis, #3544b1);
            }

            /* The rich text editor sets "user-select: all" on its blocks, so pressing a control selects the whole
               block and focus jumps to the editor, where the next key would replace the block.
               ":where" lets any rule of the view's own win. */
            :where([data-block-preview-interactive]) {
                -webkit-user-select: text;
                user-select: text;
            }

            .preview-alert {
                background-color: var(--uui-color-danger, #f0ac00);
                border: 1px solid transparent;
                border-radius: 0;
                margin-bottom: 20px;
                padding: 8px 35px 8px 14px;
                position: relative;

                &, a, h4 {
                    color: #fff;
                }

                pre {
                    white-space: normal;
                }

                uui-loader {
                    color: #fff;
                    margin-right: 16px;
                }
            }

            .preview-alert-warning {
                background-color: var(--uui-color-warning, #f0ac00);
                border-color: transparent;
                color: #000;
            }

            .preview-alert-info {
                background-color: var(--uui-color-default, #3544b1);
                border-color: transparent;
                color: #fff;
            }

            .preview-alert-danger, .preview-alert-error {
                background-color: var(--uui-color-danger, #f0ac00);
                border-color: transparent;
                color: #fff;
            }
        `
    ]
}
