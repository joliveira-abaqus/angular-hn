import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const MIME_TYPES: Record<string, string> = {
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
};

/**
 * Mantém manifest.json, favicon.ico e ícones/imagens em src/assets/,
 * servindo-os na raiz em desenvolvimento e copiando-os para dist/ no build.
 */
function staticSrcAssetsPlugin(): Plugin {
  const srcDir = path.resolve(__dirname, 'src');
  const assetsDir = path.resolve(srcDir, 'assets');
  const distDir = path.resolve(__dirname, 'dist');
  const allowedRootFiles: Record<string, string> = {
    '/favicon.ico': path.resolve(srcDir, 'favicon.ico'),
    '/manifest.json': path.resolve(srcDir, 'manifest.json'),
  };

  return {
    name: 'static-src-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawPath = (req.url || '').split('?')[0];
        let urlPath: string;
        try {
          urlPath = decodeURIComponent(rawPath);
        } catch {
          next();
          return;
        }

        let resolvedPath: string | null = null;
        if (urlPath in allowedRootFiles) {
          resolvedPath = allowedRootFiles[urlPath];
        } else if (urlPath.startsWith('/assets/')) {
          const candidate = path.resolve(assetsDir, urlPath.slice('/assets/'.length));
          if (candidate.startsWith(assetsDir + path.sep)) {
            resolvedPath = candidate;
          }
        }

        if (!resolvedPath || !fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
          next();
          return;
        }

        // Garante que symlinks também não escapem de src/assets ou dos arquivos permitidos
        const realFilePath = fs.realpathSync(resolvedPath);
        const realAssetsDir = fs.realpathSync(assetsDir);
        const isAllowedRoot = Object.values(allowedRootFiles).includes(resolvedPath);
        if (!isAllowedRoot && !realFilePath.startsWith(realAssetsDir + path.sep)) {
          next();
          return;
        }

        const ext = path.extname(realFilePath).toLowerCase();
        if (MIME_TYPES[ext]) {
          res.setHeader('Content-Type', MIME_TYPES[ext]);
        }
        fs.createReadStream(realFilePath).pipe(res);
      });
    },
    writeBundle() {
      const assetsSrc = path.join(srcDir, 'assets');
      const assetsDest = path.join(distDir, 'assets');
      if (fs.existsSync(assetsSrc)) {
        fs.cpSync(assetsSrc, assetsDest, { recursive: true });
      }
      for (const file of ['favicon.ico', 'manifest.json']) {
        const from = path.join(srcDir, file);
        const to = path.join(distDir, file);
        if (fs.existsSync(from)) {
          fs.copyFileSync(from, to);
        }
      }
    },
  };
}

const manifest = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, 'src/manifest.json'), 'utf-8')
);

export default defineConfig({
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
      },
    },
  },
  plugins: [
    react(),
    staticSrcAssetsPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest,
      workbox: {
        // Precache equivalente ao assetGroup "app" + assets estáticos do ngsw-config.json
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,webmanifest}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            // Cache das respostas da API Hacker News para suporte offline
            urlPattern: /^https:\/\/node-hnapi\.herokuapp\.com\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'hn-api-cache',
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Cache lazy de assets estáticos (equivalente ao assetGroup "assets")
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico|woff2?)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'static-assets-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: true,
  },
});
