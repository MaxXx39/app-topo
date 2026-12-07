// Configuration de Vite (l'outil qui assemble l'application web).
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Numéro de version de l'appli (package.json), affiché dans l'onglet Projet : il permet de
// vérifier que le téléphone a bien la dernière version publiée.
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));

// « npm run build:android » (mode android) : même appli, rangée dans l'APK Android
// (android/app/src/main/assets/app-topo), sans la partie PWA : dans l'APK, les fichiers sont
// déjà sur le téléphone, il n'y a rien à installer ni à garder en cache.
export default defineConfig(({ mode }) => ({
  // Adresse du site sur GitHub Pages : https://maxxx39.github.io/app-topo/
  // (dans l'APK : https://appassets.androidplatform.net/app-topo/, servie par l'appli elle-même)
  base: '/app-topo/',
  // 0.387.0 : TOPO_TEST=1 fabrique une version de test (Topo Android Test, Topo Tablette Windows Test, Topo Bureau Test) ;
  // GITHUB_RUN_NUMBER = numéro de fabrication (départage deux essais au même numéro de version).
  define: {
    __VERSION_APPLI__: JSON.stringify(version),
    __EDITION_TEST__: JSON.stringify(process.env.TOPO_TEST === '1'),
    __NUMERO_FABRICATION__: JSON.stringify(Number(process.env.GITHUB_RUN_NUMBER) || 0),
  },
  // « npm run build:windows » (mode windows, 0.237.0) : même appli, rangée dans Topo.exe (windows/Topo/appli,
  // servie à l'adresse https://topo.appli/app-topo/ par l'appli Windows), sans la partie PWA non plus.
  build: mode === 'android' ? { outDir: 'android/app/src/main/assets/app-topo', emptyOutDir: true }
    : mode === 'windows' ? { outDir: 'windows/Topo/appli', emptyOutDir: true } : {},
  plugins: [
    // 0.456.0 (n° 130) : version.json = numéro de la version publiée, lu par la pastille « Mettre à jour » de Topo Web.
    { name: 'version-json', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) }); } },
    // Rend l'application installable sur téléphone et ordinateur (PWA),
    // et utilisable sans connexion une fois installée.
    mode !== 'android' && mode !== 'windows' && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone.svg', 'apple-touch-icon.png'],
      workbox: {
        // Fichiers gardés sur l'appareil pour marcher sans connexion (dont le logo Perrin).
        globPatterns: ['**/*.{js,css,html,svg,png,jpg}'],
        // 0.126.0 : la lecture des photos HEIC (bibliothèque heic-to, environ 3 Mo) n'est plus
        // téléchargée à l'installation ; elle l'est à la première photo HEIC, puis gardée sur
        // l'appareil (runtimeCaching ci-dessous) pour marcher ensuite sans connexion.
        // 0.129.0 : même chose pour la lecture des plans PDF (pdf.js, environ 1,8 Mo).
        // 0.367.0 : même chose pour la lecture des formes 3D des bâtiments swisstopo (draco3d, environ 55 Ko + 270 Ko).
        // 0.262.0 : même chose pour la lecture des maquettes IFC (web-ifc, environ 3,5 Mo + 1,6 Mo).
        // 0.371.0 : même chose pour la vue 3D (three.js, environ 525 Ko : moteur-3d-*.js), à la 1re ouverture de la 3D.
        globIgnores: ['**/heic-to-*.js', '**/pdf.min-*.js', '**/pdf.worker.min-*', '**/web-ifc-api-*.js', '**/draco_decoder*', '**/moteur-3d-*.js'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/assets\/heic-to-[^/]+\.js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'lecture-heic', expiration: { maxEntries: 2 } },
          },
          {
            urlPattern: /\/assets\/pdf\.(min|worker\.min)-[^/]+\.m?js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'lecture-pdf', expiration: { maxEntries: 6 } },
          },
          {
            urlPattern: /\/assets\/web-ifc(-api)?-[^/]+\.(js|wasm)$/,
            handler: 'CacheFirst',
            options: { cacheName: 'lecture-ifc', expiration: { maxEntries: 4 } },
          },
          {
            urlPattern: /\/assets\/moteur-3d-[^/]+\.js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'lecture-3d', expiration: { maxEntries: 2 } },
          },
          {
            urlPattern: /\/assets\/draco_decoder(_nodejs)?-[^/]+\.(js|wasm)$/,
            handler: 'CacheFirst',
            options: { cacheName: 'lecture-batiments', expiration: { maxEntries: 4 } },
          },
        ],
      },
      manifest: {
        name: 'Topo',
        short_name: 'Topo',
        description: 'Topographie de terrain : levé, implantation, contrôle, volumes',
        lang: 'fr',
        theme_color: '#1b2b36',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    // Les tests automatiques sont dans le dossier "tests".
    include: ['tests/**/*.test.js'],
  },
}));
