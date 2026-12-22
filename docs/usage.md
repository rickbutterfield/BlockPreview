# Usage

This package installs a custom Web Component preview for the Block Grid, Block List and Rich Text editors in the backoffice.

How components look within the Block Grid before and after enabling BlockPreview:

| Before — default Umbraco block cards | After — with BlockPreview |
| :---: | :---: |
| ![Before: the Block Grid editor showing plain labelled cards](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v5/dev/.github/assets/preview-before.png) | ![After: the Block Grid editor showing fully rendered block previews](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v5/dev/.github/assets/preview-after.png) |

## Grid-specific setup
When using the new Block Grid, replace the references below in your default Grid template partial views, and and custom views that render areas:

`/Views/Partials/blockgrid/default.cshtml`
```diff
<div class="umb-block-grid"
     data-grid-columns="@(Model.GridColumns?.ToString() ?? "12");"
     style="--umb-block-grid--grid-columns: @(Model.GridColumns?.ToString() ?? "12");">
-   @await Html.GetBlockGridItemsHtmlAsync(Model)
+   @await Html.GetPreviewBlockGridItemsHtmlAsync(Model)
</div>
```

`/Views/Partials/blockgrid/areas.cshtml`
```diff
<div class="umb-block-grid__area-container"
     style="--umb-block-grid--area-grid-columns: @(Model.AreaGridColumns?.ToString() ?? Model.GridColumns?.ToString() ?? "12");">
    @foreach (var area in Model.Areas)
    {
-       @await Html.GetBlockGridItemAreaHtmlAsync(area)
+       @await Html.GetPreviewBlockGridItemAreaHtmlAsync(area)
    }
</div>
```

`/Views/Partials/blockgrid/area.cshtml`
```diff
<div class="umb-block-grid__area"
     data-area-col-span="@Model.ColumnSpan"
     data-area-row-span="@Model.RowSpan"
     data-area-alias="@Model.Alias"
     style="--umb-block-grid--grid-columns: @Model.ColumnSpan;--umb-block-grid--area-column-span: @Model.ColumnSpan; --umb-block-grid--area-row-span: @Model.RowSpan;">
-   @await Html.GetBlockGridItemsHtmlAsync(Model)
+   @await Html.GetPreviewBlockGridItemsHtmlAsync(Model)
</div>
```

You will also need to use `@await Html.GetPreviewBlockGridItemAreasHtmlAsync(Model)` in any custom Razor views that contain areas, for example...
```diff
<section
    style="background-color: #@backgroundColor"
    @(noBackgroundColor ? "nobackgroundcolor" : null)
    @(hasBrightContrast ? "bright-contrast" : null)>
+   @await Html.GetPreviewBlockGridItemAreasHtmlAsync(Model)
</section>
```

### `ViewComponent` support
If your solution needs to support `ViewComponents`, you will also need to edit your `items.cshtml` file. Your implementation may differ based on your requirements, however when looking up the ViewComponent to Invoke it should resolve the component as follow:

`/Views/Partials/blockgrid/items.cshtml`
```diff
<div
  class="umb-block-grid__layout-item"
  data-content-element-type-alias="@item.Content.ContentType.Alias"
  data-content-element-type-key="@item.Content.ContentType.Key"
  data-element-key="@item.ContentKey"
  data-col-span="@item.ColumnSpan"
  data-row-span="@item.RowSpan"
  style=" --umb-block-grid--item-column-span: @item.ColumnSpan; --umb-block-grid--item-row-span: @item.RowSpan; ">
  @{
+     var viewAlias = item.Content.ContentType.Alias;
+     var viewComponent = Selector.SelectComponent(viewAlias.ToPascalCase()) ?? Selector.SelectComponent(viewAlias.ToCamelCase());
+     if (viewComponent != null)
+     {
+       @await Component.InvokeAsync(viewComponent.TypeInfo.AsType(), item)
+     }
+     else
+     {
        var partialViewName = "blockgrid/Components/" + item.Content.ContentType.Alias;
        try
        {
            @await Html.PartialAsync(partialViewName, item)
        }
        catch (InvalidOperationException)
        {
            <p>
                <strong>Could not render component of type: @(item.Content.ContentType.Alias)</strong>
                <br/>
                This likely happened because the partial view <em>@partialViewName</em> could not be found.
            </p>
        }
+     }
    }
</div>
```

