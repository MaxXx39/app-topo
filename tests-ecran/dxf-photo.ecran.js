// 0.474.0 (n° 147) : Exporter › DXF « Avec la photo aérienne » : un seul ZIP = DXF (R2000, IMAGE liée) + JPG + JGW, autour
// de tout le dessin (avant : GeoTIFF à part, après la fermeture, seulement autour des points : souvent rien).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test.use({ viewport: { width: 800, height: 1280 }, serviceWorkers: 'block' });

const lignes = [];
for (let i = 0; i <= 4; i++) lignes.push('0', 'LINE', '8', 'GRILLE', '10', String(2500000 + i * 5), '20', '1117000', '11', String(2500000 + i * 5), '21', '1117020');
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...lignes, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

/** Fichiers d'un ZIP non compressé (zipper de recap/xlsx.js) : { nom: Buffer }. */
function lireZip(octets) {
  const fichiers = {};
  let p = 0;
  while (octets.readUInt32LE(p) === 0x04034b50) {
    const taille = octets.readUInt32LE(p + 18);
    const long = octets.readUInt16LE(p + 26);
    const nom = octets.subarray(p + 30, p + 30 + long).toString('utf8');
    fichiers[nom] = octets.subarray(p + 30 + long, p + 30 + long + taille);
    p += 30 + long + taille;
  }
  return fichiers;
}

test('Exporter : DXF avec la photo aérienne = ZIP (DXF + JPG + JGW)', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  // Le service swisstopo est simulé : une petite image JPEG verte (posée à la taille demandée).
  const jpeg = Buffer.from(await page.evaluate(async () => {
    const c = new OffscreenCanvas(64, 64);
    const x = c.getContext('2d');
    x.fillStyle = '#6a8f4e';
    x.fillRect(0, 0, 64, 64);
    return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg' })).arrayBuffer())];
  }));
  await page.route(/wms\.geo\.admin\.ch/, (route) => route.fulfill({ status: 200, contentType: 'image/jpeg', body: jpeg, headers: { 'Access-Control-Allow-Origin': '*' } }));
  await page.evaluate(() => { window.AppliAndroid.enregistrerFichier = (nom, type, base64) => { window.__fichier = { nom, base64 }; }; });
  await page.locator('input[data-champ="fichier-plan"]').setInputFiles({ name: 'grille.dxf', mimeType: 'application/dxf', buffer: Buffer.from(DXF, 'latin1') });
  await page.locator('dialog[open] button[data-cle="ok"]').click();
  await page.getByRole('button', { name: 'Projet sans nom' }).click();
  await page.getByRole('button', { name: 'Exporter', exact: true }).first().click();
  const fen = page.locator('#exporter-projet');
  await fen.locator('[data-format-export="dxf"]').click();
  await fen.locator('.categorie-export[data-cle="fond"] label', { hasText: 'grille' }).locator('[data-element-export]').check();
  await fen.locator('.options-export summary').click();
  await fen.locator('[data-champ="geotiff"]').check();
  await fen.locator('[data-champ="resolution-geotiff"]').selectOption('0.5');
  await fen.locator('[data-action="exporter"]').click();
  await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click();
  await expect.poll(() => page.evaluate(() => window.__fichier?.nom ?? ''), { timeout: 20_000 }).toMatch(/\.zip$/);
  const zip = lireZip(Buffer.from(await page.evaluate(() => window.__fichier.base64), 'base64'));
  const noms = Object.keys(zip);
  expect(noms.some((n) => n.endsWith('.dxf'))).toBe(true);
  const jpg = noms.find((n) => n.endsWith('_photo.jpg'));
  expect(zip[jpg].subarray(0, 2).toString('hex')).toBe('ffd8'); // un vrai JPEG
  const jgw = zip[noms.find((n) => n.endsWith('_photo.jgw'))].toString().split(/\r?\n/);
  expect(jgw.slice(0, 4)).toEqual(['0.5000', '0.0000', '0.0000', '-0.5000']);
  const dxf = zip[noms.find((n) => n.endsWith('.dxf'))].toString('latin1');
  expect(dxf).toContain('AC1015');
  expect(dxf).toContain(jpg); // l'IMAGE est liée au JPG du ZIP
  expect(dxf).toContain('GRILLE');
  expect(erreurs).toEqual([]);
});
