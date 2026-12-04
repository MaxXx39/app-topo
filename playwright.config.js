// Essais d'écran automatiques (0.388.0, accord du 02.12) : Playwright ouvre Topo dans un vrai navigateur
// (Chromium) et vérifie que chaque appli s'ouvre sans erreur. Lancer : npm run test:ecran
// Les essais sont dans tests-ecran/*.ecran.js (pas dans tests/ : ceux-là sont pour Vitest).
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests-ecran',
  testMatch: '**/*.ecran.js',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'list' : 'line',
  use: {
    baseURL: 'http://localhost:4173/app-topo/',
    trace: 'off',
    // Tablette Android 8" en portrait (décision du 13.11).
    viewport: { width: 800, height: 1280 },
  },
  // Construit puis sert l'appli comme sur GitHub Pages (adresse /app-topo/).
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/app-topo/',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
