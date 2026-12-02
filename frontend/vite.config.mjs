import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const frontend = dirname(fileURLToPath(import.meta.url));
const dist = join(frontend, 'dist');
const pages = ['assets', 'dashboard', 'landing-page', 'login', 'signup', 'reorder-tool', 'color_extractor.html'];
const redirects = { '/': '/landing-page/', '/favicon.ico': '/assets/logo-icon.png' };
const legacyConfigPath = 'reorder-tool/js/config.js';
let apiUrl;

function legacyApiConfig() {
  const source = readFileSync(join(frontend, legacyConfigPath), 'utf8');
  return `window.API_BASE_URL = ${JSON.stringify(apiUrl)};\n${source}`;
}

function servePages(req, res, next) {
  const [path, query] = req.url.split('?');
  if (Object.hasOwn(redirects, path)) {
    res.writeHead(302, { Location: redirects[path] });
    res.end();
    return;
  }
  if (/^\/(inventory|sales|reports|suppliers)\/?$/.test(path)) {
    req.url = '/dashboard/index.html' + (query ? '?' + query : '');
  }
  next();
}

export default defineConfig({
  root: frontend,
  publicDir: false,
  plugins: [{
    name: 'stockwise-pages',
    configResolved(config) {
      apiUrl = config.env.VITE_API_URL?.trim().replace(/\/+$/, '');
    },
    configureServer(server) {
      server.middlewares.use(servePages);
      if (apiUrl) {
        server.middlewares.use(`/${legacyConfigPath}`, (req, res) => {
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          res.end(legacyApiConfig());
        });
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use(servePages);
    },
    writeBundle() {
      for (const page of pages) {
        cpSync(join(frontend, page), join(dist, page), { recursive: true });
      }
      if (apiUrl) writeFileSync(join(dist, legacyConfigPath), legacyApiConfig());
      const dashboard = join(dist, 'dashboard', 'index.html');
      const html = readFileSync(dashboard, 'utf8');
      const dashboardEntry = '<script type="module" src="/src/main.jsx"></script>';
      if (!html.includes(dashboardEntry)) {
        throw new Error('Dashboard HTML is missing its React entry script.');
      }
      writeFileSync(dashboard, html.replace(
        dashboardEntry,
        '<link rel="stylesheet" href="/dashboard-center.css" />\n  <script type="module" src="/dashboard-center.js"></script>',
      ));
    },
  }],
  build: {
    outDir: dist,
    cssCodeSplit: false,
    rollupOptions: {
      input: join(frontend, 'src', 'main.jsx'),
      output: {
        entryFileNames: 'dashboard-center.js',
        assetFileNames: asset => asset.names.some(name => name.endsWith('.css'))
          ? 'dashboard-center.css'
          : 'assets/[name]-[hash][extname]',
      },
    },
  },
});
