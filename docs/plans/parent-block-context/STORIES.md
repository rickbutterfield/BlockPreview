# Stories: Parent block context in nested previews

**3 stories, 17 criteria.** Story ids are used by `PLAN.md` and the tests, so never renumber them.

- [S1](#s1-a-nested-view-reads-its-parent) A nested view reads its parent, 10 criteria
- [S2](#s2-a-nested-preview-follows-its-parent) A nested preview follows its parent, 5 criteria
- [S3](#s3-existing-sites-keep-working) Existing sites keep working, 2 criteria

---

## S1: A nested view reads its parent
As a developer building block views,
I want a nested block's preview to know the layout block and area it sits in,
so that it can look right against that block's background.

- **AC1** Given a block in an area, when it previews, then its view gets the parent's settings. (R1)
- **AC2** Given a block in an area, when it previews, then its view gets the parent's content. (R1)
- **AC3** Given a block in an area, when it previews, then its view gets the area's alias. (R1)
- **AC4** Given generated models, when a view casts the parent's settings, then it gets the model type. (R2)
- **AC5** Given a parent that hasn't been saved, when the block previews, then it gets the unsaved values. (R3)
- **AC6** Given a block three levels down, when it previews, then it gets the block directly around it. (R7)
- **AC7** Given a parent with no preview of its own, when the block previews, then it still gets the parent. (R9)

Sad path:
- **AC8** Given a parent with no settings, when the block previews, then `parentBlockSettings` is absent. (R4)
- **AC9** Given a block at the top level, when it previews, then all three values are absent. (R5, R6)
- **AC10** Given a parent whose data is missing, when the block previews, then it renders without the three values. (R8)

## S2: A nested preview follows its parent
As a content editor,
I want nested previews to update when I change the layout block,
so that I can see the result without reloading.

- **AC1** Given a nested preview, when the parent's settings change, then it refreshes. (R10)
- **AC2** Given a nested preview, when the parent's content changes, then it refreshes. (R10)
- **AC3** Given a nested preview, when the block moves to another area or parent, then it refreshes. (R11)
- **AC4** Given a nested preview, when an editor types in the parent, then one request goes out for each pause. (Targets)

Sad path:
- **AC5** Given a nested preview, when a block that isn't its direct parent changes, then no request goes out. (R12)

## S3: Existing sites keep working
As a developer upgrading the package,
I want my previews to stay the same,
so that I can upgrade without changing views.

- **AC1** Given a view that doesn't read the new values, when it previews, then its markup is unchanged. (R13)
- **AC2** Given a nested block with areas, when it previews, then it keeps its areas and spans. (R14)
