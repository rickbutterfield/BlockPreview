import { expect, type Locator, type Page } from "@playwright/test";
import { ConstantHelper } from "@umbraco-cms/acceptance-test-helpers";
import { test } from "../../../lib/index";

/**
 * Regression coverage for #174: blocks in an area rendered with the single-area helper
 * (`GetPreviewBlockGridItemAreaHtmlAsync`) had no resize handle.
 *
 * The first section on the page holds a card in a 12-column area. The card can span 3 or 6 columns.
 */
const PAGE = 'Nested Block Grid Test';
const SECTION_KEY = '278edacc-89e3-4d99-afec-6731735238c9';
const CARD_TITLE = 'Card Test';

test("A block in an area can be resized, and still can after the preview refreshes", async ({ umbracoUi, page }) => {
  // Number each of the section's previews, so that every refresh has new markup to patch into the page.
  let renders = 0;
  await page.route('**/block-preview/api/v1/preview/grid?*', async (route) => {
    if (!route.request().url().includes(`contentUdi=${SECTION_KEY}`)) return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, json: `${await response.json()}<i data-render="${++renders}"></i>` });
  });
  const lastRender = page.locator('i[data-render]');

  await umbracoUi.goToBackOffice();
  await umbracoUi.content.goToSection(ConstantHelper.sections.content);
  await umbracoUi.content.openContentCaretButtonForName('Home');
  await umbracoUi.content.goToContentWithName(PAGE);

  // The section and its area contain the card's text too, so the innermost match is last.
  const card = page.locator('umb-block-grid-entry').filter({ hasText: CARD_TITLE }).last();
  const area = page.locator('umb-block-grid-entries[area-key]').filter({ hasText: CARD_TITLE }).last();
  await expect(card).toHaveAttribute('data-col-span', '6', { timeout: 20000 });
  const areaWidth = (await area.boundingBox())!.width;

  for (const columns of [3, 6]) {
    await resize(page, card, area, columns);
    await expect(card).toHaveAttribute('data-col-span', `${columns}`);

    // Views can read the page's name, so changing it refreshes every preview.
    const rendersBefore = renders;
    await umbracoUi.content.enterContentName(`${PAGE} ${columns}`);
    await expect.poll(async () => Number(await lastRender.getAttribute('data-render'))).toBeGreaterThan(rendersBefore);
    expect((await area.boundingBox())!.width).toBe(areaWidth);
    await expect(area).toHaveAttribute('pristine');
  }

  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

/** Drags a block's resize handle until the block covers the given number of its area's 12 columns. */
async function resize(page: Page, block: Locator, area: Locator, columns: number) {
  const handle = block.locator('umb-block-scale-handler button');
  await expect(handle).toBeAttached();
  await handle.scrollIntoViewIfNeeded();
  const from = (await handle.boundingBox())!;
  const { x, width } = (await area.boundingBox())!;
  const y = from.y + from.height / 2;

  await page.mouse.move(from.x + from.width / 2, y, { steps: 5 });
  await page.mouse.down();
  await page.mouse.move(x + (width * columns) / 12, y, { steps: 15 });
  await page.mouse.up();
}
