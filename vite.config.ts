import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * `npm run build` produces a portable SPA: index.html, hashed assets, the JSON
 * content and the figures. It can be served from the domain root (default) or
 * from any sub-folder, chosen with the BASE_PATH environment variable:
 *
 *   BASE_PATH=/media-buying/ npm run build      # GitHub Pages project site
 *   npm run build                               # domain root
 *
 * (Vite's own `--base=` flag is NOT forwarded through `npm run build`, because
 * the script also runs the post-processing step. Either use BASE_PATH, or call
 * `npx vite build --base=/x/ && node scripts/postbuild.mjs`.)
 *
 * 404.html is a copy of index.html so static hosts that do not support rewrites
 * (GitHub Pages, plain nginx without try_files) still boot the router.
 */
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    // hundreds of per-lesson payloads: keep watching to the source tree so the
    // dev server is never restarted while the reader is browsing
    watch: { ignored: ['**/public/content/**', '**/dist/**'] },
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
  },
});
