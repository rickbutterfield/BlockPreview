import type { UmbBlockGridLayoutModel } from '@umbraco-cms/backoffice/block-grid';
import { resolveLayoutKey } from './layout-key';

/** Where a block sits in the grid: the layout entry directly around it, and the area of that entry it's in. */
export interface ParentLayout {
    parent: UmbBlockGridLayoutModel;
    areaKey: string;
}

/**
 * Finds the entry directly around a block, at any depth in the grid's layout.
 * Undefined for a block at the top level, and for one that isn't in the layout yet.
 *
 * The same Library element can be in the grid several times, so the block's layout key decides which one it is. Until
 * its layout entry arrives, a block's layout key is its content key, so that's the second thing to look for.
 */
export function findParentLayout(
    layouts: ReadonlyArray<UmbBlockGridLayoutModel> | undefined,
    layoutKey: string,
): ParentLayout | undefined {
    const found = locate(layouts, (entry) => resolveLayoutKey(entry, entry.contentKey) === layoutKey)
        ?? locate(layouts, (entry) => entry.contentKey === layoutKey);
    return found?.position;
}

/** Undefined when there's no match. A match at the top level has no position. */
function locate(
    layouts: ReadonlyArray<UmbBlockGridLayoutModel> | undefined,
    matches: (entry: UmbBlockGridLayoutModel) => boolean,
    position?: ParentLayout,
): { position?: ParentLayout } | undefined {
    if (layouts?.some(matches)) return { position };

    for (const parent of layouts ?? []) {
        for (const area of parent.areas ?? []) {
            const found = locate(area.items, matches, { parent, areaKey: area.key });
            if (found) return found;
        }
    }
    return undefined;
}

/**
 * Puts a block's layout entry inside its parent's, so the server can tell what the block sits in.
 * The parent's other areas and blocks are left out: the preview doesn't use them.
 */
export function wrapInParentLayout(
    layout: UmbBlockGridLayoutModel,
    position: ParentLayout | undefined,
): UmbBlockGridLayoutModel {
    if (!position) return layout;
    return { ...position.parent, areas: [{ key: position.areaKey, items: [layout] }] };
}

/** What a block's preview uses from its parent. Two equal snapshots mean there is nothing to refresh for. */
export function snapshotParent(
    position: ParentLayout | undefined,
    contents: ReadonlyArray<{ key: string }> | undefined,
    settings: ReadonlyArray<{ key: string }> | undefined,
): string {
    if (!position) return '';
    const { contentKey, settingsKey } = position.parent;
    return JSON.stringify([
        position.areaKey,
        contentKey,
        contents?.find(({ key }) => key === contentKey),
        settings?.find(({ key }) => key === settingsKey),
    ]);
}
