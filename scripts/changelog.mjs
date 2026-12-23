// Fills in CHANGELOG.md from the titles of the merged pull requests, which follow Conventional Commits.
//
//   npm run changelog            adds what has been merged since the last release to [Unreleased]
//   npm run changelog -- 5.9.0   does the same, then turns [Unreleased] into [5.9.0] with today's date
//
// Run it as often as you like: a pull request already in the section is left alone, so entries can be
// reworded by hand as long as they keep their #number.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const REPO = 'https://github.com/rickbutterfield/BlockPreview';
const SECTIONS = ['Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security'];

// Types that aren't here (docs, test, ci, build, chore, refactor...) don't reach people who install the package.
const SECTION_BY_TYPE = { feat: 'Added', fix: 'Fixed', perf: 'Changed', revert: 'Changed' };
// A scope can pick the section instead: `fix(security): ...`, `feat(removed)!: ...`.
const SECTION_BY_SCOPE = { security: 'Security', deprecated: 'Deprecated', removed: 'Removed', changed: 'Changed' };
// Whatever the type, these scopes aren't in the package.
const SKIPPED_SCOPES = ['test site'];

const root = fileURLToPath(new URL('..', import.meta.url));
const file = `${root}CHANGELOG.md`;
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const fail = (message) => {
    console.error(message);
    process.exit(1);
};

const version = process.argv[2];
if (version && !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) fail(`"${version}" isn't a version. Use it like: npm run changelog -- 5.9.0`);

let changelog = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
if (version && changelog.includes(`\n## [${version}]`)) fail(`CHANGELOG.md already has a [${version}] section.`);

const previous = changelog.match(/^## \[(\d[^\]]*)\]/m)?.[1];
if (!previous) fail('CHANGELOG.md has no released version to start from.');

try {
    git('rev-parse', '--verify', '--quiet', `refs/tags/release-${previous}`);
} catch {
    fail(`There's no release-${previous} tag here. Run "git fetch --tags", or release ${previous} first.`);
}

/** The pull requests merged since the last release, oldest first, whether merged or squashed. */
function mergedPullRequests() {
    const log = git('log', '--first-parent', '--reverse', '--format=%s%x1f%b%x1e', `release-${previous}..HEAD`);
    return log.split('\x1e').flatMap((entry) => {
        const [subject, body = ''] = entry.trim().split('\x1f');
        const merge = subject.match(/^Merge pull request #(\d+) /);
        if (merge) return [{ number: merge[1], title: body.trim().split('\n')[0], body }];
        const squash = subject.match(/^(.*) \(#(\d+)\)$/);
        return squash ? [{ number: squash[2], title: squash[1], body }] : [];
    });
}

/** The section and text for a pull request, or null when it doesn't belong in the changelog. */
function toEntry({ number, title, body }) {
    const match = title.match(/^(\w+)(?:\((.*)\))?(!)?: (.*)$/);
    if (!match) {
        console.warn(`Skipped #${number}, its title isn't a Conventional Commit: ${title}`);
        return null;
    }
    const [, type, scope, bang, subject] = match;
    const breaking = Boolean(bang) || /^BREAKING[ -]CHANGE: /m.test(body);
    if (type === 'release' || SKIPPED_SCOPES.includes(scope)) return null;

    const section = SECTION_BY_SCOPE[scope] ?? (breaking ? 'Changed' : SECTION_BY_TYPE[type]);
    if (!section) return null;

    // Drop issue numbers at the end of the title, `(#426)`: the pull request links to them.
    const text = (subject.charAt(0).toUpperCase() + subject.slice(1)).replace(/(?: \((?:#\d+(?:, )?)+\))+$/, '');
    return { section, number, line: `- ${breaking ? '**Breaking:** ' : ''}${text} ([#${number}](${REPO}/pull/${number}))` };
}

/** Splits a version's text into its `### Section` lists, keeping anything written above them. */
function parseSections(text) {
    const [intro, ...parts] = text.split(/^### /m);
    const sections = new Map(parts.map((part) => [part.slice(0, part.indexOf('\n')).trim(), part.slice(part.indexOf('\n') + 1).trim()]));
    return { intro: intro.trim(), sections };
}

const UNRELEASED = '## [Unreleased]\n';
if (!changelog.includes(UNRELEASED)) changelog = changelog.replace(/^## \[/m, `${UNRELEASED}\n## [`);

const start = changelog.indexOf(UNRELEASED) + UNRELEASED.length;
const end = changelog.indexOf('\n## ', start) + 1;
const { intro, sections } = parseSections(changelog.slice(start, end));

const existing = changelog.slice(start, end);
const added = mergedPullRequests()
    .map(toEntry)
    .filter((entry) => entry && !new RegExp(`#${entry.number}\\b`).test(existing));
for (const { section, line } of added) {
    sections.set(section, [sections.get(section), line].filter(Boolean).join('\n'));
}

// Keep a Changelog's order first, then any other heading that was added by hand.
const names = [...SECTIONS.filter((name) => sections.has(name)), ...[...sections.keys()].filter((name) => !SECTIONS.includes(name))];
const content = [intro, ...names.map((name) => `### ${name}\n${sections.get(name)}`)].filter(Boolean).join('\n\n');
if (version && !content) fail('Nothing to release: [Unreleased] is empty.');

const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
const heading = version ? `${UNRELEASED}\n## [${version}] - ${today}\n` : UNRELEASED;
changelog = `${changelog.slice(0, start - UNRELEASED.length)}${heading}${content ? `\n${content}\n` : ''}\n${changelog.slice(end)}`;

// The compare links at the bottom.
const compare = (from, to) => `${REPO}/compare/${from}...${to}`;
const links = [`[Unreleased]: ${compare(`release-${version ?? previous}`, 'HEAD')}`];
if (version) links.push(`[${version}]: ${compare(`release-${previous}`, `release-${version}`)}`);
changelog = changelog.replace(/^\[Unreleased\]: .*\n/m, '').replace(/^\[\d[^\]]*\]: /m, (first) => `${links.join('\n')}\n${first}`);

writeFileSync(file, changelog);
console.log(`Added ${added.length} ${added.length === 1 ? 'entry' : 'entries'} to [${version ?? 'Unreleased'}]. Read them through before you commit.`);
