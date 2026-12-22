import { BlockPreviewBaseElement } from './block-preview-base.element';
import { EDITOR_DRAG_EVENTS, EDITOR_EVENTS } from './rich-text-editor-events';
import { BlockContext } from './types';
import { PreviewDataSource } from '../repository';
import { customElement, property, state } from "@umbraco-cms/backoffice/external/lit";
import { UMB_BLOCK_RTE_ENTRY_CONTEXT, UMB_BLOCK_RTE_MANAGER_CONTEXT, UmbBlockRteValueModel } from "@umbraco-cms/backoffice/block-rte";
import { UMB_DOCUMENT_WORKSPACE_CONTEXT } from '@umbraco-cms/backoffice/document';
import { filterLayoutsByKey } from './layout-key';
import { observeMultiple } from "@umbraco-cms/backoffice/observable-api";

const elementName = "rich-text-preview";

@customElement(elementName)
export class RichTextPreviewCustomView extends BlockPreviewBaseElement<BlockContext> {

    #previewDataSource: PreviewDataSource;

    constructor() {
        super();
        this.#previewDataSource = new PreviewDataSource(this);
        [...EDITOR_EVENTS, ...EDITOR_DRAG_EVENTS].forEach((type) => this.addEventListener(type, this.#keepFromEditor));
    }

    /**
     * Keeps events in an interactive component away from the rich text editor around this block.
     * It would select the block on mousedown, and the next key pressed would then delete it.
     */
    #keepFromEditor = (event: Event) => {
        const path = event.composedPath();
        const inside = path.slice(0, path.indexOf(this)).filter((x) => x instanceof Element) as Element[];
        if (!inside.some((x) => x.hasAttribute('data-block-preview-interactive'))) return;
        // Text can be dragged out of and into a field. Dragging anything else still moves the block.
        if (EDITOR_DRAG_EVENTS.includes(event.type) && !inside[0].matches('input, textarea')) return;

        // Files go to the editor, which uploads them. Left to a field, the browser may open the file instead.
        if (event instanceof DragEvent && event.dataTransfer?.types.includes('Files')) return;

        event.stopPropagation();

        // The back office listens on window for its shortcuts, such as save. Pass those on, past the editor.
        if (event instanceof KeyboardEvent && event.type === 'keydown' && (event.ctrlKey || event.metaKey || event.altKey)) {
            if (!window.dispatchEvent(new KeyboardEvent('keydown', event))) event.preventDefault();
        }
    };

    protected _blockContext: BlockContext = {
        unique: '',
        parentUnique: '',
        documentTypeUnique: '',
        contentUdi: '',
        layoutKey: '',
        isExternalContent: false,
        settingsUdi: '',
        blockEditorAlias: '',
        culture: '',
        workspaceEditContentPath: '',
        contentElementTypeAlias: '',
        contentElementTypeKey: '',
        blockIndex: 0
    };

    @state()
    private _blockRteValue: UmbBlockRteValueModel = {
        layout: {},
        expose: [],
        contentData: [],
        settingsData: []
    }

    @property({ attribute: false })
    public set blockRteValue(value: UmbBlockRteValueModel | undefined) {
        const buildUpValue: Partial<UmbBlockRteValueModel> = value ? { ...value } : {};
        buildUpValue.layout ??= {};
        buildUpValue.contentData ??= [];
        buildUpValue.settingsData ??= [];
        buildUpValue.expose ??= [];
        this._blockRteValue = buildUpValue as UmbBlockRteValueModel;
    }
    public get blockRteValue(): UmbBlockRteValueModel {
        return this._blockRteValue;
    }

    protected setupContextObservers() {
        this.observePropertyDataset();
        // Observe the block entry/manager contexts independently of the workspace.
        // These RTE-specific contexts are always available to the block view, whereas
        // UMB_DOCUMENT_WORKSPACE_CONTEXT is absent when the host block is edited inside a
        // side-panel modal (e.g. an RTE field on a block nested in a Block Grid/List).
        // Gating this behind the document workspace meant the preview never rendered there.
        this.observeBlockValue();
        this.#observeDocumentWorkspace();
    }

    #observeDocumentWorkspace() {
        try {
            // The document workspace shares its context alias with the block workspace,
            // so when this preview is nested inside another block we must pass beyond
            // the nearer block workspace match to reach the document workspace.
            this.consumeContext(UMB_DOCUMENT_WORKSPACE_CONTEXT, (context) => {
                if (context) {
                    this._workspaceContextResolved = true;
                    this.observeIsNewDocument(context.isNew);
                    this.observeDocumentValues(context);
                    this.observe(
                        observeMultiple([context.unique, context.contentTypeUnique]),
                        async ([unique, documentTypeUnique]) => {
                            await this.handleWorkspaceData(unique?.toString(), documentTypeUnique);
                        }
                    );
                }
            }).passContextAliasMatches();
        } catch {
            this.observeBlockWorkspaceFallback();
        }
    }

