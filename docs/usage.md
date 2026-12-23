# Usage

This package installs a custom Web Component preview for the Block Grid, Block List, Single Block and Rich Text editors in the backoffice.

> [!NOTE]
> BlockPreview 7.x requires Umbraco 19 and .NET 11.

How components look within the Block Grid before and after enabling BlockPreview:

| Before — default Umbraco block cards | After — with BlockPreview |
| :---: | :---: |
| ![Before: the Block Grid editor showing plain labelled cards](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v6/dev/.github/assets/preview-before.png) | ![After: the Block Grid editor showing fully rendered block previews](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v6/dev/.github/assets/preview-after.png) |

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
- Parameters that accept the block item and/or the current page, e.g. `InvokeAsync(BlockGridItem model, IPublishedContent? currentPage)`. Any other parameter whose type accepts the block item or an `IPublishedContent` is filled in the same way, whatever its name; that includes `IPublishedElement`, which gets the page, not the block's content. This parameter gets the document being edited; if that isn't saved yet, it gets another document of the same document type (the first one in the content tree, published or not), or the new document's parent when there is none you have access to. That can differ from `Umbraco.AssignedContentItem`, as explained in [Documents that aren't saved yet](#documents-that-arent-saved-yet). The values the editor hasn't saved yet stand in for the saved ones, see [Unsaved changes](#unsaved-changes). A parameter typed `object` is never filled this way, and any parameter that isn't filled keeps its default value.

If your front-end passes extra arguments, such as `new { model = item, currentPage = Model }`, make sure they follow one of these patterns so the back office preview gets the same values.


All of these extensions can be found in the namespace `Umbraco.Community.BlockPreview.Extensions`. This ensures that the grid editors correctly load in the back office.

## Library (reusable) elements
Blocks that use an element from the Umbraco 19 Library are previewed like any other block, in Block List, Block Grid, Single Block and Rich Text. BlockPreview renders the draft of the Library element, so a change to it shows in every block that uses it. The same Library element can be used more than once in a property; each block previews its own instance.

- **Permissions:** the preview only renders an element the current backoffice user may browse in the Library. Otherwise the block shows the alert "You do not have permission to preview the Library element used by this block."
- **Missing elements:** if the Library element has been deleted or trashed, the block shows "The Library element used by this block could not be found." (In a Block Grid area, the child's own preview shows the alert, and the parent block's `Model.Areas` leaves the missing child out.)
- Replace this behaviour by implementing [`IExternalElementResolver`](advanced-customization.md#iexternalelementresolver).

## Culture-variant blocks
When the block property varies by culture, the preview renders in the culture you are editing, so a view that reads culture-specific values shows the right language. Invariant properties preview as before. A block editor nested inside another block is previewed as invariant.

## `blockIndex`
`ViewData["blockIndex"]` (and the `blockIndex` passed to enrichers) is the block's position in the property's layout: for a root block its place among the root layout items, for a block inside a Block Grid area its place within that area, and `0` for a block that is not yet in the layout. It is the same for local and Library blocks. Rich Text blocks do not receive a `blockIndex`: `ViewData["blockIndex"]` is `null` there.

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
While a document is being created, it doesn't exist on the server yet. The preview then uses the document's parent in its place, so `Umbraco.AssignedContentItem` is the parent and the preview resolves the same site, ancestors and domain culture as the new document will.

The parent usually has a different document type. A view that casts `Umbraco.AssignedContentItem` to the page's own type fails on a new document, so check the type instead:

```razor
@if (Umbraco.AssignedContentItem is HomePage homePage)
{
    <h2>@homePage.Title</h2>
}
```

A new document at the root of the content tree has no parent to use. `Umbraco.AssignedContentItem` throws there, so a block view that reads it shows an error until the document is saved.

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

## What previews don't show
A preview is your block's real HTML inside the back office, so BlockPreview limits what that HTML can do there:

- **Scripts** and inline event handlers such as `onclick` are removed. See [JavaScript in previews](#javascript-in-previews) for how to run your own.
- **`<object>` and `<embed>`** are removed.
- **Iframes** are sandboxed and can't navigate the back office. YouTube, Vimeo and Google Maps embeds work as normal. Any other embed runs without its own cookies or storage, so it may ask for consent or sign-in again, or not load. A `sandbox` attribute in your view can only make this stricter.
- **Elements whose name starts with `umb-`** are removed, apart from the ones BlockPreview's own [grid helpers](#grid-specific-setup) write. Other custom elements are kept.
- **Links and forms** don't navigate or submit, and form fields are disabled unless they're in an [interactive component](#javascript-in-previews).

If the block needs something different in the back office, such as a still image in place of an embed, check `IsBlockPreviewRequest()` in the view, as shown in [Preview mode](#preview-mode).

A user also only gets previews for pages they may browse. On any other page, such as one outside their start node, the preview endpoints return a 403 and the block shows an error. For a page that hasn't been saved yet, its parent is checked instead.

## JavaScript in previews
Preview HTML is inserted into the back office as markup, so `<script>` tags inside your block views don't run there, and components that start up on page load (carousels, sliders, tabs, maps) never initialise. Each preview also lives inside a shadow root, so `document.querySelector` can't see it.

To fix this, BlockPreview fires a `blockpreview:rendered` DOM event whenever a preview's HTML is put on the page, including each time an editor's change produces different markup. It bubbles and crosses shadow boundaries, so you can listen for it on `document`. `event.detail` contains:

| Property | Type | Description |
|----------|------|-------------|
| `root` | `HTMLElement` | The element that wraps the freshly rendered preview HTML. Query inside this. |
| `contentKey` | `string \| undefined` | The block's content key. |
| `contentElementTypeAlias` | `string` | Alias of the block's element type. |
| `blockEditorAlias` | `string` | Alias of the block editor property. |
| `documentKey` | `string` | Key of the document being edited. |

Re-renders are patched into the existing preview rather than replacing it, so the same elements are often kept. Their attributes and children are reset to match the new HTML from the server, though, which undoes anything your script added to them (extra classes, cloned slides, wrapper elements). So set components up again every time `blockpreview:rendered` fires.

Just before a preview that is already on the page is updated, BlockPreview fires `blockpreview:beforerender` with the same `detail`. The DOM is still the one your components were built on at that point, so tear them down there (for example, call your library's `destroy()`). The pair also fires once when the preview's stylesheets finish loading after its HTML, so components that measured the unstyled markup get set up again. It fires again when a block is moved, such as by drag-sorting, because that takes its preview off the page and puts it back. If a refresh fails or returns no markup, `blockpreview:beforerender` fires on its own before the preview is taken away.

Nothing fires when a preview leaves the page altogether, because its block was deleted, the editor was closed, or a parent block was rebuilt around it. If a component starts timers or listens on `window`, have it check `root.isConnected` and stop when that is `false`. Events aren't replayed either, so register your listeners as early as you can, as in the example below.

Clicking a preview opens the block's editor. Add a `data-block-preview-interactive` attribute to a component's controls (or a wrapper around them) so that clicks there work the component instead. Links in the component don't open the editor either, unless you put `data-block-preview-link` on them. Only elements inside a block's own preview count, so a nested block in an interactive wrapper still opens its own editor. Buttons and form fields are disabled everywhere else in a preview, but stay enabled here, and native controls such as `<details>`, checkboxes and radio buttons keep working. Forms never submit. These clicks stop at the preview, and in a rich text block so do mouse presses, key presses, typing, and cut, copy and paste, so attach your handlers to elements inside `root` rather than to `document`.

Load your script into the back office with a `backofficeEntryPoint` extension, for example in `App_Plugins/MySite/umbraco-package.json`:

```json
{
  "name": "MySite.BlockPreviewScripts",
  "extensions": [
    {
      "type": "backofficeEntryPoint",
      "alias": "MySite.BlockPreviewScripts",
      "name": "MySite block preview scripts",
      "js": "/App_Plugins/MySite/block-preview-scripts.js"
    }
  ]
}
```

And in `App_Plugins/MySite/block-preview-scripts.js`:

```js
const carousels = new WeakMap();

const isCarouselBlock = (event) => event.detail.contentElementTypeAlias === 'carouselBlock';

export const onInit = () => {
  document.addEventListener('blockpreview:beforerender', (event) => {
    if (!isCarouselBlock(event)) return;
    event.detail.root.querySelectorAll('[data-carousel]').forEach((element) => {
      carousels.get(element)?.destroy();
      carousels.delete(element);
    });
  });

  document.addEventListener('blockpreview:rendered', (event) => {
    if (!isCarouselBlock(event)) return;
    event.detail.root.querySelectorAll('[data-carousel]').forEach((element) => {
      carousels.set(element, initCarousel(element));
    });
  });
};
```

Here `initCarousel` stands for whatever your front end already calls to start the component, returning an object with a `destroy()` method. In your block view, put `data-block-preview-interactive` on the carousel's arrows and dots. Any styles it needs must be in your [preview stylesheets](configuration.md#stylesheet-loading), because page-level CSS doesn't reach inside the preview's shadow root.
