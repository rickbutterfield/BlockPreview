using Umbraco.Cms.Core.Models.Blocks;

namespace Umbraco.Community.BlockPreview.Helpers
{
    /// <summary>
    /// A block's own layout item, with the item it sits directly inside and the key of the area it's in.
    /// Both are <see langword="null"/> for a block at the top level.
    /// </summary>
    internal sealed record GridLayoutMatch(BlockGridLayoutItem Item, BlockGridLayoutItem? Parent, Guid? AreaKey)
    {
        /// <summary>
        /// Finds a block's layout item by its content key, at any depth.
        /// </summary>
        public static GridLayoutMatch? Find(IEnumerable<BlockGridLayoutItem>? layoutItems, Guid contentKey)
            => Find(layoutItems, contentKey, null, null);

        private static GridLayoutMatch? Find(IEnumerable<BlockGridLayoutItem>? layoutItems, Guid contentKey, BlockGridLayoutItem? parent, Guid? areaKey)
        {
            foreach (BlockGridLayoutItem item in layoutItems ?? [])
            {
                if (item.ContentKey == contentKey)
                    return new GridLayoutMatch(item, parent, areaKey);

                foreach (BlockGridLayoutAreaItem area in item.Areas)
                {
                    if (Find(area.Items, contentKey, item, area.Key) is { } match)
                        return match;
                }
            }

            return null;
        }
    }
}
