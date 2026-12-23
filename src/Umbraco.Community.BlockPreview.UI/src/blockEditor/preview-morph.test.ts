import { expect, fixture, defineCE } from '@open-wc/testing';
import type BlockPreviewContext from '../context/block-preview.context';
import { BlockPreviewBaseElement } from './block-preview-base.element';
import { sanitizePreviewMarkup } from './preview-markup-sanitizer';
import { morphPreviewMarkup } from './preview-morph';
import { BLOCK_PREVIEW_BEFORE_RENDER_EVENT, BLOCK_PREVIEW_RENDERED_EVENT } from './preview-rendered-event';
import type { BlockPreviewEvent, BlockPreviewEventDetail } from './preview-rendered-event';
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

    it('keeps the attributes an area sets on itself, but still updates the server\'s (issue #174)', () => {
        const target = document.createElement('div');
        target.innerHTML = '<umb-block-grid-entries area-key="one" class="old"></umb-block-grid-entries>';
        const area = target.querySelector('umb-block-grid-entries')!;
        area.setAttribute('data-area-col-span', '6');
        area.setAttribute('style', '--umb-block-grid--grid-columns: 6;');
        area.setAttribute('pristine', '');

        morphPreviewMarkup(target, '<umb-block-grid-entries area-key="two" class="new"></umb-block-grid-entries>');

        expect(target.querySelector('umb-block-grid-entries')).to.equal(area);
        expect(area.getAttribute('data-area-col-span')).to.equal('6');
        expect(area.getAttribute('style')).to.equal('--umb-block-grid--grid-columns: 6;');
        expect(area.hasAttribute('pristine')).to.be.true;
        expect(area.className).to.equal('new');
        expect(area.getAttribute('area-key')).to.equal('two');
    });
});

class TestPreview extends BlockPreviewBaseElement<BlockContext> {
    public calls = 0;
    public responses: string[] = [];

