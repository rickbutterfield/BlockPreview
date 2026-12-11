import { expect, Page } from "@playwright/test";
import { ApiHelpers, UiHelpers } from "@umbraco-cms/acceptance-test-helpers";
import { test } from "../../../lib/index";
import { umbracoConfig } from "../../../umbraco.config";

/**
 * A backoffice user with no Library access must never see a Library element's content in a block
 * preview. Element browse permission decides this: the group has the Content section and read access
 * to documents, but no element root access, no element start node and no element permission.
 *
 * Two layers are checked, because the CMS may intercept in the UI before the package is asked:
 * - the UI of the seeded "Library Test" page shows no Library content, and each Library block shows the
 *   package's "not permitted" alert or the CMS's "Inaccessible Library Element" state;
 * - the package's own endpoint, called as that user, answers with the "not permitted" alert.
 */

const GROUP_NAME = "BlockPreview No Library Access";
const USER_NAME = "BlockPreview No Library User";
const USER_EMAIL = "blockpreview-no-library@example.com";
const USER_PASSWORD = "BlockPreview-1234567890";

// Seeded test data (uSync/v19): the Library Test page, its document type and the Library Hero element.
const LIBRARY_TEST_PAGE_KEY = "77777777-aaaa-4aaa-8aaa-000000000001";
const LIBRARY_TEST_DOCUMENT_TYPE_KEY = "55555555-aaaa-4aaa-8aaa-000000000001";
const LIBRARY_HERO_KEY = "11111111-aaaa-4aaa-8aaa-000000000001";
const LAYOUT_KEY = "99999999-aaaa-4aaa-8aaa-000000000001";

const LIBRARY_ELEMENT_HEADLINE = "Library Hero";
const NOT_PERMITTED_MESSAGE = "You do not have permission to preview the Library element used by this block.";
const CMS_INACCESSIBLE_LABEL = "Inaccessible Library Element";
// Library Hero blocks the editors show: two in the list, the root one in the grid (the CMS hides the area child
// of a block the user can't open), one single and one in the rich text. A minimum: if the CMS starts showing the area
// child as inaccessible too, nothing leaks, so the test should still pass.
const MIN_LIBRARY_BLOCK_COUNT = 5;

type PreviewTag = 'block-list-preview' | 'block-grid-preview' | 'block-single-preview' | 'rich-text-preview';
const PREVIEW_TAGS: PreviewTag[] = ['block-list-preview', 'block-grid-preview', 'block-single-preview', 'rich-text-preview'];

/** The text of the whole backoffice, through every (nested) shadow root. */
async function getDeepText(page: Page): Promise<string> {
  return page.evaluate(() => {
    const parts: string[] = [];
    function walk(root: Document | ShadowRoot | Element) {
      for (const node of Array.from(root.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent?.trim();
          if (text) parts.push(text);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as HTMLElement;
          if (['SCRIPT', 'STYLE'].includes(el.tagName)) continue;
          // Inputs and block labels carry their text in properties and attributes, not text nodes.
          for (const attribute of ['label', 'name', 'value', 'placeholder', 'headline']) {
            const value = el.getAttribute(attribute);
            if (value) parts.push(value);
          }
          if (el.shadowRoot) walk(el.shadowRoot);
          walk(el);
        }
      }
    }
    walk(document);
    return parts.join('\n');
  });
}

/** The server alerts shown by every preview element of the given tags. */
async function getPreviewAlerts(page: Page, tags: PreviewTag[]): Promise<string[]> {
  return page.evaluate((previewTags) => {
    const alerts: string[] = [];
    function search(root: Document | ShadowRoot) {
      for (const tag of previewTags) {
        for (const el of root.querySelectorAll(tag)) {
          for (const alert of el.shadowRoot?.querySelectorAll('.preview-alert') ?? []) {
            alerts.push(alert.textContent?.trim() ?? '');
          }
        }
      }
      for (const el of root.querySelectorAll('*')) {
        if ((el as HTMLElement).shadowRoot) search((el as HTMLElement).shadowRoot!);
      }
    }
    search(document);
    return alerts;
  }, tags);
}

/** The body of a list preview request: one Library layout item and no element content, as the client sends it. */
function libraryListBlockData(): string {
  return JSON.stringify({
    layout: {
      "Umbraco.BlockList": [{ contentKey: LIBRARY_HERO_KEY, key: LAYOUT_KEY, isExternalContent: true }],
    },
    contentData: [],
    settingsData: [],
    expose: [],
  });
}

