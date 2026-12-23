# Plan: Parent block context in nested previews

Version 5 only. Ports to v6 and v7 follow once this is merged, with the v7 differences in `ARCHITECTURE.md`.

## Server

- [x] **T1** - story: S1 (AC1-AC4, AC6, AC8-AC10), S3 (AC2). Find the block's own layout entry, its parent and its
  area in the posted layout, at any depth. Add the three `BlockPreviewContext` properties and fill the view data.
  Acceptance: new unit tests pass, and the changed `GetMatchingGridLayout_AreaChild` test. Package validation passes.
  depends-on: none

## Backoffice

- [x] **T2** - story: S2 (AC1-AC5), S1 (AC5, AC9). `parent-layout.ts`, the wrapped layout, and the delayed refresh.
  Acceptance: `parent-layout.test.ts` and element tests pass, `tsc` is clean.
  depends-on: none

## Test site

- [x] **T3** - **wire: nested preview into the test site.** story: S1 (AC1, AC3, AC5, AC7), S2 (AC1, AC5), S3 (AC1). The headline
  reads its section's contrast setting. Inline Section gets section settings. New acceptance spec.
  Acceptance: the spec passes in a browser and fails without T1 or T2. The full acceptance suite passes, and the
  public pages return 200.
  depends-on: T1, T2

## Docs

- [x] **T4** - story: S1. `docs/advanced-customization.md`: the values, the #208 example, the public-site line, and R15's limit.
  Acceptance: the example is the code the test site runs.
  depends-on: T3
