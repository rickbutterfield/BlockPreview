# Brief: Parent block context in nested previews

A developer can't make a block's preview depend on the layout block it sits in, because each block is
previewed on its own. On the public site the same view can, because the whole page renders in one go.

## Why now
- Asked for in #208, and agreed on 23 December 2026.
- The next release waits for it. That release also carries the fixes for #332, #174 and #151.

## Done when
- A nested block's preview can read its parent block's settings and content, and the alias of the area
  it's in.
- The example from #208 works: a layout block has a background colour setting, and the blocks inside it
  look different in the backoffice depending on that colour.
- It works whether or not the layout block has a preview of its own. In #208 it doesn't.
- Changing the layout block's settings or content refreshes the previews of the blocks directly inside
  it, with no reload.
- A block at the top level of the grid gets no parent and no area, without an error.
- The docs show how to do it, with that example.

## Must work with
- Umbraco 17, 18 and 19 (package v5, v6 and v7).
- Existing sites, views and custom preview services, with no changes needed.

## Unknowns
- Whether Umbraco reliably says which block is the parent by the time a preview first renders, and
  after a block is dragged to another area.
- How much extra work that refresh causes when a layout block holds many blocks.

## Not doing
- **The public site.** Only previews change. Views there keep passing their own data down.
- **Block List and Rich Text.** Only Block Grid was agreed.
- **Blocks further up than the direct parent.** Not needed for #208.
- **Umbraco 13.** The reporter's version isn't getting new features.
