# Contributing Guidelines

Contributions to this package are most welcome! 

To raise a new bug, create an issue on the GitHub repository. To fix a bug or add new features, fork the repository and send a pull request with your changes. Feel free to add ideas to the repository's issues list if you would to discuss anything related to the library.

### Using the test sites
The repo comes with a test site for Umbraco 19, already set up with uSync. Use the following credentials to log into the back office:

```
Username: admin@example.com
Password: 1234567890
```

### Commit messages
Commits and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <description>

fix: stop warning for empty image cropper values
feat!: support Umbraco 19
```

Use one of these types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `perf`, `build`, `ci`, `revert` or `release` (for release pull requests). Put `!` before the colon for a breaking change.

A check on every pull request fails if the title doesn't follow this. If only the commits don't, it just warns, and we'll squash-merge using the title, so there's no need to rewrite them.

To check messages as you commit, run this once from the root of the repo (needs Node.js 22.12 or later):

```
npm run setup
```

### Changelog
[`CHANGELOG.md`](../CHANGELOG.md) follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and is filled in from pull request titles, so you don't need to edit it. Write the title for someone who uses the package:

| Title | Section |
|---|---|
| `feat: ...` | Added |
| `fix: ...` | Fixed |
| `perf: ...`, `revert: ...`, or any type with `!` | Changed |
| Scope `security`, `deprecated`, `removed` or `changed`, such as `fix(security): ...` | The section of that name |
| Any other type, or the scope `test site` | Left out |

To see what the next release has so far, run `npm run changelog` from the root of the repo. It adds anything missing to `[Unreleased]`, and leaves entries that are already there alone.

### Documentation
The [documentation site](https://rickbutterfield.github.io/BlockPreview/) is built from the Markdown in [`/docs`](../docs) and the changelog, so edit those. To see your changes on the site, follow [`website/README.md`](../website/README.md).

### Who do I talk to?
This project is maintained by [Rick Butterfield](https://rickbutterfield.dev) and contributors. If you have any questions about the project please get in touch on [Bluesky](https://bsky.app/profile/rickbutterfield), or by raising an issue on GitHub.