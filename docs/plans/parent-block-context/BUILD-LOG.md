# Build log: Parent block context in nested previews

Built on `v5/feature/208-parent-block-context`, off v5/dev 76a06ca.

- **T1 Server:** 370 .NET tests pass, package validation included.
- **T2 Backoffice:** 178 UI tests pass, `tsc` is clean.
- **T3 Test site:** 14 of 14 browser tests pass, 3 of them new. The new ones fail with the refresh or the parent turned
  off. Six public pages return 200.
- **T4 Docs:** `docs/advanced-customization.md`, "Reading the parent block".
- **Review:** first round failed on one important finding (a parent with unreadable data broke the previews inside it) and six
  minor ones. All fixed. The second round passed with one more minor finding, also fixed, with a test.

For the release notes: a site that fully replaces `IBlockPreviewService`, and takes the first layout entry as the previewed
block, now gets the parent's entry for a nested block.
