import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import responsiveImages from './src/integrations/responsive-images.mjs';

export default defineConfig({
  site: 'https://keramikamartic.hr',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap({ filter: (page) => !page.includes('/404') && !page.includes('/ponuda/') }), responsiveImages()],
});
