import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { build as viteBuild, defineConfig } from 'vite';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectRouteSeoAndHtml(
  template: string,
  appHtml: string,
  meta: {
    title: string;
    description: string;
    canonical: string;
    ogType: string;
  }
): string {
  let html = template;
  const safeTitleText = escapeHtmlText(meta.title);
  const safeTitleAttr = escapeHtmlAttr(meta.title);
  const safeDescAttr = escapeHtmlAttr(meta.description);
  const safeCanonical = escapeHtmlAttr(meta.canonical);
  const safeOgType = escapeHtmlAttr(meta.ogType);

  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    () => `<title>${safeTitleText}</title>`
  );
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    () => `<meta name="description" content="${safeDescAttr}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i,
    () => `<link rel="canonical" href="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/i,
    () => `<meta property="og:type" content="${safeOgType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i,
    () => `<meta property="og:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    () => `<meta property="og:title" content="${safeTitleAttr}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    () => `<meta property="og:description" content="${safeDescAttr}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    () => `<meta name="twitter:title" content="${safeTitleAttr}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    () => `<meta name="twitter:description" content="${safeDescAttr}" />`
  );

  html = html.replace(
    /<div id="root">[\s\S]*?<\/div>(\s*<\/body>)/i,
    (_, tail: string) => `<div id="root">${appHtml}</div>${tail}`
  );

  return html;
}

export default defineConfig(({ isSsrBuild }) => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error || isSsrBuild) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
      {
        name: 'ensure-ads-txt',
        configureServer(server): void {
          server.middlewares.use('/ads.txt', (_req, res, next) => {
            const adsPath = path.resolve(__dirname, 'public/ads.txt');
            if (fs.existsSync(adsPath)) {
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.end(fs.readFileSync(adsPath, 'utf8'));
              return;
            }
            next();
          });
          server.middlewares.use('/llms.txt', (_req, res, next) => {
            const llmsPath = path.resolve(__dirname, 'public/llms.txt');
            if (fs.existsSync(llmsPath)) {
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.end(fs.readFileSync(llmsPath, 'utf8'));
              return;
            }
            next();
          });
        },
        configurePreviewServer(server): void {
          server.middlewares.use('/ads.txt', (_req, res, next) => {
            const adsPath = path.resolve(__dirname, 'dist/ads.txt');
            if (fs.existsSync(adsPath)) {
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.end(fs.readFileSync(adsPath, 'utf8'));
              return;
            }
            next();
          });
          server.middlewares.use('/llms.txt', (_req, res, next) => {
            const llmsPath = path.resolve(__dirname, 'dist/llms.txt');
            if (fs.existsSync(llmsPath)) {
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.end(fs.readFileSync(llmsPath, 'utf8'));
              return;
            }
            next();
          });
        },
        closeBundle(error?: Error): void {
          if (error || isSsrBuild) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const adsSrc = path.resolve(__dirname, 'public/ads.txt');
          const adsDest = path.resolve(distDir, 'ads.txt');
          if (fs.existsSync(distDir) && fs.existsSync(adsSrc)) {
            fs.copyFileSync(adsSrc, adsDest);
          }
          const llmsSrc = path.resolve(__dirname, 'public/llms.txt');
          const llmsDest = path.resolve(distDir, 'llms.txt');
          if (fs.existsSync(distDir) && fs.existsSync(llmsSrc)) {
            fs.copyFileSync(llmsSrc, llmsDest);
          }
        },
      },
      {
        name: 'static-prerender-ssg',
        apply: 'build',
        async closeBundle(error?: Error): Promise<void> {
          if (error || isSsrBuild) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const templatePath = path.join(distDir, 'index.html');
          if (!fs.existsSync(templatePath)) {
            return;
          }

          const template = fs.readFileSync(templatePath, 'utf8');
          const ssrDir = path.resolve(__dirname, 'dist-ssr');

          try {
            await viteBuild({
              configFile: false,
              logLevel: 'silent',
              plugins: [react()],
              resolve: {
                dedupe: ['react', 'react-dom'],
                alias: {
                  '@': path.resolve(__dirname, '.'),
                },
              },
              build: {
                ssr: path.resolve(__dirname, 'src/entry-server.tsx'),
                outDir: ssrDir,
                emptyOutDir: true,
                rollupOptions: {
                  output: {
                    format: 'esm',
                    entryFileNames: 'entry-server.mjs',
                  },
                },
              },
            });

            const entryUrl = pathToFileURL(
              path.join(ssrDir, 'entry-server.mjs')
            ).href;
            const serverEntry = (await import(entryUrl)) as {
              renderRoute: (route: string) => string;
              getAllStaticRoutes: () => string[];
              getRouteMeta: (route: string) => {
                title: string;
                description: string;
                canonical: string;
                ogType: string;
              };
            };

            const routes = serverEntry.getAllStaticRoutes();
            for (const route of routes) {
              const appHtml = serverEntry.renderRoute(route);
              const meta = serverEntry.getRouteMeta(route);
              const pageHtml = injectRouteSeoAndHtml(template, appHtml, meta);

              const targetPath =
                route === '/'
                  ? path.join(distDir, 'index.html')
                  : path.join(
                      distDir,
                      route.replace(/^\/+/, ''),
                      'index.html'
                    );

              fs.mkdirSync(path.dirname(targetPath), { recursive: true });
              fs.writeFileSync(targetPath, pageHtml, 'utf8');
            }

            console.log(
              `[prerender] Pre-rendered ${routes.length} static HTML routes into dist/`
            );
          } finally {
            if (fs.existsSync(ssrDir)) {
              fs.rmSync(ssrDir, { recursive: true, force: true });
            }
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