/** Calls the package's list preview endpoint with the cookie of the given page's browser context. */
async function postListPreview(page: Page): Promise<{ status: number; markup: string }> {
  const query = new URLSearchParams({
    nodeKey: LIBRARY_TEST_PAGE_KEY,
    blockEditorAlias: "blockList",
    contentElementAlias: "heroBlock",
    documentTypeUnique: LIBRARY_TEST_DOCUMENT_TYPE_KEY,
    contentUdi: LIBRARY_HERO_KEY,
    layoutKey: LAYOUT_KEY,
  });
  const response = await page.request.post(
    `${umbracoConfig.environment.baseUrl}/umbraco/block-preview/api/v1/preview/list?${query}`,
    {
      headers: { "Content-Type": "application/json" },
      // The endpoint takes the block value as a JSON string, so the value is serialised twice, as the client does.
      data: JSON.stringify(libraryListBlockData()),
      ignoreHTTPSErrors: true,
    }
  );
  return { status: response.status(), markup: response.ok() ? await response.json() : await response.text() };
}

test.describe("Library element previews without Library access", () => {
  async function cleanUp(umbracoApi: ApiHelpers) {
    // The user goes first: a group that still has a member can't be deleted.
    await umbracoApi.user.deleteByName(USER_NAME);
    await umbracoApi.userGroup.ensureNameNotExists(GROUP_NAME);
  }

  test.beforeEach(async ({ umbracoApi }, testInfo) => {
    await umbracoApi.report.report(testInfo);
    await cleanUp(umbracoApi);
    const groupId = await umbracoApi.userGroup.createUserGroupWithReadDocumentPermissionAndReadPropertyValueDocumentPermission(GROUP_NAME);
    await umbracoApi.user.setUserPermissions(USER_NAME, USER_EMAIL, USER_PASSWORD, groupId, [], true);
  });

  test.afterEach(async ({ umbracoApi }) => {
    await cleanUp(umbracoApi);
  });

  test("a user without Library access never sees the Library element's content @smoke", async ({ page, browser }) => {
    test.setTimeout(90000);
    // Positive control: the admin gets the element through the same request, so a denial below is the
    // permission check and not a malformed request.
    const adminPreview = await postListPreview(page);
    expect(adminPreview.status).toBe(200);
    expect(adminPreview.markup).toContain(LIBRARY_ELEMENT_HEADLINE);

    // A fresh browser context: no admin storage state.
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    try {
      const userPage = await context.newPage();
      await new ApiHelpers(userPage).signIn(USER_EMAIL, USER_PASSWORD);

      // The package's own boundary, whatever the UI does.
      const preview = await postListPreview(userPage);
      expect(preview.status).toBe(200);
      expect(preview.markup).toContain(NOT_PERMITTED_MESSAGE);
      expect(preview.markup).not.toContain(LIBRARY_ELEMENT_HEADLINE);

      // The backoffice UI.
      const umbracoUi = new UiHelpers(userPage);
      await umbracoUi.goToBackOffice();
      // Content is this user's only section, and the one the backoffice opens on: no section switch.
      await userPage.getByTestId('section-links').waitFor({ state: 'visible', timeout: 30000 });
      await umbracoUi.content.openContentCaretButtonForName('Home');
      await umbracoUi.content.goToContentWithName('Library Test');

      // Every Library block (see MIN_LIBRARY_BLOCK_COUNT) settles on one
      // of the two states: the CMS's inaccessible state or the package's alert.
      const blockedBlocks = async () => {
        const text = await getDeepText(userPage);
        const alerts = await getPreviewAlerts(userPage, PREVIEW_TAGS);
        return {
          text,
          alerts,
          count: text.split(CMS_INACCESSIBLE_LABEL).length - 1 + alerts.filter((a) => a.includes(NOT_PERMITTED_MESSAGE)).length,
        };
      };
      await expect.poll(async () => (await blockedBlocks()).count, { timeout: 30000 }).toBeGreaterThanOrEqual(MIN_LIBRARY_BLOCK_COUNT);
      // Give a late preview request the time to answer before asserting that nothing leaks.
      await userPage.waitForTimeout(3000);

      const { text, alerts, count } = await blockedBlocks();
      expect(count).toBeGreaterThanOrEqual(MIN_LIBRARY_BLOCK_COUNT);
      expect(text).not.toContain(LIBRARY_ELEMENT_HEADLINE);
      expect(alerts.filter((alert) => !alert.includes(NOT_PERMITTED_MESSAGE))).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
