// Outil pour Claude (pas dans l'appli) : fabrique les planches des modèles « réalistes » en images PNG et en un seul PDF.
// Il faut le serveur de développement (npm run dev -- --port 5173) et Playwright (préinstallé dans l'environnement cloud).
// STYLE_PLANCHES="&style=doux&perrin=1" : essai du style doux, aux couleurs du fichier Perrin.
// Usage : node outils-dev/planches-realistes/capturer.cjs <dossier de sortie> [cle1,cle2…]
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const [dossier = 'planches', cles = ''] = process.argv.slice(2);
  fs.mkdirSync(dossier, { recursive: true });
  const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await nav.newPage({ viewport: { width: 1800, height: 1150 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('erreur de page :', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('console :', m.text().slice(0, 300)); });
  const adresse = `http://localhost:${process.env.PORT_PLANCHES || 5173}/app-topo/outils-dev/planches-realistes/planche.html`; // PORT_PLANCHES : autre serveur (copie figée du code)
  await page.goto(`${adresse}?liste=1`);
  await page.waitForFunction(() => window.pret === true, null, { timeout: 120000 });
  const liste = (await page.evaluate(() => window.liste)).filter((x) => !cles || cles.split(',').includes(x.cle));
  const images = [];
  for (const { cle, numero, nom } of liste) {
    const fichier = path.join(dossier, `planche-${String(numero).padStart(3, '0')}-${nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()}.png`);
    if (fs.existsSync(fichier.replace(/\.png$/, '.jpg'))) { images.push(fichier); continue; } // planche déjà faite (reprise après un arrêt)
    // une page par planche : la carte graphique simulée est lente, on évite de tout garder en mémoire
    await page.goto(`${adresse}?cles=${encodeURIComponent(cle)}${process.env.STYLE_PLANCHES || ''}`, { timeout: 300000 });
    await page.waitForFunction(() => window.pret === true, null, { timeout: 600000 });
    await page.locator('.planche').first().screenshot({ path: fichier, timeout: 300000 });
    await page.locator('.planche').first().screenshot({ path: fichier.replace(/\.png$/, '.jpg'), type: 'jpeg', quality: 88 }); // image légère pour le PDF
    console.log((await page.evaluate(() => window.infos)).join('\n'));
    images.push(fichier);
  }
  // le PDF : une planche par page
  const html = `<html><body style="margin:0">${images.map((f) => `<img src="data:image/jpeg;base64,${fs.readFileSync(f.replace(/\.png$/, '.jpg')).toString('base64')}" style="width:1800px;height:1150px;display:block;page-break-after:always">`).join('')}</body></html>`;
  await page.setContent(html, { waitUntil: 'load' });
  await page.pdf({ path: path.join(dossier, 'planches-modeles-realistes.pdf'), width: '1800px', height: '1150px', printBackground: true });
  // les .jpg sont gardés : ils servent à reprendre après un arrêt
  console.log(`${images.length} planches → ${dossier}`);
  await nav.close();
})().catch((e) => { console.error(e); process.exit(1); });
