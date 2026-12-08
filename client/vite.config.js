import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const src = (p) => fileURLToPath(new URL(`./src/${p}`, import.meta.url));

// `vite build --mode preview` produces a self-contained demo (simulated server and
// sign-in, data kept in the browser) for sharing as a claude.ai artifact.
export default defineConfig(({ mode }) => {
  const preview = mode === 'preview';
  // AdSense site verification tag (only when VITE_ADSENSE_CLIENT is set, never in the preview)
  const adsense = preview ? '' : loadEnv(mode, process.cwd(), 'VITE_').VITE_ADSENSE_CLIENT || process.env.VITE_ADSENSE_CLIENT || '';
  const adsMeta = {
    name: 'adsense-meta',
    transformIndexHtml: () => (/^ca-pub-\d{10,20}$/.test(adsense) ? [{ tag: 'meta', attrs: { name: 'google-adsense-account', content: adsense }, injectTo: 'head' }] : []),
  };
  return {
    plugins: [react(), adsMeta],
    base: preview ? './' : '/',
    define: { __PREVIEW__: JSON.stringify(preview) },
    resolve: {
      alias: {
        '@transport': src(preview ? 'preview/transport.js' : 'lib/transport.js'),
        '@auth-provider': src(preview ? 'preview/authProvider.js' : 'lib/authProvider.js'),
        // the free Starter engine is shared with the server
        '@starter': fileURLToPath(new URL('../server/src/ai/starter.js', import.meta.url)),
        // the Partner Guard rules run instantly in the browser too (0 tokens)
        '@guard': fileURLToPath(new URL('../server/src/agents/guard.js', import.meta.url)),
        // streaks, missions, Idea Board steps and the month plan
        '@play': fileURLToPath(new URL('../server/src/play/rules.js', import.meta.url)),
        // personalised course engine (quiz, order, pacing)
        '@course': fileURLToPath(new URL('../server/src/play/course.js', import.meta.url)),
        '@connect': fileURLToPath(new URL('../server/src/play/connect.js', import.meta.url)),
        '@practice': fileURLToPath(new URL('../server/src/play/practice.js', import.meta.url)),
      },
    },
    build: preview ? { chunkSizeWarningLimit: 900, outDir: 'dist-preview', assetsInlineLimit: 100_000_000, cssCodeSplit: false, modulePreload: false } : { chunkSizeWarningLimit: 900 },
    server: {
      port: 5173,
      proxy: { '/api': 'http://localhost:4000' },
    },
  };
});
