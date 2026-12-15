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
  const distDir = path.resolve(__dirname, 'dist');

  return {
    name: 'static-src-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        const isAllowed =
          urlPath === '/favicon.ico' ||
          urlPath === '/manifest.json' ||
          urlPath.startsWith('/assets/');

        if (!isAllowed) {
          next();
          return;
        }

        const filePath = path.join(srcDir, urlPath.slice(1));
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const ext = path.extname(filePath).toLowerCase();
          if (MIME_TYPES[ext]) {
            res.setHeader('Content-Type', MIME_TYPES[ext]);
          }
          fs.createReadStream(filePath).pipe(res);
          return;
        }
        next();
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
