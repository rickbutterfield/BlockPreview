# BlockPreview
[![Platform](https://img.shields.io/badge/Umbraco-17-%233544B1?style=flat&logo=umbraco)](https://umbraco.com/products/umbraco-cms/)
[![NuGet](https://img.shields.io/nuget/v/Umbraco.Community.BlockPreview.svg)](https://www.nuget.org/packages/Umbraco.Community.BlockPreview/)
[![License](https://img.shields.io/github/license/rickbutterfield/BlockPreview)](https://github.com/rickbutterfield/BlockPreview/blob/v5/main/LICENSE)

**BlockPreview** shows rich HTML previews of your blocks in the Umbraco backoffice. It works with the Block Grid, Block List and Rich Text editors, and with both Razor views and ViewComponents.

📖 **[Read the documentation](https://rickbutterfield.github.io/BlockPreview/v5/)**

<img src="https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v5/main/.github/assets/icon.png" alt="BlockPreview icon" height="150" align="right">

## See it in action

Without BlockPreview, editors see each block as a plain labelled card. With it, every block renders as real HTML in the backoffice, using your own Razor views and stylesheets.

| Before: default Umbraco block cards | After: with BlockPreview |
| :---: | :---: |
| [![Before: the Block Grid editor showing plain labelled cards](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v5/main/.github/assets/preview-before.png)](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v5/main/.github/assets/preview-before.png) | [![After: the Block Grid editor showing fully rendered block previews](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v5/main/.github/assets/preview-after.png)](https://raw.githubusercontent.com/rickbutterfield/BlockPreview/v5/main/.github/assets/preview-after.png) |

## Supported Versions

| BlockPreview | Umbraco | Documentation |
|---|---|---|
| 7.x | 19 (.NET 11) | [v7 docs](https://rickbutterfield.github.io/BlockPreview/) |
| 6.x | 18 | [v6 docs](https://rickbutterfield.github.io/BlockPreview/v6/) |
| 5.x | 17 | [v5 docs](https://rickbutterfield.github.io/BlockPreview/v5/) |
| 4.x | 16 | [On GitHub](https://github.com/rickbutterfield/BlockPreview/tree/v4/main) |
| 1.x | 10 to 13 | [On GitHub](https://github.com/rickbutterfield/BlockPreview/tree/v1/main) |

## Installation

```
dotnet add package Umbraco.Community.BlockPreview --version 5.8.0
```

## Quick Start

Turn on previews for the editors you use, in `appsettings.json`:

```json
{
  "BlockPreview": {
    "BlockGrid": { "Enabled": true },
    "BlockList": { "Enabled": true },
    "RichText": { "Enabled": true }
  }
}
```

Previews need [ModelsBuilder](https://docs.umbraco.com/umbraco-cms/reference/templating/modelsbuilder/introduction) models, and the Block Grid needs a small change to its templates. [Getting started](https://rickbutterfield.github.io/BlockPreview/v5/) covers the models and setting options in C#, and [Usage](https://rickbutterfield.github.io/BlockPreview/v5/usage/#grid-specific-setup) covers the templates.

## Documentation

- **[Getting started](https://rickbutterfield.github.io/BlockPreview/v5/)**: install and set up the package
- **[Usage](https://rickbutterfield.github.io/BlockPreview/v5/usage/)**: Block Grid templates, ViewComponents, preview mode and JavaScript in previews
- **[Configuration](https://rickbutterfield.github.io/BlockPreview/v5/configuration/)**: options, view locations, stylesheets and Production deployments
- **[Advanced customization](https://rickbutterfield.github.io/BlockPreview/v5/advanced-customization/)**: replace or extend how previews are rendered
- **[Changelog](https://rickbutterfield.github.io/BlockPreview/v5/changelog/)**: what changed in each release

## Contributing

Bug reports, ideas and pull requests are welcome. [Open an issue](https://github.com/rickbutterfield/BlockPreview/issues), or read the [contributing guidelines](https://github.com/rickbutterfield/BlockPreview/blob/v5/main/.github/CONTRIBUTING.md) to get the test site running.

## Credits

This package is entirely based on the amazing work done by [Dave Woestenborghs](https://github.com/dawoe) for [24days in Umbraco 2021](https://archive.24days.in/umbraco-cms/2021/advanced-blocklist-editor/). His code has been extended to support the new Block Grid editor in v10.4+ and turned into this package.

[Matthew Wise](https://github.com/Matthew-Wise) also wrote a great article for [24days in Umbraco 2022](https://24days.in/umbraco-cms/2022/more-blocklist-editor/) which added the ability to surface `ViewComponents` and has allowed his code to be contributed.

[Ben White](https://github.com/BenWhite27) contributed the `RequestEnricher` allowing users to [customise View Location and runtime stylesheet loading](https://github.com/rickbutterfield/BlockPreview/pull/116).

## License

Copyright &copy; 2022-2026 [Rick Butterfield](https://rickbutterfield.dev), and other contributors.

Licensed under the [MIT License](https://github.com/rickbutterfield/BlockPreview/blob/v5/main/LICENSE).
