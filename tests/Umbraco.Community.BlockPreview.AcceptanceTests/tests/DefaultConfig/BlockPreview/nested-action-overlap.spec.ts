import { expect, type Page } from "@playwright/test";
import { ConstantHelper } from "@umbraco-cms/acceptance-test-helpers";
import { test } from "../../../lib/index";

/**
 * Regression coverage for #332: when a nested block sits flush with the top of its layout
 * block, both blocks' action bars are pinned to the same corner. The layout's bar used to
 * cover the nested block's, so the nested block's buttons couldn't be clicked.
 *
 * The content keys are fixed by the test site's uSync data. "Flush Nested Block Test" has one
 * section with its padding removed, holding two cards side by side: the right card's bar sits
 * in the same corner as the section's, and the left card's is clear of it.
 */
const FLUSH_PAGE = 'Flush Nested Block Test';
const SECTION_KEY = 'be8daa9f-90e9-47fc-bd07-34054b650a82';
const LEFT_CARD_KEY = '87eec436-e5a9-4907-9670-816304701484';
const RIGHT_CARD_KEY = 'ca55f454-be1f-4477-ad6b-7ab721d8c8a5';

/** The same kind of section with its normal padding, which keeps the two bars apart. */
const PADDED_PAGE = 'Nested Block Grid Test';
const PADDED_SECTION_KEY = '51016377-d515-4b7d-81f9-ee5d37b940f7';
const PADDED_NESTED_KEY = '6514a4a3-6a1e-41a9-a767-eeed015d2297';

type Point = { x: number; y: number };
type Bar = Point & { left: number; right: number };

/**
 * Returns the centre and edges of a block's action bar. Throws until the block's preview and its
 * buttons have rendered: the page keeps moving until then, so a position read earlier is wrong.
 */
async function getActionBar(page: Page, contentKey: string, scrollIntoView = false): Promise<Bar> {
  return page.evaluate(([key, scroll]) => {
    const find = (root: Document | ShadowRoot, matches: (el: Element) => boolean): Element | undefined => {
      for (const el of root.querySelectorAll('*')) {
        if (matches(el)) return el;
        const nested = el.shadowRoot && find(el.shadowRoot, matches);
        if (nested) return nested;
      }
      return undefined;
    };
    const entry = find(document, (el) => el.localName === 'umb-block-grid-entry' && (el as any).contentKey === key);
    const preview = entry?.shadowRoot && find(entry.shadowRoot, (el) => el.matches('a.block-preview-edit'));
    if (!preview?.childElementCount || [...preview.querySelectorAll('img')].some((img) => !img.complete)) {
      throw new Error(`No preview rendered for block ${key}`);
    }

    if (scroll) entry!.scrollIntoView({ block: 'center' });
    const bar = entry!.shadowRoot!.querySelector('#actions, uui-action-bar');
    const { left, right, top, width, height } = bar?.getBoundingClientRect() ?? new DOMRect();
    if (!width) throw new Error(`No action bar rendered for block ${key}`);
    return { left, right, x: left + width / 2, y: top + height / 2 };
  }, [contentKey, scrollIntoView] as const);
}

/** Returns the innermost block at a point, and whether the point is on that block's own action bar. */
async function blockAt(page: Page, { x, y }: Point): Promise<{ key?: string; onActionBar: boolean }> {
  return page.evaluate(([px, py]) => {
    let el = document.elementFromPoint(px, py);
    while (el?.shadowRoot) {
      const inner = el.shadowRoot.elementFromPoint(px, py);
      if (!inner || inner === el) break;
      el = inner;
    }

    let onActionBar = false;
    for (let node: Node | null | undefined = el; node; node = node instanceof ShadowRoot ? node.host : node.parentNode) {
      if (!(node instanceof Element)) continue;
      onActionBar ||= node.matches('#actions, uui-action-bar');
      if (node.localName === 'umb-block-grid-entry') return { key: (node as any).contentKey, onActionBar };
    }
    return { onActionBar };
  }, [x, y]);
}

test.describe("Nested block action bars", () => {
  test.beforeEach(async ({ umbracoUi }) => {
    await umbracoUi.goToBackOffice();
    await umbracoUi.content.goToSection(ConstantHelper.sections.content);
    await umbracoUi.content.openContentCaretButtonForName('Home');
  });

  /** Waits for the blocks' previews and buttons to render, then scrolls the last block into view. */
  async function waitForActionBars(page: Page, ...keys: string[]) {
    for (const key of keys) {
      await expect(() => getActionBar(page, key, true)).toPass({ timeout: 20000 });
    }
  }

  /** Moves the pointer from wherever it is onto a block's preview, clear of every action bar. */
  async function hoverBlock(page: Page, key: string) {
    const bar = await getActionBar(page, key);
    const target = { x: bar.x, y: bar.y + 80 };
    await page.mouse.move(target.x, target.y, { steps: 5 });
    expect(await blockAt(page, target)).toEqual({ key, onActionBar: false });
  }

  async function expectBothBarsReachable(page: Page) {
    const card = await getActionBar(page, RIGHT_CARD_KEY);
    await expect.poll(() => blockAt(page, card)).toEqual({ key: RIGHT_CARD_KEY, onActionBar: true });

    const section = await getActionBar(page, SECTION_KEY);
    expect(section.right).toBeLessThan(card.left);

    // The section's bar must not jump back while the pointer travels to it.
    await page.mouse.move(card.x, card.y, { steps: 5 });
    await page.mouse.move(section.x, section.y, { steps: 20 });
    expect(await blockAt(page, section)).toEqual({ key: SECTION_KEY, onActionBar: true });
  }

  test.describe("when a nested block is flush with its section", () => {
    test.beforeEach(async ({ umbracoUi, page }) => {
      await umbracoUi.content.goToContentWithName(FLUSH_PAGE);
      await waitForActionBars(page, SECTION_KEY, LEFT_CARD_KEY, RIGHT_CARD_KEY);
    });

    test("both bars can be reached when the pointer comes from outside the section", async ({ page }) => {
      await hoverBlock(page, RIGHT_CARD_KEY);

      await expectBothBarsReachable(page);
    });

    test("both bars can be reached when the pointer comes from the section's own bar", async ({ page }) => {
      const section = await getActionBar(page, SECTION_KEY);
      await page.mouse.move(section.x, section.y);
      expect(await blockAt(page, section)).toEqual({ key: SECTION_KEY, onActionBar: true });

      await hoverBlock(page, RIGHT_CARD_KEY);

      await expectBothBarsReachable(page);
    });

    test("both bars can be reached when the pointer comes from the card next to it", async ({ page }) => {
      const before = await getActionBar(page, SECTION_KEY);
      await hoverBlock(page, LEFT_CARD_KEY);
      expect((await getActionBar(page, SECTION_KEY)).right).toBe(before.right);

      await hoverBlock(page, RIGHT_CARD_KEY);

      await expectBothBarsReachable(page);
    });
  });

  test("bars that don't overlap stay where they are", async ({ umbracoUi, page }) => {
    await umbracoUi.content.goToContentWithName(PADDED_PAGE);
    await waitForActionBars(page, PADDED_SECTION_KEY, PADDED_NESTED_KEY);
    const before = await getActionBar(page, PADDED_SECTION_KEY);

    await hoverBlock(page, PADDED_NESTED_KEY);

    expect((await getActionBar(page, PADDED_SECTION_KEY)).right).toBe(before.right);
  });
});