    #entryObserved = false;

    protected observeBlockValue(): void {
        // Set up the entry-context subscription only once; it is now invoked both from
        // setupContextObservers and (for the document-level case) from handleWorkspaceData.
        if (this.#entryObserved) return;
        this.#entryObserved = true;
        this.consumeContext(UMB_BLOCK_RTE_ENTRY_CONTEXT, (context) => {
            if (context != null) {
                this.observe(
                    observeMultiple([
                        context.contentKey,
                        context.settingsKey,
                        context.workspaceEditContentPath,
                        context.contentElementTypeAlias,
                        context.contentElementTypeKey,
                        context.layout
                    ]),
                    async ([
                        contentUdi,
                        settingsUdi,
                        workspaceEditContentPath,
                        contentElementTypeAlias,
                        contentElementTypeKey,
                        layout
                    ]) => {
                        this._blockContext.contentUdi = contentUdi ?? '';
                        this._blockContext.settingsUdi = settingsUdi ?? '';
                        this._blockContext.workspaceEditContentPath = workspaceEditContentPath ?? '';
                        this._blockContext.contentElementTypeAlias = contentElementTypeAlias ?? '';
                        this._blockContext.contentElementTypeKey = contentElementTypeKey ?? '';
                        this.applyLayoutIdentity(layout);

                        // Only subscribe to manager context once contentUdi is known; subscribing with
                        // an empty key causes the manager to filter contentData to [] on its first emit,
                        // and the #managerObserved guard then blocks a corrective re-subscription.
                        if (!this.#managerObserved && this._blockContext.contentUdi) {
                            this.#managerObserved = true;
                            await this.#observeBlockPropertyValue();
                        }
                    });
            }
        });
    }

    #managerObserved = false;

    #observeBlockPropertyValue(): void {
        this.consumeContext(UMB_BLOCK_RTE_MANAGER_CONTEXT, (context) => {
            if (context != null) {
                this.observe(
                    observeMultiple([
                        context.contents,
                        context.settings,
                        context.layouts,
                        context.exposes,
                        context.propertyAlias
                    ]),
                    async ([
                        contents,
                        settings,
                        layouts,
                        exposes,
                        propertyAlias
                    ]) => {
                        this._blockContext.blockEditorAlias = propertyAlias ?? '';

                        this.blockRteValue = {
                            contentData: contents?.filter(x => x.key === this._blockContext.contentUdi) ?? [],
                            settingsData: settings?.filter(x => x.key === this._blockContext.settingsUdi) ?? [],
                            expose: exposes?.filter(x => x.contentKey === this._blockContext.contentUdi) ?? [],
                            layout: {
                                ['Umbraco.RichText']: filterLayoutsByKey(layouts, this._blockContext.layoutKey)
                            }
                        };
                        this.setExposes(exposes);
                        if (!this._htmlMarkup && !this._isLoading) {
                            this.renderBlockPreview();
                        }
                    });
            }
        });
    }

    protected async callPreviewApi() {
        return await this.#previewDataSource.previewRichTextMarkup(
            JSON.stringify(this.blockRteValue),
            {
                blockEditorAlias: this._blockContext.blockEditorAlias,
                nodeKey: this._blockContext.unique,
                parentKey: this._blockContext.parentUnique || undefined,
                documentValuesKey: this._blockContext.documentValuesKey,
                contentElementAlias: this._blockContext.contentElementTypeAlias,
                documentTypeUnique: this._blockContext.documentTypeUnique,
                culture: this.previewCulture,
                layoutKey: this.layoutKeyQuery
            }
        );
    }

    protected async fetchStylesheets() {
        const { data } = await this.#previewDataSource.getRteStylesheets({
            documentTypeUnique: this._blockContext.documentTypeUnique,
            nodeKey: this._blockContext.unique
        });
        return data;
    }
}

export default RichTextPreviewCustomView;

declare global {
    interface HTMLElementTagNameMap {
        [elementName]: RichTextPreviewCustomView;
    }
}
