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
        /// Finds where a layout item sits, at any depth. Takes the item itself, because its content key can appear several times.
        /// </summary>
        public static GridLayoutMatch? Find(IEnumerable<BlockGridLayoutItem>? layoutItems, IBlockLayoutItem? layoutItem)
            => layoutItem == null ? null : Find(layoutItems, layoutItem, null, null);

        private static GridLayoutMatch? Find(IEnumerable<BlockGridLayoutItem>? layoutItems, IBlockLayoutItem layoutItem, BlockGridLayoutItem? parent, Guid? areaKey)
        {
            foreach (BlockGridLayoutItem item in layoutItems ?? [])
            {
                if (ReferenceEquals(item, layoutItem))
                    return new GridLayoutMatch(item, parent, areaKey);

                foreach (BlockGridLayoutAreaItem area in item.Areas)
                {
                    if (Find(area.Items, layoutItem, item, area.Key) is { } match)
                        return match;
                }
            }

            return null;
        }
    }
}
