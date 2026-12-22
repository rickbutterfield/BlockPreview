import { expect, fixture, defineCE } from '@open-wc/testing';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import { UmbStringState, UmbArrayState, UmbBasicState } from '@umbraco-cms/backoffice/observable-api';
import { UMB_PROPERTY_DATASET_CONTEXT } from '@umbraco-cms/backoffice/property';
import { UMB_CONTENT_WORKSPACE_CONTEXT } from '@umbraco-cms/backoffice/content';
import { UMB_BLOCK_LIST_ENTRY_CONTEXT, UMB_BLOCK_LIST_MANAGER_CONTEXT } from '@umbraco-cms/backoffice/block-list';
import { BLOCK_PREVIEW_CONTEXT } from '../context/block-preview.context-token';
import { BlockPreviewService } from '../api';
import { BlockListPreviewCustomView } from './block-list-preview.custom-view.element';
import { DocumentValuesPayload, DocumentValuesSync } from './document-values';
import { PREVIEW_REFRESH_DEBOUNCE_MS } from './render-scheduler';

/**
 * Previews render with the editor's unsaved document values, which the server overlays on the
 * content (issue #370). The values are stored once per change and each preview sends their key.
 * A change to the document renders the preview again once the editor pauses, but a change to a
 * block editor property does not, or editing one block would re-render every block on the page.
 */

const DOC_KEY = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const DOC_TYPE_KEY = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const CONTENT_KEY = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const ELEMENT_TYPE_KEY = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

type Value = { alias: string; culture: string | null; segment: string | null; editorAlias: string; value: unknown };

class TestHostElement extends UmbLitElement {}
const testHostTag = defineCE(TestHostElement);
const previewTag = defineCE(class extends BlockListPreviewCustomView {});

type StoreDelay = (storeNumber: number) => Promise<void>;

function createBlockPreviewContextFake(host: HTMLElement, stored: DocumentValuesPayload[], storeDelay: StoreDelay, queueGate: () => Promise<void>) {
    const sync = new DocumentValuesSync(async (body) => {
        const number = stored.push(JSON.parse(body));
        await storeDelay(number);
        return `key-${number}`;
    });
    return {
        getUnique: () => '',
        setUnique: (_u: string) => {},
        getDocumentTypeUnique: () => '',
        setDocumentTypeUnique: (_d: string) => {},
        requestQueue: { enqueue: async <T>(fn: () => Promise<T>) => { await queueGate(); return fn(); } },
        getOrCreateStylesheet: (_href: string) => Promise.resolve(new CSSStyleSheet()),
        getDocumentValuesKey: (payload: DocumentValuesPayload | undefined) => sync.getKey(payload),
        forgetDocumentValuesKey: (key: string) => sync.forget(key),
        getHostElement: () => host,
    };
}

function createContentWorkspaceFake(host: HTMLElement, values: UmbArrayState<Value>) {
    return {
        IS_CONTENT_WORKSPACE_CONTEXT: true,
        getEntityType: () => 'document',
        unique: new UmbStringState(DOC_KEY).asObservable(),
        isNew: new UmbBasicState<boolean | undefined>(true).asObservable(),
        values: values.asObservable(),
        variants: new UmbArrayState([{ culture: null, segment: null, name: 'Unsaved page' }], (x: { culture: string | null }) => x.culture).asObservable(),
        structure: {
            contentTypeUniques: new UmbArrayState<string>([DOC_TYPE_KEY], (x) => x).asObservable(),
        },
        getHostElement: () => host,
    };
}

function createListEntryFake(host: HTMLElement) {
    return {
        contentKey: new UmbStringState(CONTENT_KEY).asObservable(),
        settingsKey: new UmbBasicState<string | undefined>(undefined).asObservable(),
        workspaceEditContentPath: new UmbStringState('/edit/path').asObservable(),
        contentElementTypeAlias: new UmbStringState('myElement').asObservable(),
        contentElementTypeKey: new UmbStringState(ELEMENT_TYPE_KEY).asObservable(),
        layout: new UmbBasicState<{ contentKey: string } | undefined>({ contentKey: CONTENT_KEY }).asObservable(),
        getHostElement: () => host,
    };
}

type Expose = { contentKey: string; culture: string | null; segment: string | null };

