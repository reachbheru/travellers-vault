import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Travellers Vault',
    description: 'Capture traveller documents once and reuse the checked details in every booking.',
    // Keep permissions narrow: the side panel and small interface settings only.
    // Page access for auto-fill is requested per booking site, never for all sites.
    permissions: ['sidePanel', 'storage'],
    action: { default_title: 'Open Travellers Vault' },
  },
});
