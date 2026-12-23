# Architecture: Parent block context in nested previews

A nested block's preview sends its own layout entry wrapped in its parent's. The server reads the parent
and the area from that, and hands them to the view.

![Nested preview refresh](./diagrams/nested-preview-refresh.svg)

## Decisions
- **The parent travels inside the existing block value**, not in new query parameters. Umbraco's layout format
  already describes a parent, an area and a block, so the endpoint, its generated client and
  `IBlockPreviewService` keep their signatures on all three versions. New parameters would need an extra
  overload on the controller and on the interface.
- **The preview finds its parent in the block manager's `layouts`**, not through `getParentUnique()`. `layouts`
  holds the whole tree and is observable, so a drag to another area is noticed too. `getParentUnique()` is a
  plain getter that doesn't announce changes or give the parent's settings key.
- **Separate content and settings values**, not one `BlockGridItem` for the parent. A `BlockGridItem` also has
  areas and spans, which would be empty here and look like real answers.
- **The refresh reuses the 300 ms wait and the queue of three requests at a time** that previews already
  use. No new timing to tune.
- **Every nested preview refreshes when its parent changes**, not only those whose view reads the parent. The
  package can't tell which do, and a setting would have to be found and turned on.
- **A parent that can't be found is left out**, not reported as an error. The nested block can still be
  previewed without it.

## What changes

**Server**

```text
src/Umbraco.Community.BlockPreview/Services/
├── BlockPreviewContext.cs    three new properties
└── BlockPreviewService.cs    finds the block, its parent and area; fills context and view data
```

`GetMatchingGridLayout` returns the parent's entry when it finds a block inside an area. Nothing has sent it
such a layout until now. It must return the block's own entry, or a nested block with areas loses them. The
`GetMatchingGridLayout_AreaChild` test expects the old result and changes with it.

**Backoffice**

```text
src/Umbraco.Community.BlockPreview.UI/src/blockEditor/
├── parent-layout.ts                         new: finds the parent, wraps the layout, detects a change
├── parent-layout.test.ts                    new
├── block-grid-preview.custom-view.element.ts    observes layouts, sends the wrapped layout
└── block-preview-base.element.ts            lets the grid preview ask for a delayed refresh
```

**Test site and docs**

```text
examples/Umbraco.Community.BlockPreview.TestSite/
├── Views/Partials/blockgrid/Components/     headline reads its section's contrast setting
└── uSync/                                   Inline Section gets section settings, for a parent with no preview
tests/                                       unit tests, and one new acceptance spec
docs/advanced-customization.md               the new properties and view data, with the #208 example
```

- **Version 6 (Umbraco 18):** the same change.
- **Version 7 (Umbraco 19):** parents are matched on the layout entry's `key`, because one Library element can be
  used several times. A parent that is a Library element is loaded with the existing
  `IExternalElementResolver`, and the preview watches `allContents` so that its edits count as changes.
  `FindLayoutItem` has to look inside areas as well.

Not touched: request and response enrichers (not part of what was agreed), stylesheet endpoints, unsaved page
values, the settings schema.

## Risk
- **A site that replaced `IBlockPreviewService` completely** and reads only the first layout entry would now get
  the parent's. Classes that inherit from `BlockPreviewService` are fine. Goes in the release notes.
