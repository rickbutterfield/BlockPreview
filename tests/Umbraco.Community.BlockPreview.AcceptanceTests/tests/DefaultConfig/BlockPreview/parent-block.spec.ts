import { expect, type Page } from "@playwright/test";
import { ConstantHelper } from "@umbraco-cms/acceptance-test-helpers";
import { test } from "../../../lib/index";

/**
 * Coverage for #208: a nested block's view can read the block it sits in, and the area it's in.
 *
 * The headline's view takes its section's background and contrast colors, and writes its area's alias to `data-area`.
 */
const headline = (page: Page, text: string) => page.locator('block-grid-preview h2', { hasText: text });

// This section has no preview of its own, and also holds a grid of its own.
test("A block in an area reads its section, but one in the section's own grid doesn't", async ({ umbracoUi, page }) => {
  await umbracoUi.goToBackOffice();
  await umbracoUi.content.goToSection(ConstantHelper.sections.content);
  await umbracoUi.content.openContentCaretButtonForName('Home');
  await umbracoUi.content.goToContentWithName('Inline Section Test');

  for (const [text, area] of [['Left Area Headline', 'left'], ['Right Area Headline', 'right']]) {
    await expect(headline(page, text)).toHaveCSS('background-color', 'rgb(17, 54, 53)', { timeout: 20000 });
    await expect(headline(page, text)).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(headline(page, text)).toHaveAttribute('data-area', area);
  }

  await expect(headline(page, 'Own Grid Headline')).toHaveAttribute('data-area', '');
  await expect(headline(page, 'Own Grid Headline')).not.toHaveAttribute('style');
});

test("Changing a section's settings refreshes the blocks in it, and no others", async ({ umbracoUi, page }) => {
  const IN_SECTION = 'Conserve our natural resources';
  const IN_OTHER_SECTION = 'A bright future for renewable energy';

  await umbracoUi.goToBackOffice();
  await umbracoUi.content.goToSection(ConstantHelper.sections.content);
  await umbracoUi.content.openContentCaretButtonForName('Home');
  await umbracoUi.content.goToContentWithName('Services');
  await expect(headline(page, IN_SECTION)).toHaveCSS('background-color', 'rgb(201, 121, 144)', { timeout: 20000 });
  await expect(headline(page, IN_OTHER_SECTION)).toBeVisible();
  await page.waitForLoadState('networkidle');

  const previewed: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.endsWith('/preview/grid')) previewed.push(url.searchParams.get('contentUdi')!);
  });

  const section = page.locator('umb-block-grid-entry').filter({ has: headline(page, IN_SECTION) }).first();
  await section.hover({ position: { x: 5, y: 5 } });
  await section.locator('uui-button[label="Settings"]').last().click();
  const modal = page.locator('umb-block-workspace-editor');
  await modal.locator('umb-property').filter({ hasText: 'Background color' }).locator('uui-color-swatch').last().click();
  await modal.getByRole('button', { name: 'Update' }).click();

  // The last swatch.
  await expect(headline(page, IN_SECTION)).toHaveCSS('background-color', 'rgb(17, 54, 53)');
  await page.waitForLoadState('networkidle');
  // One request each for the section and the four blocks in it.
  expect(previewed.sort()).toEqual([
    '14868939-c7f3-496f-90fd-a4f7bfe1ed97',
    '2cfc1834-9771-4d27-a938-ea4f369e8aa8',
    '6a19709c-1833-4c93-a4e2-a515d8e8ff4a',
    '7a66fc6c-7a79-4e4c-8049-f68f95f0e3eb',
    'aa4fceaf-4791-48b7-81ea-ae21d68978b0',
  ]);
});

test("A block dragged to another area reads that area", async ({ umbracoUi, page }) => {
  await umbracoUi.goToBackOffice();
  await umbracoUi.content.goToSection(ConstantHelper.sections.content);
  await umbracoUi.content.openContentCaretButtonForName('Home');
  await umbracoUi.content.goToContentWithName('Inline Section Test');
  await expect(headline(page, 'Left Area Headline')).toHaveAttribute('data-area', 'left', { timeout: 20000 });
  await expect(headline(page, 'Right Area Headline')).toBeVisible();

  // Umbraco works out the new position while the block moves, so move in steps and stop over the target.
  const from = (await headline(page, 'Left Area Headline').boundingBox())!;
  const to = (await headline(page, 'Right Area Headline').boundingBox())!;
  await page.mouse.move(from.x + 30, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 60, to.y + to.height / 2, { steps: 20 });
  await page.waitForTimeout(400);
  await page.mouse.move(to.x + 70, to.y + to.height * 0.9, { steps: 10 });
  await page.mouse.up();

  await expect(headline(page, 'Left Area Headline')).toHaveAttribute('data-area', 'right');
});
