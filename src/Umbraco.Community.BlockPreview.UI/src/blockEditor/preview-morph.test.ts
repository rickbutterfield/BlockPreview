import { expect, fixture, defineCE } from '@open-wc/testing';
import type BlockPreviewContext from '../context/block-preview.context';
import { BlockPreviewBaseElement } from './block-preview-base.element';
import { morphPreviewMarkup } from './preview-morph';
import { BLOCK_PREVIEW_BEFORE_RENDER_EVENT, BLOCK_PREVIEW_RENDERED_EVENT } from './preview-rendered-event';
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

describe('morphPreviewMarkup edge cases', () => {
    it('does not put <html>/<head>/<body> into the preview when the markup mentions </body>', () => {
        const target = document.createElement('div');
        target.innerHTML = '<p>old</p>';
        morphPreviewMarkup(target, '<p data-x="</body>">new</p>');
        expect(target.querySelector('html, head, body')).to.equal(null);
        expect(target.querySelector('p')!.textContent).to.equal('new');
    });

    it('does not run scripts in the markup', () => {
        const target = document.createElement('div');
        document.body.append(target);
        (window as any).__previewScriptRan = false;
        morphPreviewMarkup(target, '<p>x</p><script>window.__previewScriptRan = true</script>');
        expect((window as any).__previewScriptRan).to.equal(false);
        target.remove();
    });

    it('replaces instead of morphing when ids would have to move, so nothing leaves the shadow root', () => {
        const host = document.createElement('div');
        document.body.append(host);
        const target = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));
        target.innerHTML = '<div id="a">a</div><div id="b">b</div>';
        const appended: Node[] = [];
        const observer = new MutationObserver((records) => records.forEach((r) => appended.push(...r.addedNodes)));
        observer.observe(document.documentElement, { childList: true });

        morphPreviewMarkup(target, '<div id="b">b</div><div id="a">a</div>');

        observer.takeRecords().forEach((r) => appended.push(...r.addedNodes));
        observer.disconnect();
        expect(appended.length).to.equal(0);
        expect(Array.from(target.children, (c) => c.id)).to.deep.equal(['b', 'a']);
        host.remove();
    });

    it('still morphs when the ids are unchanged', () => {
        const target = document.createElement('div');
        target.innerHTML = '<div id="a"><span>1</span></div>';
        const a = target.querySelector('#a');
        morphPreviewMarkup(target, '<div id="a"><span>2</span></div>');
        expect(target.querySelector('#a')).to.equal(a);
        expect(a!.textContent).to.equal('2');
    });
});

describe('BlockPreviewBaseElement refresh across a move', () => {
    it('runs a refresh that was pending when the block was disconnected', async () => {
        const el = await createPreview(['<p>one</p>']);
        const before = el.calls;
        const parent = el.parentElement!;

        el.content = { key: 'content', contentTypeKey: 'elementKey', value: 'edited' } as any;
        await el.updateComplete;
        el.remove();
        parent.append(el);
        await nextTick();

        expect(el.calls).to.equal(before + 1);
        await wait(PREVIEW_REFRESH_DEBOUNCE_MS + 50);
        expect(el.calls).to.equal(before + 1);
    });
});

describe('BlockPreviewBaseElement click opt-out', () => {
    it('cancels navigation for an interactive control without stopping propagation', async () => {
        const el = await createPreview(['<div data-block-preview-interactive><button class="arrow">next</button></div>']);
        let reachedHost = false;
        let prevented = false;
        el.addEventListener('click', (e) => { reachedHost = true; prevented = e.defaultPrevented; });

        el.shadowRoot!.querySelector<HTMLElement>('.arrow')!.click();

        expect(reachedHost).to.equal(true);
        expect(prevented).to.equal(true);
    });

    it('lets a preview nested in an interactive wrapper still navigate', async () => {
        const outer = await fixture<HTMLElement>('<div data-block-preview-interactive></div>');
        const el = document.createElement(previewTag) as TestPreview;
        outer.append(el);
        el.responses = ['<p class="body">child</p>'];
        await el.render_();
        await el.updateComplete;
        let prevented: boolean | undefined;
        outer.addEventListener('click', (e) => { prevented = e.defaultPrevented; e.preventDefault(); });

        el.shadowRoot!.querySelector<HTMLElement>('.body')!.click();

        expect(prevented).to.equal(false);
    });

    it('navigates an explicit preview link even inside an interactive wrapper', async () => {
        const el = await createPreview(['<div data-block-preview-interactive><a data-block-preview-link href="#x"><span class="in">go</span></a></div>']);
        const pushState = window.history.pushState;
        const pushed: unknown[] = [];
        window.history.pushState = (_d: unknown, _t: string, url?: string | URL | null) => { pushed.push(url); };

        try {
            el.shadowRoot!.querySelector<HTMLElement>('.in')!.click();
        } finally {
            window.history.pushState = pushState;
        }

        expect(pushed).to.deep.equal(['/edit']);
    });
});

describe('BlockPreviewBaseElement render events', () => {
    function record(el: HTMLElement) {
        const log: string[] = [];
        el.addEventListener(BLOCK_PREVIEW_BEFORE_RENDER_EVENT, () => log.push('before'));
        el.addEventListener(BLOCK_PREVIEW_RENDERED_EVENT, () => log.push('rendered'));
        return log;
    }

    it('fires beforerender, then rendered, when a refresh changes the markup', async () => {
        const el = await createPreview(['<p>one</p>', '<p>two</p>']);
        const log = record(el);

        await el.render_();
        await el.updateComplete;

        expect(log).to.deep.equal(['before', 'rendered']);
    });

    it('fires only rendered, not beforerender, on the first render', async () => {
        const el = await fixture<TestPreview>(`<${previewTag}></${previewTag}>`);
        const log = record(el);
        el.responses = ['<p>one</p>'];

        await el.render_();
        await el.updateComplete;

        expect(log).to.deep.equal(['rendered']);
    });

    it('fires nothing when a refresh returns the same markup', async () => {
        const el = await createPreview(['<p>one</p>', '<p>one</p>']);
        const log = record(el);

        await el.render_();
        await el.updateComplete;

        expect(log).to.deep.equal([]);
    });
});
