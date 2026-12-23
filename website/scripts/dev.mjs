// Serves this checkout's own docs, and updates the site as they're edited.
import { watchFile } from 'node:fs';
import { dev } from 'astro';
import { latest } from '#versions';
import { sources, sync } from './sync.mjs';

const update = () => sync(latest, { local: true });
update();
for (const source of sources) watchFile(new URL(`../../${source}`, import.meta.url), { interval: 500 }, update);

process.env.DOCS_VERSION = latest;
await dev({ root: '.' });
