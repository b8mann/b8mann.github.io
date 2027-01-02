import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
  // Change this if you rename the repository or add a custom domain.
  site: 'https://b8mann.github.io',
  // The app was called Lookahead Reader until 2 January 2027.
  redirects: { '/projects/lookahead-reader': '/projects/raconteur-reader/' },
  integrations: [mdx()], // project pages can hold diagrams
  devToolbar: { enabled: false },
  // Keep scripts in files so the content security policy can forbid inline ones.
  vite: { build: { assetsInlineLimit: 0 } },
});
