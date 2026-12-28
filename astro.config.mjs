import { defineConfig } from 'astro/config';
// Endereço do site: SITE_URL (domínio próprio, se houver) ou o endereço de produção que a Vercel informa no build.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL || (vercel ? `https://${vercel}` : undefined);
export default defineConfig({ site, devToolbar: { enabled: false }, build: { inlineStylesheets: 'always' } });
