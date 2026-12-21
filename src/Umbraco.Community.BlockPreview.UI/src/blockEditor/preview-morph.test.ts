import { expect, fixture, defineCE } from '@open-wc/testing';
import type BlockPreviewContext from '../context/block-preview.context';
import { BlockPreviewBaseElement } from './block-preview-base.element';
import { morphPreviewMarkup } from './preview-morph';
import { PREVIEW_REFRESH_DEBOUNCE_MS } from './render-scheduler';
import type { BlockContext } from './types';

/**
 * Preview refreshes patch the new markup into the existing DOM (Idiomorph) instead of
 * replacing it, and content edits are debounced. These tests pin both behaviours.
 */

describe('morphPreviewMarkup', () => {
    it('keeps unchanged nodes and patches the ones that changed', () => {
        const target = document.createElement('div');
        target.innerHTML = '<section><h2>Old title</h2><div class="carousel">slides</div></section>';
        const carousel = target.querySelector('.carousel')!;
        const heading = target.querySelector('h2')!;

        morphPreviewMarkup(target, '<section><h2>New title</h2><div class="carousel">slides</div></section>');

        expect(target.querySelector('.carousel')).to.equal(carousel);
        expect(target.querySelector('h2')).to.equal(heading);
        expect(heading.textContent).to.equal('New title');
    });

    it('keeps a nested area element (and whatever it already rendered) across a refresh', () => {
        const target = document.createElement('div');
        target.innerHTML = '<div class="grid"><p>a</p><umb-test-area area-key="one"></umb-test-area></div>';
        const area = target.querySelector('umb-test-area')!;
        const shadow = area.attachShadow({ mode: 'open' });
        shadow.innerHTML = '<span>child preview</span>';

        morphPreviewMarkup(target, '<div class="grid"><p>b</p><umb-test-area area-key="one"></umb-test-area></div>');

        expect(target.querySelector('umb-test-area')).to.equal(area);
        expect(area.shadowRoot!.innerHTML).to.equal('<span>child preview</span>');
        expect(target.querySelector('p')!.textContent).to.equal('b');
    });
});

class TestPreview extends BlockPreviewBaseElement<BlockContext> {
    public calls = 0;
    public responses: string[] = [];

    protected _blockContext: BlockContext = {
        unique: 'doc',
        documentTypeUnique: 'docType',
        contentUdi: 'content',
        settingsUdi: '',
        blockEditorAlias: 'blocks',
        culture: '',
        workspaceEditContentPath: '/edit',
        contentElementTypeAlias: 'element',
        contentElementTypeKey: 'elementKey',
        blockIndex: 0,
    };

    constructor() {
        super();
        this._blockPreviewContext = {
            requestQueue: { enqueue: <T>(fn: () => Promise<T>) => fn() },
            getUnique: () => 'doc',
            getDocumentTypeUnique: () => 'docType',
        } as unknown as BlockPreviewContext;
    }

    protected setupContextObservers() {}
    protected observeBlockValue() {}
    protected async fetchStylesheets() {
        return [];
    }
    protected async callPreviewApi() {
        const data = this.responses[this.calls] ?? this.responses[this.responses.length - 1];
        this.calls++;
        return { data };
    }

    public render_() {
        return this.renderBlockPreview();
    }
    public get markup() {
        return this._htmlMarkup;
    }
}
const previewTag = defineCE(TestPreview);

const nextTick = () => new Promise((r) => setTimeout(r, 0));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function createPreview(responses: string[]) {
    const el = await fixture<TestPreview>(`<${previewTag}></${previewTag}>`);
    el.responses = responses;
    await el.render_();
    await el.updateComplete;
    return el;
}

function anchorOf(el: TestPreview) {
    return el.shadowRoot!.querySelector('a.block-preview-edit')!;
}

describe('BlockPreviewBaseElement refresh', () => {
    it('morphs a refresh into the existing anchor rather than rebuilding it', async () => {
        const el = await createPreview(['<div class="keep"><p>one</p></div>', '<div class="keep"><p>two</p></div>']);
        const anchor = anchorOf(el);
        const keep = anchor.querySelector('.keep')!;
        expect(keep.textContent).to.equal('one');

        await el.render_();
        await el.updateComplete;

        expect(anchorOf(el)).to.equal(anchor);
        expect(anchor.querySelector('.keep')).to.equal(keep);
        expect(keep.textContent).to.equal('two');
    });

    it('keeps the current preview on screen while a refresh is loading', async () => {
        const el = await createPreview(['<p>one</p>']);
        let release!: () => void;
        el.responses = ['<p>one</p>'];
        const original = (el as any).callPreviewApi.bind(el);
        (el as any).callPreviewApi = async () => {
            await new Promise<void>((r) => (release = r));
            return original();
        };

        const pending = el.render_();
        await el.updateComplete;

        expect(el.shadowRoot!.querySelector('uui-loader')).to.equal(null);
        expect(anchorOf(el).getAttribute('aria-busy')).to.equal('true');

        release();
        await pending;
        await el.updateComplete;
        expect(anchorOf(el).getAttribute('aria-busy')).to.equal('false');
    });

    it('debounces content changes once a preview is showing', async () => {
        const el = await createPreview(['<p>one</p>']);
        const before = el.calls;

        for (let i = 0; i < 5; i++) {
            el.content = { key: 'content', contentTypeKey: 'elementKey', value: i } as any;
            await el.updateComplete;
            await nextTick();
        }
        expect(el.calls).to.equal(before);

        await wait(PREVIEW_REFRESH_DEBOUNCE_MS + 50);
        expect(el.calls).to.equal(before + 1);
    });
});
