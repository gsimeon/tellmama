import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const repoName = process.env.GITHUB_REPOSITORY
    ? `/${process.env.GITHUB_REPOSITORY.split('/')[1]}/`
    : '';
  const basePath = process.env.VITE_BASE_PATH || repoName || './';

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'github-pages-helper',
        closeBundle() {
          try {
            const distDir = path.resolve(__dirname, 'dist');
            const dist404 = path.resolve(distDir, '404.html');
            const distNoJekyll = path.resolve(distDir, '.nojekyll');

            const spa404Html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>MAMA — Redirecting...</title>
    <script type="text/javascript">
      // Single Page Apps for GitHub Pages redirection
      // MIT License - https://github.com/rafgraph/spa-github-pages
      var l = window.location;
      var repoSegment = l.pathname.split('/')[1] || '';
      var pathSegmentsToKeep = (l.hostname.endsWith('github.io') && repoSegment) ? 1 : 0;

      l.replace(
        l.protocol + '//' + l.hostname + (l.port ? ':' + l.port : '') +
        l.pathname.split('/').slice(0, 1 + pathSegmentsToKeep).join('/') + '/?/' +
        l.pathname.slice(1).split('/').slice(pathSegmentsToKeep).join('/').replace(/&/g, '~and~') +
        (l.search ? '&' + l.search.slice(1).replace(/&/g, '~and~') : '') +
        l.hash
      );
    </script>
  </head>
  <body>
  </body>
</html>
`;

            fs.writeFileSync(dist404, spa404Html);
            fs.writeFileSync(distNoJekyll, '');
          } catch (e) {
            console.error('Failed to write 404.html / .nojekyll:', e);
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
