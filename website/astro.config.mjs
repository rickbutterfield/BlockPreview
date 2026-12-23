import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import { basePath, latest, site } from '#versions';

// Each version is a separate build, so its search and navigation only cover that version.
const id = process.env.DOCS_VERSION ?? latest;

export default defineConfig({
  site,
  base: basePath(id),
  srcDir: `.work/${id}`,
  outDir: `.build/${id}`,
  cacheDir: `.cache/${id}`,
  vite: { define: { 'import.meta.env.DOCS_VERSION': JSON.stringify(id) } },
  integrations: [
    starlight({
      title: 'BlockPreview',
      logo: { src: './src/assets/icon.svg' },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/rickbutterfield/BlockPreview' }],
      customCss: ['./src/styles/theme.css'],
      components: { SiteTitle: './src/components/SiteTitle.astro', Banner: './src/components/Banner.astro' },
      sidebar: [
        { label: 'Getting started', link: '/' },
        'usage',
        'configuration',
        'advanced-customization',
        'changelog',
      ],
      plugins: [starlightLinksValidator()],
    }),
  ],
});
