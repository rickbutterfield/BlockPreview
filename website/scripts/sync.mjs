// Writes one version's pages to .work/{version}, turning GitHub Markdown into Starlight Markdown.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { basePath } from '#versions';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const website = new URL('../', import.meta.url);
const github = 'https://github.com/rickbutterfield/BlockPreview';

const pages = {
  '.github/README.md': { slug: '', title: 'BlockPreview', description: 'Rich HTML previews for the Umbraco Block Grid, Block List and Rich Text editors.', body: gettingStarted },
  'docs/usage.md': { slug: 'usage', description: 'Use BlockPreview in your views, ViewComponents and front-end JavaScript.' },
  'docs/configuration.md': { slug: 'configuration', description: 'Options, custom view locations, stylesheets and Production deployments.' },
  'docs/advanced-customization.md': { slug: 'advanced-customization', description: 'Custom preview services, enrichers and replaceable services.' },
  'CHANGELOG.md': { slug: 'changelog', description: 'What changed in each release.', body: changelog, tableOfContents: { maxHeadingLevel: 2 }, pagefind: false },
};

export const sources = Object.keys(pages);

/** With local, reads the files in this checkout. Otherwise reads them from the version's released branch. */
export function sync(id, { local = false } = {}) {
  const read = (path) =>
    (local ? readFileSync(new URL(path, `file://${repo}`), 'utf8') : execFileSync('git', ['-C', repo, 'show', `origin/${id}/main:${path}`], { encoding: 'utf8', maxBuffer: 1e8 }))
      .replace(/\r\n/g, '\n');

  const work = new URL(`.work/${id}/`, website);
  const docs = new URL('content/docs/', work);
  rmSync(docs, { recursive: true, force: true });
  mkdirSync(docs, { recursive: true });
  cpSync(new URL('src/content.config.ts', website), new URL('content.config.ts', work));

  for (const [path, { slug, title, body = withoutTitle, ...data }] of Object.entries(pages)) {
    const markdown = read(path);
    const frontmatter = { title: title ?? markdown.match(/^# (.+)$/m)[1], ...data, editUrl: `${github}/edit/${id}/dev/${path}` };
    const yaml = Object.entries(frontmatter).map(([key, value]) => `${key}: ${JSON.stringify(value)}\n`).join('');
    writeFileSync(new URL(`${slug || 'index'}.md`, docs), `---\n${yaml}---\n\n${convert(body(markdown), path, id)}`);
  }
}

function withoutTitle(markdown) {
  return markdown.replace(/^# .+\n+/m, '');
}

function gettingStarted(readme) {
  const find = (what, pattern) => {
    const match = readme.match(pattern);
    if (!match) throw new Error(`The README has no "${what}", which the docs site's home page is made from.`);
    return match[1].trim();
  };
  const section = (name) => `## ${name}\n\n${find(`## ${name}`, new RegExp(`^## ${name}\\n([\\s\\S]*?)(?=^## )`, 'm'))}`;
  return [
    find('**BlockPreview** introduction', /^(\*\*BlockPreview\*\* .+)$/m),
    ...['See it in action', 'Installation', 'Supported Versions', 'Quick Start'].map(section),
  ].join('\n\n') + '\n';
}

function changelog(markdown) {
  return markdown
    .slice(markdown.search(/^## /m))
    .replace(/^## \[Unreleased\]\n+(?=## )/m, '')
    .replace(/^## \[([^\]]+)\]/gm, '## $1');
}

const asides = { NOTE: 'note', TIP: 'tip', IMPORTANT: 'note[Important]', WARNING: 'caution', CAUTION: 'danger' };

function convert(markdown, path, id) {
  const link = (target) => {
    const [, file, hash = ''] = target.match(/^([^#]*)(#.*)?$/);
    const resolved = file.startsWith('/') ? file.slice(1) : posix.join(posix.dirname(path), file);
    const page = pages[resolved];
    return page ? `${basePath(id)}/${page.slug && `${page.slug}/`}${hash}` : `${github}/blob/${id}/main/${resolved}${hash}`;
  };
  // Leave fenced and inline code alone.
  return markdown
    .split(/(^```[^\n]*\n[\s\S]*?^```[ \t]*$|`+[^`\n]+`+)/m)
    .map((text, i) => (i % 2 ? text : text.replace(/\]\((?![a-z]+:|#)([^)\s]+)\)/g, (_, target) => `](${link(target)})`)))
    .join('')
    .replace(/^> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n((?:>.*(?:\n|$))*)/gm,
      (_, type, body) => `:::${asides[type]}\n${body.replace(/^> ?/gm, '').trimEnd()}\n:::\n`);
}
