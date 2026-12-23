# CLAUDE.md - BlockPreview v5

## Overview

**BlockPreview** is an Umbraco community package that enables rich HTML backoffice previews for Block Grid, Block List, and Rich Text editors.

**Technologies:**
- .NET 10 (C#) - Backend library and API
- TypeScript/Lit - Frontend UI components (Umbraco backoffice extension)
- Vite - Frontend build tooling

**Target Platform:** Umbraco CMS v17+

**Package:** [Umbraco.Community.BlockPreview on NuGet](https://www.nuget.org/packages/Umbraco.Community.BlockPreview)

---

## Repository Structure

```
/src                    - Source projects
  /Umbraco.Community.BlockPreview       - Main .NET library (RCL)
  /Umbraco.Community.BlockPreview.UI    - TypeScript frontend (Lit components)
/examples               - Example/test sites
  /Umbraco.Community.BlockPreview.TestSite  - Umbraco 17 test site
/tools                  - Build utilities
  /Umbraco.Community.BlockPreview.SchemaGenerator - JSON schema generator
/docs                   - Documentation
/.github                - CI/CD workflows, README, assets
```

**Project Dependencies:**
- `Umbraco.Community.BlockPreview` references `Umbraco.Community.BlockPreview.UI` (embeds compiled JS assets)
- `TestSite` references `Umbraco.Community.BlockPreview` for local development

---

## Build Commands

**Full Solution:**
```bash
dotnet build Umbraco.Community.BlockPreview.sln
```

**Main Package (Release):**
```bash
dotnet build src/Umbraco.Community.BlockPreview/Umbraco.Community.BlockPreview.csproj --configuration Release
dotnet build examples/Umbraco.Community.BlockPreview.TestSite/Umbraco.Community.BlockPreview.TestSite.csproj
```

**Frontend Assets:**
```bash
cd src/Umbraco.Community.BlockPreview.UI

# Install dependencies (requires Node.js >=22.12.0)
npm install

# Development mode with hot reload
npm run dev

# Build for production
npm run build
```

**Run Test Site:**
```bash
dotnet run --project examples/Umbraco.Community.BlockPreview.TestSite
```

The test site serves HTTPS on a port of its own for each git worktree ([Umbraco.Community.WorktreeDevPort](https://github.com/mattbrailsford/Umbraco.Community.WorktreeDevPort)): the main checkout gets `44355`, linked worktrees get one from `44300` up. Run `git wdp-port` in a worktree for its port; it prints nothing until the site has run once. The SQLite database lives inside the worktree (`umbraco/Data/`), so worktrees never share data. The acceptance tests (`npm run config`) and `npm run generate` read the same port. `npm run generate` also needs Node to trust the .NET dev certificate (`dotnet dev-certs https --trust`) or `NODE_TLS_REJECT_UNAUTHORIZED=0`.

Test site credentials:
- Username: `admin@example.com`
- Password: `1234567890`

---

## Versioning

Uses [Nerdbank.GitVersioning](https://github.com/dotnet/Nerdbank.GitVersioning) for automatic versioning.

- Version defined in `version.json`
- Release tags: `release-{version}` (e.g., `release-5.5.1`)
- Release branches: `release/{version}`

**Cutting a release:**
1. Branch `release/{version}` off `vX/dev`.
2. Set the version in `version.json`, `src/Umbraco.Community.BlockPreview.UI/package.json`, and `package-lock.json`. Run `npm run build` so the package manifest restamps. Update the version in the install commands in the README and `docs/getting-started.md`.
3. In the repo root, run `npm run changelog -- {version}`, then reword the new entries for people who use the package. Keep each entry's PR number. Use the finished section for the GitHub release notes.
4. PR that branch into `vX/main` and merge.
5. Tag `release-{version}` on `vX/main` and push the tag. **The tag is what publishes.**

The published version comes from `version.json` on the tagged commit, not from the tag name. Keep the two in step.

---

## Teamwork & Collaboration

**Branching:**
- Main branch: `v5/main`
- Development branch: `v5/dev`
- Feature branches merged via PR to `v5/dev`

**Commit messages and PR titles:** [Conventional Commits](https://www.conventionalcommits.org/), `<type>(<optional scope>): <description>`
- Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `perf`, `build`, `ci`, `revert`, plus `release` for release PRs (`release: 5.7.0`). Add `!` for a breaking change.
- Rules live in `commitlint.config.mjs`. The `commit-msg` hook in `.githooks` uses them locally (turn it on once per clone with `npm run setup` in the repo root), and `conventional-commits.yml` uses them on PRs: a bad title fails, bad commits only warn.
- When the check warns about commits, squash-merge the PR so its title becomes the commit message.
- `feat`, `fix`, `perf` and `revert` PR titles become changelog entries (`npm run changelog`, `scripts/changelog.mjs`), so word them for people who use the package. The scopes `security`, `deprecated`, `removed` and `changed` pick the section, as in `fix(security): ...`. Use the scope `test site` for a change that isn't in the package.
- Ports keep the original title and commit messages, so `fix: ...` rather than `Port #413 to v6: ...`.

**Feature plans:** Each planned feature has a folder at `docs/plans/<feature-slug>/`, starting with `BRIEF.md`. It stays uncommitted until the feature is built.

**CI/CD:**
- `release.yml` - Builds and pushes to NuGet. Triggers on `release-*` **tags only**, plus manual dispatch. Pushing a `release/*` branch does *not* publish; that trigger was removed in 9556dec because cutting a release created both a branch and a tag and fired the publish twice.
- `codeql.yml` - Security scanning
- `publish-docs-site.yml` - Publishes the documentation site (it lives in `/website` on the default branch) when the docs change on `v5/main`
- `conventional-commits.yml` - Checks PR titles and commit messages

**Contributing:** See `.github/CONTRIBUTING.md`
- Fork repository, create PR with changes
- Issues for bugs/feature discussions

---

## Quick Reference

**Key Directories:**
| Path | Description |
|------|-------------|
| `/src` | Source code |
| `/examples` | Test site |
| `/tools` | Build utilities |
| `/docs` | Documentation |

**Projects:**
| Project | Type | Description |
|---------|------|-------------|
| `Umbraco.Community.BlockPreview` | .NET RCL | Main package library |
| `Umbraco.Community.BlockPreview.UI` | TypeScript/Vite | Backoffice UI components |
| `Umbraco.Community.BlockPreview.TestSite` | .NET Web | Development test site |
| `Umbraco.Community.BlockPreview.SchemaGenerator` | .NET Console | appsettings JSON schema generator |

**Documentation:**
- Published at https://rickbutterfield.github.io/BlockPreview/v5/
- [Getting Started](/docs/getting-started.md)
- [Usage Guide](/docs/usage.md)
- [Configuration Guide](/docs/configuration.md)
- [Advanced Customization](/docs/advanced-customization.md)
- The README is only an overview, and is also the package's NuGet page, so its links must be absolute. Put detail in `/docs`.

---

## Avoiding Breaking Changes

No binary breaking changes within a major version: anything public in a released `X.y.z` must still compile and bind in every later `X.*` release. These patterns are adapted from [Umbraco CMS's CLAUDE.md](https://github.com/umbraco/Umbraco-CMS/blob/main/CLAUDE.md#6-avoiding-breaking-changes).

**Package validation** (`EnablePackageValidation` in `Directory.Build.props`) checks the package against the `X.0.0` release on every pack. It only protects APIs that existed in `X.0.0`. Types and members added in later minors aren't covered, so apply these rules by hand to anything public that has shipped.

### Obsolete constructor + new constructor
When a public class needs different dependencies, keep the old constructor, mark it `[Obsolete]`, and make it call the new one. Resolve any new dependencies with `StaticServiceProvider`. Dependencies the class no longer needs are simply ignored.

```csharp
[Obsolete("Use the constructor with all parameters instead. Scheduled for removal in v7.")]
public MyService(IDependencyA depA)
    : this(depA, StaticServiceProvider.Instance.GetRequiredService<IDependencyB>())
{
}

[ActivatorUtilitiesConstructor]
public MyService(IDependencyA depA, IDependencyB depB) { ... }
```

- DI must use the **new** constructor. Microsoft DI picks the longest constructor it can satisfy, which is often the obsolete one. So mark the new constructor `[ActivatorUtilitiesConstructor]` and register the service with `ActivatorUtilities.CreateInstance<T>(sp)`.
- Examples: `BlockPreviewApiController` (added `IBlockPreviewResponseEnricher`) and `BlockPreviewViewResolver` (dropped `IWebHostEnvironment`).

### Obsolete method + new overload
When a public method's signature needs to change, add the new overload and mark the old one `[Obsolete]`. The old one should call the new one with sensible defaults, and nothing in this repo should still call the obsolete one.

### Default interface implementation
When adding a member to a public interface, give it a default implementation so that external implementations keep compiling. In order of preference, the default should:
1. Use the interface's existing members, even if the result isn't optimal.
2. Return a sensible default, such as an empty collection or `null`.
3. Throw `NotImplementedException`, if there's no reasonable default.

Add `// TODO (v{X+1}): Remove the default implementation.` above it. Examples: `IBlockPreviewService.RenderSingleBlock` (falls back to `RenderListBlock`) and `IBlockPreviewService.GetStylesheetPaths` (wraps `GetStylesheetPath`).

### General rules
- Anything marked `[Obsolete]` stays for at least one full major version: if it's obsoleted in vN, the earliest it can be removed is vN+2. Every `[Obsolete]` message ends with `Scheduled for removal in v{N+2}.`, where N is the major version in `version.json`.
- When one obsolete member has to call another, wrap the call in `#pragma warning disable CS0618` / `restore CS0618`.
- Changing a public type from `internal` to `public` is an additive change, but after that it's a public API that's covered by these rules. Seal it unless it's meant to be inherited from.

---

## Architecture Notes

**Razor view caching:** Never cache `ViewEngineResult` objects. ASP.NET Core's `RazorView` holds a single `IRazorPage` with mutable state (`ViewContext`, `Output`) that is set during `RenderAsync`. Caching the `ViewEngineResult` shares the page across concurrent requests, causing race conditions (empty renders, `ObjectDisposedException`). Cache the resolved view **path** instead and call `_razorViewEngine.GetView(path)` per request to get a fresh `RazorView`/`IRazorPage`.

**Debugging approach:** When investigating rendering bugs, add diagnostic logging first before building fixes. Symptoms like empty strings, disposed object exceptions, and load-dependent failures can all stem from a single shared-state concurrency bug. Log the actual exception types and locations to avoid misdiagnosing the root cause.

---

## Issue tracker
- Type: GitHub Issues
- Location: rickbutterfield/BlockPreview (same repo as the source)
- Access: `gh` CLI (`gh issue ... -R rickbutterfield/BlockPreview`)
- State labels: default
- Needs-info timeout: 30 days
