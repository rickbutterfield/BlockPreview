import { BlockPreviewBaseElement } from './block-preview-base.element';
import { BlockGridContext } from './types';
import { PreviewDataSource } from '../repository';
import { css, customElement, property, PropertyValueMap } from "@umbraco-cms/backoffice/external/lit";
import { UMB_BLOCK_GRID_ENTRY_CONTEXT, UMB_BLOCK_GRID_MANAGER_CONTEXT, UmbBlockGridLayoutModel, UmbBlockGridValueModel, UmbBlockGridLayoutAreaItemModel } from "@umbraco-cms/backoffice/block-grid";
import { UMB_CONTENT_WORKSPACE_CONTEXT } from "@umbraco-cms/backoffice/content";
import { observeMultiple } from "@umbraco-cms/backoffice/observable-api";
import { findBlockIndex } from './layout-key';
import { findParentLayout, snapshotParent, wrapInParentLayout } from './parent-layout';
import { decideGridRenderTrigger, ResizeDebouncer } from './render-scheduler';
import { NestedActionOverlapController } from './nested-action-overlap';

const elementName = "block-grid-preview";

@customElement(elementName)
export class BlockGridPreviewCustomView extends BlockPreviewBaseElement<BlockGridContext> {

    #previewDataSource: PreviewDataSource;
    #nestedActionOverlap = new NestedActionOverlapController();

    constructor() {
        super();
        this.#previewDataSource = new PreviewDataSource(this);
    }

    protected _blockContext: BlockGridContext = {
        unique: "",
        parentUnique: "",
        documentTypeUnique: "",
        contentUdi: "",
        layoutKey: "",
        isExternalContent: false,
        settingsUdi: "",
        blockEditorAlias: "",
        culture: "",
        workspaceEditContentPath: "",
        contentElementTypeAlias: "",
        contentElementTypeKey: "",
        areas: undefined,
        layout: undefined,
        layoutAreas: undefined,
        blockIndex: 0
    };

    private _blockGridValue: UmbBlockGridValueModel = {
        layout: {},
        expose: [],
        contentData: [],
        settingsData: []
    }

    @property({ attribute: false })
    public set blockGridValue(value: UmbBlockGridValueModel | undefined) {
        const buildUpValue: Partial<UmbBlockGridValueModel> = value ? { ...value } : {};
        buildUpValue.layout ??= {};
        buildUpValue.contentData ??= [];
        buildUpValue.settingsData ??= [];
        buildUpValue.expose ??= [];
        this._blockGridValue = buildUpValue as UmbBlockGridValueModel;
    }
    public get blockGridValue(): UmbBlockGridValueModel {
        return this._blockGridValue;
    }

    protected async setupContextObservers() {
        this.observePropertyDataset();
        await this.#observeContentWorkspace();
    }

    override connectedCallback() {
        super.connectedCallback();
        this.#nestedActionOverlap.attach(this);
    }

    override disconnectedCallback() {
        super.disconnectedCallback();
        this.#resizeDebouncer.cancel();
        this.#observedValues = undefined;
        this.#nestedActionOverlap.detach();
    }

    protected override updated(changedProperties: PropertyValueMap<any> | Map<PropertyKey, unknown>) {
        super.updated(changedProperties);
        this.#setAreaLayoutColumns();
    }

