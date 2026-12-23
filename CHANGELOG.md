# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [7.1.0] - 2026-12-23

### Added
- Previews show the page's unsaved changes, not only the saved values ([#456](https://github.com/rickbutterfield/BlockPreview/pull/456))
- Blocks preview on a page that hasn't been saved yet ([#456](https://github.com/rickbutterfield/BlockPreview/pull/456), thanks @erwindamsma)
- A nested Block Grid block's preview can read its parent block, through `ParentBlockContent`, `ParentBlockSettings` and `AreaAlias` on `BlockPreviewContext` and the matching view data ([#473](https://github.com/rickbutterfield/BlockPreview/pull/473))
- `blockpreview:rendered` and `blockpreview:beforerender` events, to start and stop JavaScript components in a preview ([#456](https://github.com/rickbutterfield/BlockPreview/pull/456))
- `data-block-preview-interactive`, to let part of a preview handle its own clicks ([#456](https://github.com/rickbutterfield/BlockPreview/pull/456))

### Changed
- A refresh updates the preview in place, without a loading bar, once the editor stops typing for 300 ms ([#456](https://github.com/rickbutterfield/BlockPreview/pull/456))
- `<object>` and `<embed>` no longer show in previews, and iframes are sandboxed ([#456](https://github.com/rickbutterfield/BlockPreview/pull/456))
- A block in a single-area layout whose width isn't allowed gets the nearest allowed width when the page is opened, as in other areas ([#467](https://github.com/rickbutterfield/BlockPreview/pull/467))
- The layout sent to `IBlockPreviewService` for a nested Block Grid block now starts with its parent's entry. This only matters if you replace the whole service ([#473](https://github.com/rickbutterfield/BlockPreview/pull/473))

### Fixed
- Relative `url()`s in preview stylesheets resolve against the stylesheet ([#461](https://github.com/rickbutterfield/BlockPreview/pull/461), thanks @Rolandosone)
- Dictionary items, dates and numbers in a preview use the language being edited ([#459](https://github.com/rickbutterfield/BlockPreview/pull/459), thanks @skttl)
- A layout's buttons no longer cover a nested block's buttons ([#464](https://github.com/rickbutterfield/BlockPreview/pull/464))
- Blocks in a layout with a single area can be resized ([#467](https://github.com/rickbutterfield/BlockPreview/pull/467))
- Blocks in the areas of an inline-edited block preview ([#470](https://github.com/rickbutterfield/BlockPreview/pull/470))
- Nested blocks saved before Umbraco 19 each get their own `blockIndex` ([#473](https://github.com/rickbutterfield/BlockPreview/pull/473))

### Security
- Previews and their stylesheets are only returned for pages the user may browse ([#456](https://github.com/rickbutterfield/BlockPreview/pull/456))
- Preview markup is also sanitised in the browser ([#456](https://github.com/rickbutterfield/BlockPreview/pull/456))

## [7.0.0] - 2026-12-11

The full upgrade notes are in [`docs/upgrades/v19.md`](docs/upgrades/v19.md).

### Added
- Library (reusable) elements are previewed in Block List, Block Grid, Single Block and Rich Text blocks, after checking that the user may browse them ([#420](https://github.com/rickbutterfield/BlockPreview/pull/420), [#433](https://github.com/rickbutterfield/BlockPreview/pull/433))
- `IExternalElementResolver`, to replace how a Library element is found ([#420](https://github.com/rickbutterfield/BlockPreview/pull/420), [#433](https://github.com/rickbutterfield/BlockPreview/pull/433))
- Blocks that vary by culture preview in the language being edited ([#420](https://github.com/rickbutterfield/BlockPreview/pull/420))

### Changed
- **Breaking:** Needs Umbraco 19 and .NET 11 ([#433](https://github.com/rickbutterfield/BlockPreview/pull/433))
- **Breaking:** `blockIndex` is the block's position in the layout, and Rich Text blocks don't get one ([#420](https://github.com/rickbutterfield/BlockPreview/pull/420))
- Previews find a block by its layout key, so a Library element used twice previews each instance ([#420](https://github.com/rickbutterfield/BlockPreview/pull/420))
- The back office client signs in with Umbraco 19's cookies ([#420](https://github.com/rickbutterfield/BlockPreview/pull/420))

### Deprecated
- The `BlockPreviewService` constructor without `IExternalElementResolver`, to be removed in v9 ([#420](https://github.com/rickbutterfield/BlockPreview/pull/420))

### Removed
- **Breaking:** `BlockTypeSettings.Stylesheet`, the `preview/{grid|list|rte}/stylesheet` endpoints and `IBlockPreviewService.GetStylesheetPath`. Use `Stylesheets`, `.../stylesheets` and `GetStylesheetPaths` ([#420](https://github.com/rickbutterfield/BlockPreview/pull/420))
- **Breaking:** Every other member that was marked for removal in v7 ([#420](https://github.com/rickbutterfield/BlockPreview/pull/420))

### Fixed
- Empty image cropper and upload field values no longer log a warning ([#425](https://github.com/rickbutterfield/BlockPreview/pull/425))
- Image cropper values in blocks no longer log an "Invalid content key" stack trace ([#429](https://github.com/rickbutterfield/BlockPreview/pull/429))

---

## v6 (Umbraco 18)

## [6.3.0] - 2026-11-10

### Changed
- `AreaGridColumns` stays null in the preview when a block has none configured, as on the website. It was 12 before, so a view that assumes it is never null needs a fallback ([#412](https://github.com/rickbutterfield/BlockPreview/pull/412))
- A block or area with no stored span falls back to the grid's columns, as Umbraco does ([#412](https://github.com/rickbutterfield/BlockPreview/pull/412), [#415](https://github.com/rickbutterfield/BlockPreview/pull/415))

### Fixed
- A Block Grid inside a Library element previews instead of failing with "does not implement IPublishedContent" ([#389](https://github.com/rickbutterfield/BlockPreview/pull/389))
- A block that isn't created in the current language yet shows its first language's content under the "Create" overlay ([#378](https://github.com/rickbutterfield/BlockPreview/pull/378))
- Blocks inside a Block Grid area get their `GridColumns` and `AreaGridColumns` in the preview ([#395](https://github.com/rickbutterfield/BlockPreview/pull/395))
- Blocks inside a Block Grid area get their settings, and one whose content data is gone is skipped instead of failing the whole preview ([#408](https://github.com/rickbutterfield/BlockPreview/pull/408))
- A ViewComponent whose `InvokeAsync` takes the block and the current page receives both in the preview ([#402](https://github.com/rickbutterfield/BlockPreview/pull/402))
- A new Block Grid block no longer fails to preview when its layout entry hasn't arrived yet ([#380](https://github.com/rickbutterfield/BlockPreview/pull/380), thanks @robertjf)
- Blank optional properties no longer log a "FromEditor returned null" warning ([#400](https://github.com/rickbutterfield/BlockPreview/pull/400))

## [6.2.0] - 2026-10-09

### Added
- `BlockPreviewComposer` is public and sealed, so a site's composer can use `[ComposeAfter(typeof(BlockPreviewComposer))]` ([#348](https://github.com/rickbutterfield/BlockPreview/pull/348), thanks @timoschraa)

### Changed
- A service or enricher that a site registers before BlockPreview's composer runs is kept. BlockPreview's default replaced it before ([#349](https://github.com/rickbutterfield/BlockPreview/pull/349))

### Fixed
- `IsBlockPreviewRequest()` recognises Single Block previews ([#346](https://github.com/rickbutterfield/BlockPreview/pull/346), thanks @robertjf)
- The `BlockPreviewViewResolver` constructor removed in 6.1.0 is back, marked `[Obsolete]` ([#351](https://github.com/rickbutterfield/BlockPreview/pull/351))
- Each default view location is searched once instead of twice ([#362](https://github.com/rickbutterfield/BlockPreview/pull/362))

### Security
- Preview markup is cleaned more thoroughly, and exception text in an error preview is HTML-encoded ([#361](https://github.com/rickbutterfield/BlockPreview/pull/361))

## [6.1.1] - 2026-08-18

### Fixed
- A newly added Block Grid block with areas renders its preview straight away, so nested blocks can be added without saving and reloading ([#335](https://github.com/rickbutterfield/BlockPreview/pull/335))

## [6.1.0] - 2026-07-09

### Changed
- Working out the content type that owns a nested block is shared by all the preview elements ([#320](https://github.com/rickbutterfield/BlockPreview/pull/320))

### Fixed
- Block Grids nested in an element type preview ([#311](https://github.com/rickbutterfield/BlockPreview/pull/311))
- Precompiled block views are found in the Production runtime mode ([#315](https://github.com/rickbutterfield/BlockPreview/pull/315))
- Deleting a block in a nested Block Grid no longer opens the parent block ([#316](https://github.com/rickbutterfield/BlockPreview/pull/316))

## [6.0.2] - 2026-07-01

### Fixed
- The back office loads the new JavaScript after an upgrade, because its `?v=` comes from the package version ([#308](https://github.com/rickbutterfield/BlockPreview/pull/308))

## [6.0.1] - 2026-07-01

### Fixed
- Blocks nested in a Block List preview against the right document ([#305](https://github.com/rickbutterfield/BlockPreview/pull/305))
- Rich Text block previews nested in a side panel render ([#305](https://github.com/rickbutterfield/BlockPreview/pull/305))

## [6.0.0] - 2026-06-25

### Changed
- **Breaking:** Needs Umbraco 18

### Fixed
- Block Grid previews wait for their areas before they render ([#295](https://github.com/rickbutterfield/BlockPreview/pull/295))
- Block List previews nested in a side panel no longer render blank ([#296](https://github.com/rickbutterfield/BlockPreview/pull/296))

---

## v5 (Umbraco 17)

## [5.4.0] - 2026-06-04

### Added
- Hovering a preview shows its element type alias ([#286](https://github.com/rickbutterfield/BlockPreview/pull/286), thanks @timoschraa)
- The preview messages can be localized ([#264](https://github.com/rickbutterfield/BlockPreview/pull/264))

### Changed
- Fewer renders and requests while dragging blocks ([#276](https://github.com/rickbutterfield/BlockPreview/pull/276))
- The settings endpoint caches the element type aliases ([#255](https://github.com/rickbutterfield/BlockPreview/pull/255))
- The fields of `Constants` are constants instead of static fields that can be changed ([#256](https://github.com/rickbutterfield/BlockPreview/pull/256))

### Fixed
- Block Grid previews get their `ColumnSpan` ([#282](https://github.com/rickbutterfield/BlockPreview/pull/282), thanks @stefanstankovic)
- The fallback content is no longer used as `Umbraco.AssignedContentItem` ([#275](https://github.com/rickbutterfield/BlockPreview/pull/275))
- Changed view location settings are picked up without a restart ([#259](https://github.com/rickbutterfield/BlockPreview/pull/259))
- `IsBlockPreviewRequest()` no longer fails when there is no request path ([#258](https://github.com/rickbutterfield/BlockPreview/pull/258))
- Rendering a preview no longer changes the culture of the server's thread ([#262](https://github.com/rickbutterfield/BlockPreview/pull/262))

### Security
- The settings endpoint needs a signed-in back office user ([#260](https://github.com/rickbutterfield/BlockPreview/pull/260))

**New Contributors:** @stefanstankovic ([#282](https://github.com/rickbutterfield/BlockPreview/pull/282)), @timoschraa ([#286](https://github.com/rickbutterfield/BlockPreview/pull/286))

## [5.3.2] - 2026-02-12

### Fixed
- Fix concurrent block preview rendering producing empty strings or ObjectDisposedException by caching view paths instead of ViewEngineResult objects (shared IRazorPage race condition)
- Fix frontend preview elements treating empty API responses as loading forever (`if (data)` to `if (data != null)`)
- Add concurrency-limited request queue (max 3) to prevent overwhelming the server with simultaneous preview requests
- Add stale response protection to prevent outdated API responses from overwriting newer previews
- Add retry with child service scope for ObjectDisposedException during Razor view rendering
- Add diagnostic logging throughout BlockViewRenderer and BlockDataConverter for easier troubleshooting
- Protect BlockDataConverter.ConvertPropertyValue against exceptions from FromEditor, preserving original value on failure

## [5.3.1] - 2026-02-12

### Fixed
- Resolve ambiguous constructor error in BlockPreviewService

## [5.3.0] - 2026-02-12

### Added
- Cached view resolution for improved performance
- Specific error message when ModelsBuilder is not configured
- Acceptance tests suite with Playwright ([#245](https://github.com/rickbutterfield/BlockPreview/pull/245))

### Fixed
- Stop data-block-preview-link clicks from bubbling to parent blocks ([#246](https://github.com/rickbutterfield/BlockPreview/pull/246))
- Block non-edit action bar clicks from propagating to parent block
- Fix slider values ([#244](https://github.com/rickbutterfield/BlockPreview/pull/244))
- Return 200 OK instead of 404 when no stylesheets are configured ([#243](https://github.com/rickbutterfield/BlockPreview/pull/243))
- Use single configured language as culture fallback for block previews ([#242](https://github.com/rickbutterfield/BlockPreview/pull/242))
- Fix IsBlockPreviewRequest check by removing unreliable IsBackOfficeRequest check ([#241](https://github.com/rickbutterfield/BlockPreview/pull/241))

## [5.2.1] - 2026-01-23

### Fixed
- Fix RTE blocks stylesheet loading to match BlockGrid/BlockList behavior ([#226](https://github.com/rickbutterfield/BlockPreview/pull/226))

## [5.2.0] - 2026-01-22

### Added
- Adds IBlockPreviewResponseEnricher ([#218](https://github.com/rickbutterfield/BlockPreview/pull/218))
- Add IgnoredContentTypes support to BlockPreview config for excluding element types from previews ([82133cc](https://github.com/rickbutterfield/BlockPreview/commit/82133cc565ec2e37ccf66292844494afa36b6f9b))

### Fixed
- Fixes #220 for v5 ([#221](https://github.com/rickbutterfield/BlockPreview/pull/221))

**New Contributors:** @lakesol ([#221](https://github.com/rickbutterfield/BlockPreview/pull/221)), @skttl ([#218](https://github.com/rickbutterfield/BlockPreview/pull/218))

## [5.1.0] - 2026-01-08

### Added
- Add support for multiple stylesheets per block type ([#209](https://github.com/rickbutterfield/BlockPreview/pull/209))
- Add async CreateViewDataAsync method with sync fallback ([#212](https://github.com/rickbutterfield/BlockPreview/pull/212))

### Changed
- Remove custom sort mode and upgrade to Umbraco 17.1.0-rc ([#211](https://github.com/rickbutterfield/BlockPreview/pull/211))

### Fixed
- Workaround for empty unique variable editing blockgrid / blocklist ([#214](https://github.com/rickbutterfield/BlockPreview/pull/214))
- Fix for #179

**New Contributors:** @Copilot ([#175](https://github.com/rickbutterfield/BlockPreview/pull/175)), @GianniDPC ([#214](https://github.com/rickbutterfield/BlockPreview/pull/214))

## [5.0.0] - 2025-11-27

### Added
- Added features that allow consumers to customise View Location and runtime stylesheet loading ([#116](https://github.com/rickbutterfield/BlockPreview/pull/116))
- Add Claude Code GitHub Workflow ([#187](https://github.com/rickbutterfield/BlockPreview/pull/187))

### Changed
- Project restructure ([#178](https://github.com/rickbutterfield/BlockPreview/pull/178))

**New Contributors:** @BenWhite27 ([#116](https://github.com/rickbutterfield/BlockPreview/pull/116))

---

## v4 (Umbraco 16)

## [4.2.2] - 2026-02-12

### Fixed
- Fix concurrent block preview rendering producing empty strings or ObjectDisposedException by caching view paths instead of ViewEngineResult objects

## [4.2.1] - 2026-02-12

### Fixed
- Resolve ambiguous constructor error in BlockPreviewService

## [4.2.0] - 2026-02-12

### Added
- Sort mode property action for block grid

### Fixed
- Stop data-block-preview-link clicks from bubbling to parent blocks
- Block non-edit action bar clicks from propagating to parent block
- Return 200 OK instead of 404 when no stylesheets are configured
- Use single configured language as culture fallback for block previews
- Remove unreliable IsBackOfficeRequest check from IsBlockPreviewRequest
- Use generic CMS property editor conversion and fix preview errors

### Changed
- Use UMB_CONTENT_WORKSPACE_CONTEXT for broader workspace compatibility
- Extract services from BlockPreviewService (IBlockModelFactory, IBlockViewRenderer, IBlockDataConverter)
- Cached view resolution for improved performance

## [4.1.1] - 2026-01-23

### Fixed
- Fix RTE blocks stylesheet loading to match BlockGrid/BlockList behavior
- Stop unnecessary calls to stylesheet API when `documentTypeUnique` is undefined ([#226](https://github.com/rickbutterfield/BlockPreview/pull/226))

## [4.1.0] - 2026-01-22

### Added
- Add IBlockPreviewResponseEnricher
- Add IgnoredContentTypes support to BlockPreview config for excluding element types from previews
- Add support for multiple stylesheets per block type
- Add async CreateViewDataAsync method with sync fallback
- Cache busting for App_Plugins

### Changed
- Reinstate sort mode for v16

### Fixed
- Fixes #220
- Workaround for empty unique variable editing blockgrid / blocklist
- Fix for #179

## [4.0.7] - 2025-11-28

### Fixed
- Resolve #179 for v4

## [4.0.6] - 2025-11-27

### Changed
- Project restructure

---

**Full Changelog**: https://github.com/rickbutterfield/BlockPreview/releases

[Unreleased]: https://github.com/rickbutterfield/BlockPreview/compare/release-7.1.0...HEAD
[7.1.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-7.0.0...release-7.1.0
[7.0.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-6.3.0...release-7.0.0
[6.3.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-6.2.0...release-6.3.0
[6.2.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-6.1.1...release-6.2.0
[6.1.1]: https://github.com/rickbutterfield/BlockPreview/compare/release-6.1.0...release-6.1.1
[6.1.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-6.0.2...release-6.1.0
[6.0.2]: https://github.com/rickbutterfield/BlockPreview/compare/release-6.0.1...release-6.0.2
[6.0.1]: https://github.com/rickbutterfield/BlockPreview/compare/release-6.0.0...release-6.0.1
[6.0.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-5.4.0...release-6.0.0
[5.4.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-5.3.2...release-5.4.0
[5.3.2]: https://github.com/rickbutterfield/BlockPreview/compare/release-5.3.1...release-5.3.2
[5.3.1]: https://github.com/rickbutterfield/BlockPreview/compare/release-5.3.0...release-5.3.1
[5.3.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-5.2.1...release-5.3.0
[5.2.1]: https://github.com/rickbutterfield/BlockPreview/compare/release-5.2.0...release-5.2.1
[5.2.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-5.1.0...release-5.2.0
[5.1.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-5.0.0...release-5.1.0
[5.0.0]: https://github.com/rickbutterfield/BlockPreview/compare/v4.0.5...release-5.0.0
[4.2.2]: https://github.com/rickbutterfield/BlockPreview/compare/release-4.2.1...release-4.2.2
[4.2.1]: https://github.com/rickbutterfield/BlockPreview/compare/release-4.2.0...release-4.2.1
[4.2.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-4.1.1...release-4.2.0
[4.1.1]: https://github.com/rickbutterfield/BlockPreview/compare/release-4.1.0...release-4.1.1
[4.1.0]: https://github.com/rickbutterfield/BlockPreview/compare/release-4.0.7...release-4.1.0
[4.0.7]: https://github.com/rickbutterfield/BlockPreview/compare/release-4.0.6...release-4.0.7
[4.0.6]: https://github.com/rickbutterfield/BlockPreview/compare/v4.0.5...release-4.0.6
