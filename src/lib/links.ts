/**
 * The site is two HTML pages: the home page at the root and the docs at docs/.
 * `root` is the relative path from the current page back to the site root ('' or '../'),
 * so links work on GitHub Pages under /glance/ and from any other folder.
 */
export const link = (root: string, h: string) =>
  h.startsWith('#') ? (root ? `${root}index.html${h}` : h) : `${root}${h}`

export const docs = (root: string, slug = '') => `${root}docs/index.html${slug ? `#${slug}` : ''}`