    public sheets: string[] = [];
    public fail = false;
    public set editPath(path: string) { this._blockContext.workspaceEditContentPath = path; }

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
            getOrCreateStylesheet: async () => new CSSStyleSheet(),
            getUnique: () => 'doc',
            getDocumentTypeUnique: () => 'docType',
        } as unknown as BlockPreviewContext;
    }

    protected setupContextObservers() {}
    protected observeBlockValue() {}
    protected async fetchStylesheets() {
        return this.sheets;
    }
    protected async callPreviewApi() {
        const data = this.responses[this.calls] ?? this.responses[this.responses.length - 1];
        this.calls++;
        return this.fail ? { error: new Error('failed') } : { data };
    }

    public loadSheets() {
        return this.fetchAndLoadStylesheets();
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

    it('replaces instead of morphing when an id\'d element\'s wrapper changes tag', () => {
        const host = document.createElement('div');
        document.body.append(host);
        const target = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));
        target.innerHTML = '<section><div id="a">a</div></section>';
        const appended: Node[] = [];
        const observer = new MutationObserver((records) => records.forEach((r) => appended.push(...r.addedNodes)));
        observer.observe(document.documentElement, { childList: true });

        morphPreviewMarkup(target, '<article><div id="a">a</div></article>');

        observer.takeRecords().forEach((r) => appended.push(...r.addedNodes));
        observer.disconnect();
        expect(appended.length).to.equal(0);
        expect(target.querySelector('article > #a')).to.not.equal(null);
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

describe('sanitised previews being morphed', () => {
    it('sanitises both the first render and a refresh', async () => {
        const el = await createPreview([
            '<p onclick="alert(1)">one</p><umb-app></umb-app>',
            '<p onclick="alert(2)">two</p><umb-app></umb-app>',
        ]);
        const anchor = anchorOf(el);

        for (const text of ['one', 'two']) {
            expect(anchor.querySelector('p')!.textContent).to.equal(text);
            expect(anchor.querySelector('[onclick], umb-app')).to.equal(null);
            await el.render_();
            await el.updateComplete;
        }
    });

    it('leaves interactive components as the server sent them', () => {
        const markup = '<div data-block-preview-interactive=""><button type="button">Next</button><input type="checkbox" id="box"><label for="box">Tick</label>' +
            '<details><summary>More</summary>text</details><select><option>a</option></select><textarea></textarea><a href="javascript:;">2</a>' +
            '<a href="javascript:;" data-block-preview-link="true">Edit</a></div><button disabled="disabled">Buy</button>';
        expect(sanitizePreviewMarkup(markup)).to.equal(markup);
    });

    const YOUTUBE = '<iframe src="https://www.youtube.com/embed/abc"></iframe>';
    const OTHER = '<iframe src="https://example.com/"></iframe>';

    /** Morphs `from` into `to` and reports what happened to the first frame. */
    function swap(from: string, to: string) {
        const target = document.createElement('div');
        document.body.append(target);
        try {
            target.innerHTML = sanitizePreviewMarkup(from);
            const frame = target.querySelector('iframe')!;
            const page = frame.contentWindow;
            morphPreviewMarkup(target, sanitizePreviewMarkup(to));
            return { html: target.innerHTML, expected: sanitizePreviewMarkup(to), frame, page, samePage: frame.contentWindow === page };
        } finally {
            target.remove();
        }
    }

    // The page in a frame keeps running until the next one has loaded, so it must never see the new sandbox,
    // and the next one must never load with the old sandbox.
    for (const [name, from, to] of [
        ['a trusted embed is replaced by another site', YOUTUBE, OTHER],
        ['another site is replaced by a trusted embed', OTHER, YOUTUBE],
        ['another site is deleted and a trusted embed follows it', `${OTHER}${YOUTUBE}`, YOUTUBE],
        ['only the sandbox changes', YOUTUBE, YOUTUBE.replace('></', ' sandbox="allow-scripts"></')],
        ['frames sit between other elements', `<p>a</p>${OTHER}<p>b</p>`, `<p>a</p>${YOUTUBE}<p>c</p>`],
    ]) {
        it(`starts a new page when ${name}`, () => {
            const { html, expected, samePage } = swap(from, to);
            expect(html).to.equal(expected);
            expect(samePage).to.equal(false);
        });
    }

    it('keeps the running page when its frame has not changed', () => {
        const { samePage } = swap(`${YOUTUBE}<p>one</p>`, `${YOUTUBE}<p>two</p>`);
        expect(samePage).to.equal(true);
    });
});

describe('BlockPreviewBaseElement click opt-out', () => {
    /**
     * Clicks an element and reports what Umbraco's router would do: it listens on window, takes the
     * first anchor in the composed path and navigates to it, whether or not the default was prevented.
     */
    function clickAndRoute(target: HTMLElement): string | null {
        let href: string | null = null;
        const router = (e: Event) => {
            const anchor = e.composedPath().find((x) => x instanceof HTMLAnchorElement) as HTMLAnchorElement | undefined;
            href = anchor?.getAttribute('href') ?? null;
            e.preventDefault();
        };
        window.addEventListener('click', router);
        try {
            target.click();
        } finally {
            window.removeEventListener('click', router);
        }
        return href;
    }

    const interactive = (inner: string) => [`<div data-block-preview-interactive>${inner}</div>`];

    it('opens the block editor for a click outside an interactive component', async () => {
        const el = await createPreview(['<p class="body">text</p>']);

        expect(clickAndRoute(el.shadowRoot!.querySelector('.body')!)).to.equal('/edit');
    });

    it('runs an interactive control without opening the block editor', async () => {
        const el = await createPreview(interactive('<button class="arrow">next</button>'));
        const arrow = el.shadowRoot!.querySelector<HTMLElement>('.arrow')!;
        let handled = false;
        let click: Event | undefined;
        arrow.addEventListener('click', (e) => { handled = true; click = e; });

        expect(clickAndRoute(arrow)).to.equal(null);
        expect(handled).to.equal(true);
        expect(click!.defaultPrevented).to.equal(true);
    });

    it('leaves native controls in an interactive component working', async () => {
        const el = await createPreview(interactive(
            '<details><summary>more</summary>text</details><input type="checkbox" id="box"><label for="box">tick</label>'));
        const root = el.shadowRoot!;

        expect(clickAndRoute(root.querySelector('summary')!)).to.equal(null);
        expect(root.querySelector('details')!.open).to.equal(true);
        expect(clickAndRoute(root.querySelector('input')!)).to.equal(null);
        expect(root.querySelector('input')!.checked).to.equal(true);
        expect(clickAndRoute(root.querySelector('label')!)).to.equal(null);
        expect(root.querySelector('input')!.checked).to.equal(false);
    });

    it('cancels the click on a text field, which would otherwise follow the anchor', async () => {
        const el = await createPreview(interactive('<textarea></textarea><select></select><input>'));

        for (const field of el.shadowRoot!.querySelectorAll<HTMLElement>('textarea, select, input')) {
            let click: Event | undefined;
            field.addEventListener('click', (e) => { click = e; });
            expect(clickAndRoute(field)).to.equal(null);
            expect(click!.defaultPrevented, field.tagName).to.equal(true);
        }
    });

    it('looks at the innermost control when controls are wrapped in one another', async () => {
        const el = await createPreview(interactive(
            '<label class="text">Email <input type="email"></label>' +
            '<label class="tick">Agree <input type="checkbox"></label>' +
            '<label class="empty">Nothing</label>' +
            '<details><summary><button>Buy</button></summary></details>'));
        const root = el.shadowRoot!;
        const prevented = (selector: string) => {
            const events: Event[] = [];
            const listen = (e: Event) => events.push(e);
            root.addEventListener('click', listen, true);
            clickAndRoute(root.querySelector(selector)!);
            root.removeEventListener('click', listen, true);
            return events.map((e) => e.defaultPrevented);
        };

        expect(prevented('.text input'), 'field').to.deep.equal([true]);
        expect(prevented('.text'), 'label, then its field').to.deep.equal([false, true]);
        expect(prevented('.empty'), 'label without a control').to.deep.equal([true]);
        expect(prevented('summary button'), 'button in a summary').to.deep.equal([true]);
        clickAndRoute(root.querySelector('.tick')!);
        expect(root.querySelector<HTMLInputElement>('.tick input')!.checked).to.equal(true);
    });

    it('accepts the second mouse click a label sends to its checkbox', async () => {
        const el = await createPreview(interactive('<input type="checkbox">'));
        const box = el.shadowRoot!.querySelector('input')!;

        box.dispatchEvent(new PointerEvent('click', { pointerType: 'mouse', bubbles: true, composed: true, cancelable: true }));

        expect(box.checked).to.equal(true);
    });

    it('runs a link in an interactive component without opening the block editor', async () => {
        // As the server cleaner leaves it.
        const el = await createPreview(interactive('<a href="javascript:;" class="next">next</a>'));
        const pushState = window.history.pushState;
        let pushed = false;
        window.history.pushState = () => { pushed = true; };

        try {
            expect(clickAndRoute(el.shadowRoot!.querySelector('.next')!)).to.equal(null);
        } finally {
            window.history.pushState = pushState;
        }

        expect(pushed).to.equal(false);
    });

    it('leaves the buttons of an area in an interactive wrapper to the router', async () => {
        const el = await createPreview(interactive('<umb-block-grid-entries><a href="/create" class="create">Add</a></umb-block-grid-entries>'));

        expect(clickAndRoute(el.shadowRoot!.querySelector('.create')!)).to.equal('/create');
    });

    it('never submits a form in an interactive component', async () => {
        const el = await createPreview(interactive('<form action="/elsewhere"><button>Send</button></form>'));
        const form = el.shadowRoot!.querySelector('form')!;
        let submit: Event | undefined;
        form.addEventListener('submit', (e) => { submit = e; });

        clickAndRoute(form.querySelector('button')!);

        // The click's own default is cancelled, so submit the way Enter in a text field does.
        form.requestSubmit();
        expect(submit!.defaultPrevented).to.equal(true);
    });

    it('lets a preview nested in an interactive wrapper still open its own editor', async () => {
        const outer = await createPreview(interactive('<div class="area"></div>'));
        const child = document.createElement(previewTag) as TestPreview;
        child.editPath = '/edit-child';
        outer.shadowRoot!.querySelector('.area')!.append(child);
        child.responses = ['<p class="body">child</p>'];
        await child.render_();
        await child.updateComplete;

        expect(clickAndRoute(child.shadowRoot!.querySelector('.body')!)).to.equal('/edit-child');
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

    it('describes the block in the event detail', async () => {
        const el = await createPreview(['<p>one</p>', '<p>two</p>']);
        el.contentKey = 'block-key';
        let detail: BlockPreviewEventDetail | undefined;
        el.addEventListener(BLOCK_PREVIEW_RENDERED_EVENT, (e) => { detail = (e as BlockPreviewEvent).detail; });

        await el.render_();
        await el.updateComplete;

        expect(detail).to.deep.equal({
            root: el.shadowRoot!.querySelector('a.block-preview-edit'),
            contentKey: 'block-key',
            contentElementTypeAlias: 'element',
            blockEditorAlias: 'blocks',
            documentKey: 'doc',
        });
    });

    it('fires beforerender while the preview is still on the page when an error replaces it', async () => {
        const el = await createPreview(['<p class="one">one</p>']);
        const log = record(el);
        let stillThere = false;
        el.addEventListener(BLOCK_PREVIEW_BEFORE_RENDER_EVENT, (e) => {
            stillThere = !!(e as BlockPreviewEvent).detail.root.querySelector('.one')?.isConnected;
        });

        el.fail = true;
        await el.render_();
        await el.updateComplete;

        expect(el.shadowRoot!.querySelector('[role="alert"]')).to.exist;
        expect(log).to.deep.equal(['before']);
        expect(stillThere).to.equal(true);

        el.fail = false;
        await el.render_();
        await el.updateComplete;

        expect(log).to.deep.equal(['before', 'rendered']);
    });

    it('fires beforerender when a refresh returns no markup', async () => {
        const el = await createPreview(['<p>one</p>', '']);
        const log = record(el);

        await el.render_();
        await el.updateComplete;

        expect(log).to.deep.equal(['before']);
    });

    it('fires the pair once when stylesheets load after the preview', async () => {
        const el = await createPreview(['<p>one</p>']);
        const log = record(el);
        el.sheets = ['/a.css'];

        await Promise.all([el.loadSheets(), el.loadSheets()]);

        expect(log).to.deep.equal(['before', 'rendered']);
        expect(el.shadowRoot!.adoptedStyleSheets.filter((sheet) => sheet.cssRules.length === 0)).to.have.length(1);
    });

    it('fires the pair once, with the preview on the page, when the block is moved', async () => {
        const el = await createPreview(['<p>one</p>']);
        const log = record(el);
        const parent = el.parentElement!;
        const connected: boolean[] = [];
        el.addEventListener(BLOCK_PREVIEW_RENDERED_EVENT, (e) => connected.push((e as BlockPreviewEvent).detail.root.isConnected));

        // A sort can move the element more than once before it settles.
        for (let i = 0; i < 2; i++) {
            el.remove();
            parent.append(el);
        }
        await nextTick();

        expect(log).to.deep.equal(['before', 'rendered']);
        expect(connected).to.deep.equal([true]);
        expect(el.calls).to.equal(1);
    });

    it('announces a move, then the refresh that was waiting when it happened', async () => {
        const el = await createPreview(['<p>one</p>', '<p>two</p>']);
        const log = record(el);
        el.content = { key: 'content', contentTypeKey: 'elementKey', value: 1 } as any;
        await el.updateComplete;

        const parent = el.parentElement!;
        el.remove();
        parent.append(el);
        await wait(20);
        await el.updateComplete;

        expect(el.shadowRoot!.querySelector('p')!.textContent).to.equal('two');
        expect(log).to.deep.equal(['before', 'rendered', 'before', 'rendered']);
    });

    it('fires nothing when the block is removed, or moved before it has a preview', async () => {
        const el = await createPreview(['<p>one</p>']);
        const log = record(el);
        const parent = el.parentElement!;
        el.remove();
        parent.append(el);
        el.remove();
        await nextTick();
        expect(log).to.deep.equal([]);

        const empty = await fixture<TestPreview>(`<${previewTag}></${previewTag}>`);
        const emptyLog = record(empty);
        const emptyParent = empty.parentElement!;
        empty.remove();
        emptyParent.append(empty);
        await nextTick();
        expect(emptyLog).to.deep.equal([]);
    });
});
