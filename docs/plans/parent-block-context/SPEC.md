# Spec: Parent block context in nested previews

## Endpoints
None new. `POST preview/grid` keeps its parameters and responses.

## What a developer gets

On `BlockPreviewContext`:

```csharp
public IPublishedElement? ParentBlockContent { get; set; }
public IPublishedElement? ParentBlockSettings { get; set; }
public string? AreaAlias { get; set; }
```

In a view, through view data:

```razor
@{
    var section = ViewData["parentBlockSettings"] as SectionSettingsBlock;
    var area = ViewData["areaAlias"] as string;
}
<h2 class="@(section?.Contrast?.Color == "ffffff" ? "light" : null)">@Model.Content.Headline</h2>
```

`parentBlockContent` works the same way. The public site doesn't fill these in. A layout block's view can set
`ViewData["parentBlockSettings"] = Model.Settings` before it renders its areas, and then the same nested view
works in both places.

## Rules

**What the view gets**
- **R1** A block in an area gets its direct parent's content and settings, and the area's alias.
- **R2** Content and settings are the site's generated models, so casting to the model type works.
- **R3** The values are the editor's unsaved ones, not the published ones.
- **R4** A parent with no settings gives no `parentBlockSettings`. Content and area are still there.
- **R5** A block at the top level gets none of the three: the properties are null and the view data keys are absent.
- **R6** In a grid inside another block, only blocks of that inner grid count as parents. A block at its top level
  gets none of the three.
- **R7** A block three levels down gets the block directly around it, not the outermost one.
- **R8** If the parent's data is missing or can't be read, the nested block renders as it does today, without the three values.
- **R9** It works when the parent has no preview, and when the nested block uses a view component.

**When a nested preview refreshes**
- **R10** Changing the parent's content or settings refreshes the previews of the blocks directly inside it, with no
  reload.
- **R11** Moving a block to another area or parent refreshes it with the new values.
- **R12** Changing a block that isn't the direct parent doesn't refresh it.

**Existing sites**
- **R13** A view that doesn't read the new values renders the same markup as before.
- **R14** A nested block that has areas of its own keeps them, with the right spans.

**Known limit**
- **R15** If a view renders another block grid itself, the views in that inner grid inherit its view data, so they see the
  outer block's parent. The docs say so.

## Targets
- Typing in the parent sends one request per nested block for each pause of 300 ms, not one per keystroke.
- At most three preview requests run at a time, as today.
