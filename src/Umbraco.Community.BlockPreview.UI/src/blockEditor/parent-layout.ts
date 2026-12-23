import type { UmbBlockGridLayoutModel } from '@umbraco-cms/backoffice/block-grid';

/** Where a block sits in the grid: the layout entry directly around it, and the area of that entry it's in. */
export interface ParentLayout {
    parent: UmbBlockGridLayoutModel;
    areaKey: string;
}

/**
 * Finds the entry directly around a block, at any depth in the grid's layout.
 * Undefined for a block at the top level, and for one that isn't in the layout yet.
 */
export function findParentLayout(
    layouts: ReadonlyArray<UmbBlockGridLayoutModel> | undefined,
    contentKey: string,
): ParentLayout | undefined {
    for (const parent of layouts ?? []) {
        for (const area of parent.areas ?? []) {
            if (area.items?.some((item) => item.contentKey === contentKey)) return { parent, areaKey: area.key };

            const nested = findParentLayout(area.items, contentKey);
            if (nested) return nested;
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
