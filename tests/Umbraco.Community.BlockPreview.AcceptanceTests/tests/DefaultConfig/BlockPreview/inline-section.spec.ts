import { expect } from "@playwright/test";
import { ConstantHelper } from "@umbraco-cms/acceptance-test-helpers";
import { test } from "../../../lib/index";

/**
 * Regression coverage for #151: blocks in the areas of a block with inline editing on showed an
 * error instead of a preview, because they were looked up on that block's type and not the page's.
 *
 * The page has one such block. It has a headline in each of its two areas, which belong to the
 * page's grid, and a third in a grid of its own (#293).
 */
test("Blocks in and inside an inline-edited block all render their previews", async ({ umbracoUi, page }) => {
  await umbracoUi.goToBackOffice();
  await umbracoUi.content.goToSection(ConstantHelper.sections.content);
  await umbracoUi.content.openContentCaretButtonForName('Home');
  await umbracoUi.content.goToContentWithName('Inline Section Test');

  for (const headline of ['Left Area Headline', 'Right Area Headline', 'Own Grid Headline']) {
    await expect(page.locator('block-grid-preview h2', { hasText: headline })).toBeVisible({ timeout: 20000 });
  }
  await expect(page.locator('block-grid-preview .preview-alert-error')).toHaveCount(0);
});
