# Decision log

- **2026-12-23:** Block Grid only, and only the direct parent's content, settings and area alias. That covers
  the need in #208 and keeps the new public API small.
- **2026-12-23:** Nested previews refresh when their parent block changes. Without it, a colour change would look
  broken until a reload.
- **2026-12-23:** Previews only, not the public site, where views can already pass data down themselves.
- **2026-12-23:** The next release waits for this, rather than shipping the #332, #174 and #151 fixes first.
- **2026-12-23:** The parent is sent inside the block value's layout, not as new query parameters, so no public
  signature changes on v5, v6 or v7.
- **2026-12-23:** The parent is found in the block manager's `layouts`, not with `getParentUnique()`, because `layouts`
  announces changes.
- **2026-12-23:** Separate parent content and settings, not a `BlockGridItem`, whose areas and spans would be empty.
- **2026-12-23:** Names agreed: `ParentBlockContent`, `ParentBlockSettings`, `AreaAlias`. "ParentBlock" keeps them apart from
  the page's parent.
- **2026-12-23:** No setting for the refresh. It works without setup, at one extra request per nested block.
- **2026-12-23:** Tests are written with each task, not as pending specs first, and nothing is committed until the whole
  result has been seen. (feature-plan)
- **2026-12-23:** A parent whose data can't be read is logged and left out, instead of failing the previews inside it.
  Found in review. (build, agent)
- **2026-12-23:** Moving or resizing an unrelated block no longer counts as a reason to render. Without this, a block whose
  view renders nothing sent a request each time. Found in review. (build, agent)
