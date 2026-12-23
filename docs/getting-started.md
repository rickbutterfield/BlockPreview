# Getting started

**BlockPreview** shows rich HTML previews of your blocks in the Umbraco backoffice. It works with the Block Grid, Block List and Rich Text editors, and with both Razor views and ViewComponents.

## See it in action

Without BlockPreview, editors see each block as a plain labelled card. With it, every block renders as real HTML in the backoffice, using your own Razor views and stylesheets.

| Before: default Umbraco block cards | After: with BlockPreview |
| :---: | :---: |
| [![Before: the Block Grid editor showing plain labelled cards](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v6/main/.github/assets/preview-before.png)](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v6/main/.github/assets/preview-before.png) | [![After: the Block Grid editor showing fully rendered block previews](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v6/main/.github/assets/preview-after.png)](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v6/main/.github/assets/preview-after.png) |

## Supported versions

| BlockPreview | Umbraco | Documentation |
|---|---|---|
| 7.x | 19 (.NET 11) | [v7 docs](https://rickbutterfield.github.io/BlockPreview/) |
| 6.x | 18 | [v6 docs](https://rickbutterfield.github.io/BlockPreview/v6/) |
| 5.x | 17 | [v5 docs](https://rickbutterfield.github.io/BlockPreview/v5/) |
| 4.x | 16 | [On GitHub](https://github.com/rickbutterfield/BlockPreview/tree/v4/main) |
| 1.x | 10 to 13 | [On GitHub](https://github.com/rickbutterfield/BlockPreview/tree/v1/main) |

To see which Umbraco versions are actively supported by Umbraco HQ, read [Umbraco's Long-term Support (LTS) and End-of-Life (EOL) policy](https://umbraco.com/products/knowledge-center/long-term-support-and-end-of-life/).

## Installation

The package is [available via NuGet](https://www.nuget.org/packages/Umbraco.Community.BlockPreview). Version 7.x is for Umbraco v19, 6.x for Umbraco v18 and 5.x for Umbraco v17. All are on the same package.

To install the package, you can use either .NET CLI:

```
dotnet add package Umbraco.Community.BlockPreview --version 6.4.0
```

or the NuGet Package Manager:

```
Install-Package Umbraco.Community.BlockPreview -Version 6.4.0
```

## Quick start

> [!IMPORTANT]
> BlockPreview requires [strongly-typed models](https://docs.umbraco.com/umbraco-cms/reference/templating/modelsbuilder/introduction) (classes with the `[PublishedModel]` attribute) to be compiled into your application.
>
> **Supported configurations:**
> - `SourceCodeAuto` or `SourceCodeManual` - Models are generated as `.cs` files and compiled into your assembly
> - `InMemoryAuto` - Models are generated at runtime (development only, requires `Umbraco.Cms.DevelopmentMode.Backoffice`)
>
> If you are using [Limbo.Umbraco.ModelsBuilder](https://github.com/limbo-works/Limbo.Umbraco.ModelsBuilder), the default configuration is to have `ModelsMode` set to nothing. Once configured, generate models in the backoffice as normal.
>
> Once models are compiled into your assembly, you can deploy with `ModelsMode=Nothing` to disable runtime regeneration - the compiled model types will still work with BlockPreview.

BlockPreview can be configured in the `Program.cs` file, before the call to the `.Build()` method:
```diff
+using Umbraco.Community.BlockPreview.Extensions;

builder.CreateUmbracoBuilder()
    .AddBackOffice()
    .AddWebsite()
    .AddDeliveryApi()
    .AddComposers()
+   .AddBlockPreview(options =>
+   {
+       options.BlockGrid = new()
+       {
+           Enabled = true,
+           ContentTypes = [RichTextBlock.ModelTypeAlias]
+       };
+
+       options.BlockList = new()
+       {
+           Enabled = true
+       };
+
+       options.RichText.Enabled = false;
+   })
    .Build();
```

Alternatively, it can be configured in `appsettings.json`:
```json
{
  "BlockPreview": {
    "BlockGrid": {
      "Enabled": true,
      "ContentTypes": ["richTextBlock"]
    },
    "BlockList": {
      "Enabled": true
    },
    "RichText": {
      "Enabled": false
    }
  }
}
```

## Next steps

- [Usage](usage.md): update your Block Grid templates, and see what your views can do in a preview
- [Configuration](configuration.md): options, view locations, stylesheets and Production deployments
- [Advanced customization](advanced-customization.md): replace or extend how previews are rendered