function createListManagerFake(host: HTMLElement, exposes: Expose[] = []) {
    return {
        contents: new UmbArrayState([{ key: CONTENT_KEY, contentTypeKey: ELEMENT_TYPE_KEY }], (x: { key: string }) => x.key).asObservable(),
        settings: new UmbArrayState<{ key: string }>([], (x) => x.key).asObservable(),
        layouts: new UmbArrayState([{ contentKey: CONTENT_KEY }], (x: { contentKey: string }) => x.contentKey).asObservable(),
        exposes: new UmbArrayState<Expose>(exposes, (x) => x.contentKey).asObservable(),
        propertyAlias: new UmbStringState('myBlockList').asObservable(),
        getHostElement: () => host,
    };
}

async function waitForCondition(fn: () => boolean, timeout = 2000, interval = 20): Promise<boolean> {
    const start = performance.now();
    while (performance.now() - start < timeout) {
        if (fn()) return true;
        await new Promise((r) => setTimeout(r, interval));
    }
    return fn();
}

describe('block list preview with unsaved document values', () => {
    let root: TestHostElement;
    let previewQueries: { documentValuesKey?: string; culture?: string }[];
    let stored: DocumentValuesPayload[];
    let missingKeys: string[];
    let storeDelay: StoreDelay;
    let queueGate: () => Promise<void>;
    const originalPreviewListBlock = BlockPreviewService.previewListBlock;
    const originalGetListStylesheets = BlockPreviewService.getListStylesheets;

    const title = (text: string): Value => ({ alias: 'title', culture: null, segment: null, editorAlias: 'Umbraco.TextBox', value: text });
    const blocks = (count: number): Value => ({ alias: 'myBlockList', culture: null, segment: null, editorAlias: 'Umbraco.BlockList', value: { count } });

    beforeEach(() => {
        previewQueries = [];
        stored = [];
        missingKeys = [];
        storeDelay = async () => {};
        queueGate = async () => {};
        BlockPreviewService.previewListBlock = ((options: { query: { documentValuesKey?: string } }) => {
            previewQueries.push(options.query);
            const missing = missingKeys.includes(options.query.documentValuesKey ?? '');
            const headers = new Headers(missing ? { 'Block-Preview-Document-Values-Missing': 'true' } : {});
            return Promise.resolve({ data: `<div>${options.query.documentValuesKey}</div>`, response: new Response(null, { headers }) });
        }) as never;
        BlockPreviewService.getListStylesheets = (() => Promise.resolve({ data: [] })) as never;
    });

    afterEach(() => {
        root?.remove();
        BlockPreviewService.previewListBlock = originalPreviewListBlock;
        BlockPreviewService.getListStylesheets = originalGetListStylesheets;
    });

    async function mount(values: UmbArrayState<Value>, culture?: string, exposes?: Expose[]) {
        root = await fixture<TestHostElement>(`<${testHostTag}></${testHostTag}>`);
        root.provideContext(BLOCK_PREVIEW_CONTEXT, createBlockPreviewContextFake(root, stored, (n) => storeDelay(n), () => queueGate()) as never);
        root.provideContext(UMB_CONTENT_WORKSPACE_CONTEXT, createContentWorkspaceFake(root, values) as never);
        root.provideContext(UMB_BLOCK_LIST_ENTRY_CONTEXT, createListEntryFake(root) as never);
        root.provideContext(UMB_BLOCK_LIST_MANAGER_CONTEXT, createListManagerFake(root, exposes) as never);
        if (culture) {
            root.provideContext(UMB_PROPERTY_DATASET_CONTEXT, { getVariantId: () => ({ culture }), getHostElement: () => root } as never);
        }
        root.appendChild(document.createElement(previewTag));
    }

    it('sends the key of the stored values with the preview request', async () => {
        await mount(new UmbArrayState<Value>([title('Draft title'), blocks(1)], (x) => x.alias));

        expect(await waitForCondition(() => previewQueries.length > 0)).to.be.true;
        expect(previewQueries[0].documentValuesKey).to.equal('key-1');
        expect(stored[0].documentTypeKey).to.equal(DOC_TYPE_KEY);
        expect(stored[0].names).to.deep.equal([{ culture: null, name: 'Unsaved page' }]);
        expect(stored[0].values.map((value) => value.alias)).to.deep.equal(['title']);
    });

    it('sends the values of the culture the preview renders in, not the one being edited', async () => {
        // The block only exists in Danish, so the preview falls back to that while English is edited.
        const variantTitle = (culture: string, value: string): Value => ({ ...title(value), alias: `title-${culture}`, culture });
        await mount(
            new UmbArrayState<Value>([variantTitle('en-US', 'Hello'), variantTitle('da-DK', 'Hej')], (x) => x.alias),
            'en-US',
            [{ contentKey: CONTENT_KEY, culture: 'da-DK', segment: null }],
        );

        const inDanish = () => previewQueries.filter((query) => query.culture === 'da-DK').at(-1);
        expect(await waitForCondition(() => !!inDanish())).to.be.true;
        const sent = stored[Number(inDanish()!.documentValuesKey!.replace('key-', '')) - 1];
        expect(sent.values.map((value) => value.value)).to.deep.equal(['Hej']);
    });

    it('renders again with new values once the editor pauses', async () => {
        const values = new UmbArrayState<Value>([title('One'), blocks(1)], (x) => x.alias);
        await mount(values);
        await waitForCondition(() => previewQueries.length > 0);

        values.setValue([title('Two'), blocks(1)]);
        values.setValue([title('Three'), blocks(1)]);

        const reRendered = await waitForCondition(() => previewQueries.length > 1, PREVIEW_REFRESH_DEBOUNCE_MS + 1000);

        expect(reRendered).to.be.true;
        expect(previewQueries).to.have.length(2);
        expect(previewQueries[1].documentValuesKey).to.equal('key-2');
        expect(stored[1].values[0].value).to.equal('Three');
    });

    it('still renders new values when the block is moved before the editor pauses', async () => {
        const values = new UmbArrayState<Value>([title('One'), blocks(1)], (x) => x.alias);
        await mount(values);
        await waitForCondition(() => previewQueries.length > 0);
        const preview = root.querySelector(previewTag)!;

        values.setValue([title('Two'), blocks(1)]);
        preview.remove();
        root.appendChild(preview);

        expect(await waitForCondition(() => previewQueries.some((query) => query.documentValuesKey === 'key-2'))).to.be.true;
        expect(stored[1].values[0].value).to.equal('Two');
    });

    it('does not render again when only a block editor value changes', async () => {
        const values = new UmbArrayState<Value>([title('One'), blocks(1)], (x) => x.alias);
        await mount(values);
        await waitForCondition(() => previewQueries.length > 0);

        values.setValue([title('One'), blocks(2)]);

        const reRendered = await waitForCondition(() => previewQueries.length > 1, PREVIEW_REFRESH_DEBOUNCE_MS + 300);

        expect(reRendered, `expected a single preview request, got ${previewQueries.length}`).to.be.false;
    });

    it('stores the values again and retries when the server no longer has them', async () => {
        missingKeys = ['key-1'];
        await mount(new UmbArrayState<Value>([title('Draft'), blocks(1)], (x) => x.alias));

        expect(await waitForCondition(() => previewQueries.length > 1)).to.be.true;
        expect(previewQueries.map((query) => query.documentValuesKey)).to.deep.equal(['key-1', 'key-2']);
        expect(stored[1]).to.deep.equal(stored[0]);
    });

    it('retries only once when the values go missing again', async () => {
        missingKeys = ['key-1', 'key-2', 'key-3'];
        await mount(new UmbArrayState<Value>([title('Draft'), blocks(1)], (x) => x.alias));

        await waitForCondition(() => previewQueries.length > 2, 400);

        expect(previewQueries).to.have.length(2);
    });

    it('sends the newest key when an older store answers last and the newer render is still queued', async () => {
        const values = new UmbArrayState<Value>([title('One'), blocks(1)], (x) => x.alias);
        await mount(values);
        await waitForCondition(() => previewQueries.length > 0);

        let answerOlder!: () => void;
        let openQueue!: () => void;
        storeDelay = (number) => number === 2 ? new Promise((resolve) => { answerOlder = resolve; }) : Promise.resolve();
        queueGate = () => new Promise((resolve) => { openQueue = resolve; });

        values.setValue([title('Two'), blocks(1)]);
        await waitForCondition(() => stored.length === 2);
        values.setValue([title('Three'), blocks(1)]);
        await waitForCondition(() => !!openQueue);
        answerOlder();
        await new Promise((r) => setTimeout(r, 20));
        openQueue();
        await waitForCondition(() => previewQueries.length > 1);

        expect(previewQueries).to.have.length(2);
        expect(previewQueries[1].documentValuesKey).to.equal('key-3');
    });
});