When rendering a preview, BlockPreview invokes your ViewComponent with the block item, and supports these `InvokeAsync` signatures:

- A single parameter that accepts the block item, e.g. `InvokeAsync(BlockGridItem item)`
- Parameters named after the block item's properties, e.g. `InvokeAsync(IPublishedElement content, IPublishedElement? settings)`. With more than one parameter, a name that matches a property of the block item always takes that property's value, whatever the parameter's type, so a parameter called `content`, `settings` or `areas` must be able to accept it.
- Parameters that accept the block item and/or the current page, e.g. `InvokeAsync(BlockGridItem model, IPublishedContent? currentPage)`. Any other parameter whose type accepts the block item or an `IPublishedContent` is filled in the same way, whatever its name; that includes `IPublishedElement`, which gets the page, not the block's content. The current page is the content the preview is shown for; if that document isn't saved yet, it is another document of the same document type (the first one in the content tree, published or not), or its parent when there is none. The values the editor hasn't saved yet stand in for the saved ones, see [Unsaved changes](#unsaved-changes). A parameter typed `object` is never filled this way, and any parameter that isn't filled keeps its default value.

If your front-end passes extra arguments, such as `new { model = item, currentPage = Model }`, make sure they follow one of these patterns so the back office preview gets the same values.


All of these extensions can be found in the namespace `Umbraco.Community.BlockPreview.Extensions`. This ensures that the grid editors correctly load in the back office.

## Preview mode
This package adds an `IsBlockPreviewRequest()` extension to `HttpContext.Request`, similar to `IsBackOfficeRequest()` and `IsFrontEndRequest()` so you can add custom code to your views that only appears in the back office.

For example:
```razor
@using Umbraco.Community.BlockPreview.Extensions
@inherits UmbracoViewPage<BlockGridItem<TContent, TSettings>>

@if (Context.Request.IsBlockPreviewRequest())
{
    <p>This content will only be shown to content editors in the back office!</p>
}
```

## Documents that aren't saved yet
While a document is being created, it doesn't exist on the server yet. The preview then uses the document's parent as the current page, so `Umbraco.AssignedContentItem` is the parent and the preview resolves the same site, ancestors and domain culture as the new document will.

The parent usually has a different document type. A view that casts `Umbraco.AssignedContentItem` to the page's own type fails on a new document, so check the type instead:

```razor
@if (Umbraco.AssignedContentItem is HomePage homePage)
{
    <h2>@homePage.Title</h2>
}
```

Once the document is saved, `Umbraco.AssignedContentItem` is the document itself.

## Unsaved changes
Previews render with the values the editor holds, not only the saved ones. When you change the page's title, the blocks that show it update once you stop typing, before you save. The values run through the same property value converters as saved content, so `Model.Title` and `Value("title")` both return them. Nothing is saved. The server keeps the five most recently used sets of values for each backoffice user in memory for 20 minutes, and only that user's previews read them. If they are gone by the time a preview needs them, the backoffice sends them again.

The unsaved values apply to the page and to the content that owns the block data, when it has the document's own type:

- On a saved document, `Umbraco.AssignedContentItem` is the document with its unsaved values and name.
- On a new document, `Umbraco.AssignedContentItem` is still its parent, as above. The other document of the same type that owns the block data gets the new document's name and values, and everything that hasn't been filled in yet is empty, so a preview never shows another page's values.

A few values keep their saved state:

- Block Grid, Block List, Single Block and Rich Text properties, since they hold blocks. On a new document they are empty. The block being previewed always uses its unsaved value, and this way editing one block doesn't re-render every other block on the page.
- Values for segments other than the default one, and for cultures other than the one being previewed.
- The name returned by the `Name()` extension method. Use the `Name` property to get the unsaved one.
- Everything, when the document's values are larger than 2 MB or can't reach the server. On a new document, the other document's own values show then.

A file that was just added to an upload field or image cropper may not show until the document is saved, because the preview never moves it into media storage.

The values are kept in the memory of the server that received them. In a load-balanced backoffice, a preview that reaches another server renders the saved values, so use sticky sessions.
