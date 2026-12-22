# Contributing Guidelines

Contributions to this package are most welcome! 

To raise a new bug, create an issue on the GitHub repository. To fix a bug or add new features, fork the repository and send a pull request with your changes. Feel free to add ideas to the repository's issues list if you would to discuss anything related to the library.

### Using the test sites
The repo comes with test sites for Umbraco 10, 11, 12 and 13. Use the following credentials to log into the back office:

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

### Who do I talk to?
This project is maintained by [Rick Butterfield](https://github.com/rickbutterfield) and contributors. If you have any questions about the project please get in touch on [Twitter](https://twitter.com/rickbutterfield), or by raising an issue on GitHub.