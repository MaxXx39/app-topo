// 0.416.0 (demande n° 78) : Annotation › « Photo GPS » : la photo se place sur le plan à sa position GPS (EXIF).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

/** Bloc APP1 EXIF (petit-boutiste) avec la position GPS donnée (degrés décimaux, nord et est). */
function blocExif(latitude, longitude) {
  const tiff = Buffer.alloc(160);
  tiff.write('II*\0', 0, 'latin1');
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(1, 8);
  tiff.writeUInt16LE(0x8825, 10); tiff.writeUInt16LE(4, 12); tiff.writeUInt32LE(1, 14); tiff.writeUInt32LE(26, 18);
  tiff.writeUInt16LE(4, 26);
  const entree = (i, balise, type, nombre, valeur) => {
    const e = 28 + i * 12;
    tiff.writeUInt16LE(balise, e); tiff.writeUInt16LE(type, e + 2); tiff.writeUInt32LE(nombre, e + 4);
    if (type === 2) tiff.write(valeur, e + 8, 'latin1'); else tiff.writeUInt32LE(valeur, e + 8);
  };
  entree(0, 1, 2, 2, 'N'); entree(1, 2, 5, 3, 100); entree(2, 3, 2, 2, 'E'); entree(3, 4, 5, 3, 124);
  const dms = (p, deg) => {
    const d = Math.floor(deg), m = Math.floor((deg - d) * 60), s = Math.round(((deg - d) * 60 - m) * 60 * 10000);
    [[d, 1], [m, 1], [s, 10000]].forEach(([h, b], k) => { tiff.writeUInt32LE(h, p + k * 8); tiff.writeUInt32LE(b, p + k * 8 + 4); });
  };
  dms(100, latitude); dms(124, longitude);
  const contenu = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const entete = Buffer.from([0xff, 0xe1, 0, 0]);
  entete.writeUInt16BE(contenu.length + 2, 2);
  return Buffer.concat([entete, contenu]);
}

test('Annotation : Photo GPS place la photo sur le plan', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  const erreurs = await ouvrirTopo(page, { appli: 'android' });
  const jpeg = Buffer.from(await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 40; c.height = 30;
    const g = c.getContext('2d'); g.fillStyle = '#3a7'; g.fillRect(0, 0, 40, 30);
    return c.toDataURL('image/jpeg').split(',')[1];
  }), 'base64');
  // Exemple de swisstopo : 46° 2' 38.87" N, 8° 43' 49.79" E ≈ E 2 700 000, N 1 100 000.
  const photo = Buffer.concat([jpeg.subarray(0, 2), blocExif(46 + 2 / 60 + 38.87 / 3600, 8 + 43 / 60 + 49.79 / 3600), jpeg.subarray(2)]);
  await page.locator('.tuile-appli[data-appli="annotation"]').click();
  await page.locator('input[data-champ="photo-gps-annotation"]').setInputFiles({ name: 'chantier.jpg', mimeType: 'image/jpeg', buffer: photo });
  // Le dessin sur la photo s'ouvre (comme une photo prise) : on le ferme.
  const dessin = page.locator('dialog[open]').last();
  await dessin.waitFor({ timeout: 5000 }).catch(() => {});
  for (let i = 0; i < 3 && await page.locator('dialog[open]').count(); i++) await page.keyboard.press('Escape');
  await expect(page.locator('[data-action="enregistrer-annotation"]')).toBeEnabled();
  await expect(page.locator('[data-action="enregistrer-annotation"]')).toContainText('GPS de la photo');
  await page.locator('[data-action="enregistrer-annotation"]').click();
  await expect(page.locator('#annotation')).toContainText('1 photo(s)');
  // Sans position : un message.
  await page.locator('input[data-champ="photo-gps-annotation"]').setInputFiles({ name: 'sans-gps.jpg', mimeType: 'image/jpeg', buffer: jpeg });
  await expect(page.locator('body')).toContainText('pas de position GPS');
  expect(erreurs).toEqual([]);
});
