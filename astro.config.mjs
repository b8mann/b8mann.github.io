import { defineConfig } from 'astro/config';

export default defineConfig({
  // Change this if you rename the repository or add a custom domain.
  site: 'https://b8mann.github.io',
  devToolbar: { enabled: false },
  // Keep scripts in files so the content security policy can forbid inline ones.
  vite: { build: { assetsInlineLimit: 0 } },
});
