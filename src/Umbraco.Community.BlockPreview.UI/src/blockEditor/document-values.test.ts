import { expect } from '@open-wc/testing';
import { buildDocumentValuesPayload, DocumentValuesSync, DocumentValuesSource, MAX_DOCUMENT_VALUES_BYTES } from './document-values';

/**
 * The editor's unsaved document values are overlaid on the server, so previews render what the editor
 * sees, including on a document that has not been saved yet (issue #370).
 */
describe('buildDocumentValuesPayload', () => {
    const source: DocumentValuesSource = {
        documentTypeKey: 'doc-type',
        variants: [
            { culture: 'en-US', segment: null, name: 'Hello' },
            { culture: 'da-DK', segment: null, name: 'Hej' },
        ],
        values: [
            { alias: 'title', culture: 'en-US', segment: null, editorAlias: 'Umbraco.TextBox', value: 'English' },
            { alias: 'title', culture: 'da-DK', segment: null, editorAlias: 'Umbraco.TextBox', value: 'Dansk' },
            { alias: 'title', culture: 'en-US', segment: 'vip', editorAlias: 'Umbraco.TextBox', value: 'VIP' },
            { alias: 'theme', culture: null, segment: null, editorAlias: 'Umbraco.DropDown.Flexible', value: ['dark'] },
            { alias: 'blocks', culture: null, segment: null, editorAlias: 'Umbraco.BlockGrid', value: { layout: {} } },
            { alias: 'list', culture: null, segment: null, editorAlias: 'Umbraco.BlockList', value: { layout: {} } },
            { alias: 'body', culture: null, segment: null, editorAlias: 'Umbraco.RichText', value: { markup: '<p>Hi</p>' } },
        ],
    };

    it('keeps the invariant values and those of the culture being edited', () => {
        const payload = buildDocumentValuesPayload(source, 'en-us');

        expect(payload?.documentTypeKey).to.equal('doc-type');
        expect(payload?.values).to.deep.equal([
            { alias: 'title', culture: 'en-US', segment: null, value: 'English' },
            { alias: 'theme', culture: null, segment: null, value: ['dark'] },
        ]);
        expect(payload?.names).to.deep.equal([{ culture: 'en-US', name: 'Hello' }]);
    });

    it('leaves the editors that hold blocks out, so editing a block does not change the payload', () => {
        const payload = buildDocumentValuesPayload(source, 'da-DK');

        expect(payload?.values.map((value) => value.alias)).to.deep.equal(['title', 'theme']);
    });

    it('returns undefined until the workspace has loaded', () => {
        expect(buildDocumentValuesPayload({ documentTypeKey: 'doc-type' }, 'en-US')).to.equal(undefined);
        expect(buildDocumentValuesPayload({ values: [] }, 'en-US')).to.equal(undefined);
    });
});

describe('DocumentValuesSync', () => {
    const payload = (title: string) => ({
        documentTypeKey: 'doc-type',
        names: [],
        values: [{ alias: 'title', culture: null, segment: null, value: title }],
    });

    it('stores each distinct payload once and shares the key between previews', async () => {
        const bodies: string[] = [];
        const sync = new DocumentValuesSync(async (body) => {
            bodies.push(body);
            return `key-${bodies.length}`;
        });

        const [first, second] = await Promise.all([sync.getKey(payload('a')), sync.getKey(payload('a'))]);
        const third = await sync.getKey(payload('b'));

        expect(first).to.equal('key-1');
        expect(second).to.equal('key-1');
        expect(third).to.equal('key-2');
        expect(bodies).to.have.length(2);
    });

    it('tries again after a failed store instead of reusing the failure', async () => {
        let calls = 0;
        const sync = new DocumentValuesSync(async () => {
            calls++;
            if (calls === 1) throw new Error('offline');
            return 'key';
        });

        expect(await sync.getKey(payload('a'))).to.equal(undefined);
        expect(await sync.getKey(payload('a'))).to.equal('key');
        expect(calls).to.equal(2);
    });

    it('resolves to undefined without a payload', async () => {
        const sync = new DocumentValuesSync(async () => 'key');

        expect(await sync.getKey(undefined)).to.equal(undefined);
    });

    it('stores again once a key is forgotten, and only once for every preview that reports it', async () => {
        let calls = 0;
        const sync = new DocumentValuesSync(async () => `key-${++calls}`);
        await sync.getKey(payload('a'));

        sync.forget('key-1');
        expect(await sync.getKey(payload('a'))).to.equal('key-2');
        sync.forget('key-1');
        expect(await sync.getKey(payload('a'))).to.equal('key-2');
        expect(calls).to.equal(2);
    });

    it('remembers both payloads of a split view', async () => {
        let calls = 0;
        const sync = new DocumentValuesSync(async () => `key-${++calls}`);

        for (const title of ['english', 'dansk', 'english', 'dansk']) {
            await sync.getKey(payload(title));
        }

        expect(calls).to.equal(2);
    });

    it('does not send values the server would refuse for their size', async () => {
        let calls = 0;
        const sync = new DocumentValuesSync(async () => `key-${++calls}`);

        expect(await sync.getKey(payload('x'.repeat(MAX_DOCUMENT_VALUES_BYTES)))).to.equal(undefined);
        expect(calls).to.equal(0);
    });
});