    /**
     * Tells each area in the preview how many columns it has. Umbraco's own areas container does this,
     * but a view can render a single area without it, and then the area's blocks can't be resized (#174).
     */
    #setAreaLayoutColumns() {
        const elements = this.renderRoot.querySelectorAll<HTMLElement & { layoutColumns?: number }>('umb-block-grid-entries[area-key]');
        for (const element of elements) {
            const area = this._blockContext.areas?.find(({ key }) => key === element.getAttribute('area-key'));
            if (area) element.layoutColumns = area.columnSpan;
        }
    }

    async #observeContentWorkspace() {
        try {
            // The content workspace shares its context alias with the block workspace,
            // so when this preview is nested inside another block we must pass beyond
            // the nearer block workspace match to reach the document content workspace.
            await this.getContext(UMB_CONTENT_WORKSPACE_CONTEXT, { passContextAliasMatches: true });
            this.consumeContext(UMB_CONTENT_WORKSPACE_CONTEXT, (context) => {
                if (!context) return;

                this.observeIsNewDocument(context.isNew);

                this.observeDocumentValues(context);
                this.observe(
                    observeMultiple([context.unique, context.structure.contentTypeUniques]),
                    async ([unique, contentTypeUniques]) => {
                        await this.handleWorkspaceData(unique?.toString(), contentTypeUniques?.[0]);
                    }
                );
            }).passContextAliasMatches();
        } catch {
            this.observeBlockWorkspaceFallback();
        }
    }

    protected observeBlockValue() {
        this.consumeContext(UMB_BLOCK_GRID_ENTRY_CONTEXT, async (context) => {
            if (context) {
                this.observe(
                    observeMultiple([
                        context.contentKey,
                        context.settingsKey,
                        context.workspaceEditContentPath,
                        context.contentElementTypeAlias,
                        context.contentElementTypeKey,
                        context.areas,
                        context.unsupported,
                        context.layout,
                        context.layoutAreas
                    ]),
                    async ([
                        contentUdi,
                        settingsUdi,
                        workspaceEditContentPath,
                        contentElementTypeAlias,
                        contentElementTypeKey,
                        blockTypeAreas,
                        unsupported,
                        layout,
                        layoutAreas
                    ]) => {
                        // An unsupported block (its type is no longer configured) never gets a block type, so
                        // its areas stay undefined for good. Treat that as resolved with no areas, so it renders
                        // and the server reports the missing configuration.
                        const areas = blockTypeAreas ?? (unsupported ? [] : undefined);
                        const prevColumnSpan = this._blockContext.layout?.columnSpan;
                        const prevRowSpan = this._blockContext.layout?.rowSpan;
                        const prevLayoutAreas = this._blockContext.layoutAreas;
                        const prevAreas = this._blockContext.areas;

                        this._blockContext.contentUdi = contentUdi ?? '';
                        this._blockContext.settingsUdi = settingsUdi ?? '';
                        this._blockContext.workspaceEditContentPath = workspaceEditContentPath ?? '';
                        this._blockContext.contentElementTypeAlias = contentElementTypeAlias ?? '';
                        this._blockContext.contentElementTypeKey = contentElementTypeKey ?? '';
                        this._blockContext.areas = areas;
                        this._blockContext.layout = layout!;
                        this._blockContext.layoutAreas = layoutAreas;
                        this.applyLayoutIdentity(layout);
                        this.#setAreaLayoutColumns();

                        if (!this.#managerObserved && this._blockContext.contentUdi) {
                            this.#managerObserved = true;
                            await this.#observeBlockPropertyValue();
                        }

                        const trigger = decideGridRenderTrigger(
                            { areas: prevAreas, layoutAreas: prevLayoutAreas, layout: { columnSpan: prevColumnSpan, rowSpan: prevRowSpan } },
                            { areas, layoutAreas, layout },
                            { hasMarkup: !!this._htmlMarkup, isLoading: this._isLoading, managerObserved: this.#managerObserved },
                        );

                        if (trigger.kind === 'render') {
                            this.blockGridValue = {
                                ...this._blockGridValue,
                                layout: { ['Umbraco.BlockGrid']: this.#filterLayouts() }
                            };
                            this.renderBlockPreview();
                        } else if (trigger.kind === 'debounce') {
                            this.blockGridValue = {
                                ...this._blockGridValue,
                                layout: { ['Umbraco.BlockGrid']: this.#filterLayouts() }
                            };
                            this.#resizeDebouncer.schedule(trigger.delayMs, () => this.renderBlockPreview());
                        }
                    }
                );
            }
        });
    }

    #managerObserved = false;
    #resizeDebouncer = new ResizeDebouncer();

    /** The whole grid's layout, for finding the block this one sits directly inside. */
    #layouts?: UmbBlockGridLayoutModel[];
    #parentSnapshot = '';

    /** The block editor's values last seen, apart from its layouts. */
    #observedValues?: unknown[];

    async #observeBlockPropertyValue() {
        this.consumeContext(UMB_BLOCK_GRID_MANAGER_CONTEXT, (context) => {
            if (context) {
                this.observe(
                    observeMultiple([
                        context.contents,
                        context.allContents,
                        context.settings,
                        context.layouts,
                        context.exposes,
                        context.propertyAlias
                    ]),
                    async ([contents, allContents, settings, layouts, exposes, propertyAlias]) => {
                        this._blockContext.blockEditorAlias = propertyAlias ?? '';
                        this.#layouts = layouts;
                        // A parent from the Library is only in `allContents`, which updates separately. Looking in
                        // `contents` first means a local parent's change is seen once, not again when that follows.
                        const parentSnapshot = snapshotParent(
                            findParentLayout(layouts, this._blockContext.layoutKey), [...(contents ?? []), ...(allContents ?? [])], settings);
                        const parentChanged = parentSnapshot !== this.#parentSnapshot;
                        this.#parentSnapshot = parentSnapshot;
                        const values = [contents, settings, exposes, propertyAlias];
                        const valuesChanged = !this.#observedValues || values.some((value, i) => value !== this.#observedValues![i]);
                        this.#observedValues = values;
                        this.blockGridValue = {
                            contentData: contents ?? [],
                            settingsData: settings ?? [],
                            expose: exposes ?? [],
                            layout: { ['Umbraco.BlockGrid']: this.#filterLayouts() }
                        };
                        this.setExposes(exposes);
                        this._blockContext.blockIndex = findBlockIndex(layouts, this._blockContext.contentUdi, this._blockContext.layoutKey);
                        // The layouts also change when any other block is moved or resized. That's no reason to
                        // render, which matters for a block whose view renders nothing: it has no markup to check.
                        if (!valuesChanged && !parentChanged) return;

                        if (!this._htmlMarkup && !this._isLoading && this._isConnected) {
                            // Render straight away, even when the block has areas whose
                            // layoutAreas has not arrived. A newly added, unsaved block is
                            // created with an empty partialLayoutEntry, so its layout has no
                            // `areas` key and layoutAreas never arrives at all -- deferring
                            // left those blocks permanently blank, with the area's "Add new
                            // Layout" button unreachable (#322). #filterLayouts() already
                            // defaults each area's items to [], so this renders a correct
                            // empty grid, and decideGridRenderTrigger re-renders if real
                            // layoutAreas does show up later (#293).
                            this.renderBlockPreview();
                        } else if (parentChanged) {
                            // The view can read the parent's content and settings, and the area it's in.
                            this.scheduleRefresh();
                        }
                    }
                );
            }
        });
    }

    #filterLayouts(): UmbBlockGridLayoutModel[] {
        const areas = (this._blockContext.areas ?? []).map(area => {
            const model: UmbBlockGridLayoutAreaItemModel = {
                key: area.key,
                items: this._blockContext.layoutAreas?.find(layout => layout.key === area.key)?.items ?? []
            }
            return model;
        });

        const layoutModel: UmbBlockGridLayoutModel = {
            // The layout item's own key; the same Library element can appear more than once.
            key: this._blockContext.layoutKey,
            areas: areas,
            columnSpan: this._blockContext.layout?.columnSpan ?? 0,
            rowSpan: this._blockContext.layout?.rowSpan ?? 0,
            // A new block renders before its layout entry arrives (#322), so fall back to the
            // entry's own keys: an empty contentKey can't be read as a Guid on the server.
            contentKey: this._blockContext.layout?.contentKey || this._blockContext.contentUdi,
            settingsKey: this._blockContext.layout?.settingsKey || this._blockContext.settingsUdi || undefined,
            isExternalContent: this._blockContext.isExternalContent || undefined
        };

        return [wrapInParentLayout(layoutModel, findParentLayout(this.#layouts, this._blockContext.layoutKey))];
    }

    protected async callPreviewApi() {
        return await this.#previewDataSource.previewGridBlock(
            JSON.stringify(this.blockGridValue),
            {
                blockEditorAlias: this._blockContext.blockEditorAlias,
                nodeKey: this._blockContext.unique,
                parentKey: this._blockContext.parentUnique || undefined,
                documentValuesKey: this._blockContext.documentValuesKey,
                contentElementAlias: this._blockContext.contentElementTypeAlias,
                documentTypeUnique: this._blockContext.documentTypeUnique,
                contentUdi: this._blockContext.contentUdi,
                settingsUdi: this._blockContext.settingsUdi,
                culture: this.previewCulture,
                blockIndex: this._blockContext.blockIndex,
                layoutKey: this.layoutKeyQuery
            }
        );
    }

    protected async fetchStylesheets() {
        const { data } = await this.#previewDataSource.getGridStylesheets({
            documentTypeUnique: this._blockContext.documentTypeUnique,
            nodeKey: this._blockContext.unique
        });
        return data;
    }

    protected override validatePreviewData(): boolean {
        // Not while the block type is unresolved: `areas` would go out as an empty list (see
        // observeBlockValue). Every render path, including the base class's, passes through here.
        return super.validatePreviewData() && this._blockContext.contentUdi !== '' && this._blockContext.areas !== undefined;
    }

    static override styles = [
        ...BlockPreviewBaseElement.styles,
        css`
            :host {
                display: block;
                height: 100%;
            }

            a.block-preview-edit {
                height: 100%;
            }
        `
    ]
}

export default BlockGridPreviewCustomView;

declare global {
    interface HTMLElementTagNameMap {
        [elementName]: BlockGridPreviewCustomView;
    }
}
