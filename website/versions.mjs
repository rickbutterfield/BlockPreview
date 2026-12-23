export const site = 'https://rickbutterfield.github.io';
export const root = '/BlockPreview';

/** Newest first. The first is served at the root of the site, the others at /{id}/. */
export const versions = [
  { id: 'v7', umbraco: 19 },
  { id: 'v6', umbraco: 18 },
  { id: 'v5', umbraco: 17 },
];

export const latest = versions[0].id;
export const basePath = (id) => (id === latest ? root : `${root}/${id}`);
