// 0.517.0 (n° 185, tous les modes) : « Photo Nord » d'une chambre : la boussole d'abord (réglette, bouton gris puis
// vert à ± 15° du Nord), puis l'appareil photo ; la photo est notée « vers le Nord » et comptée dans la fiche.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirNature } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E = 2500000, N = 1117000;
const etat = (est, nord, altitude) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude } });
// Petite image PNG (1 × 1).
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const boussole = (page, alpha, fois = 1) => page.evaluate(([alpha, fois]) => {
  for (let i = 0; i < fois; i += 1) window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), { alpha, beta: 80, gamma: 0, absolute: true }));
}, [alpha, fois]);

async function ouvrirChambre(page, mode) {
  await page.setViewportSize({ width: 600, height: 960 });
  await ouvrirTopo(page, { appli: 'android', mode });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  if (mode !== 'base') {
    await page.locator('.bouton-nature[data-valeur="chantier"]').click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  }
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await expect(page.locator('.case-type-bandeau .abrev-type')).toHaveText('CH');
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E, N, 412.48));
}

test('Expert : bouton gris hors du Nord, vert au Nord ; la photo est comptée « Nord » dans la fiche de la chambre', async ({ page }) => {
  test.setTimeout(90_000);
  await ouvrirChambre(page, 'expert');
  await page.locator('.bouton-photo-nord').click();
  const fenetre = page.locator('dialog.fenetre-photo-nord');
  await expect(fenetre).toContainText('Lecture de la boussole');
  // 60° à l'est du Nord (alpha tourne à l'envers : 300).
  await boussole(page, 300, 4);
  await expect(fenetre.locator('.message-nord')).toContainText('60° trop à l\'Est');
  await expect(fenetre.locator('[data-action="nord"]')).toHaveAttribute('aria-disabled', 'true');
  await fenetre.locator('[data-action="nord"]').click({ force: true });
  await expect(fenetre.locator('.message-nord')).toHaveClass(/refus/); // gris : touchable, il dit pourquoi, pas de photo
  // Face au Nord (à 8° près).
  await boussole(page, 8, 4);
  await expect(fenetre.locator('.message-nord')).toContainText('Vers le Nord');
  await expect(fenetre.locator('[data-action="nord"]')).not.toHaveAttribute('aria-disabled', 'true');
  const [choix] = await Promise.all([page.waitForEvent('filechooser'), fenetre.locator('[data-action="nord"]').click()]);
  await choix.setFiles({ name: 'photo.png', mimeType: 'image/png', buffer: PNG });
  // L'éditeur de dessin s'ouvre après la photo (levé chantier) : on le ferme sans dessin.
  const editeur = page.locator('dialog[open]').last();
  await expect(editeur).toBeVisible();
  await editeur.evaluate((d) => d.close());
  // La chambre est levée : la photo lui est rattachée.
  await page.evaluate(() => {
    (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est: 2500000, nord: 1117000, altitude: 412.48, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
  });
  await page.locator('.zone-levee .relais-prendre').click();
  await page.locator('.bouton-chambres-bandeau[data-action="ouvrirChambres"]').click();
  await expect(page.locator('dialog.fenetre-chambres')).toContainText('1 photo (1 Nord)');
});

test('Intermédiaire : « Photo Nord » aussi ; sans boussole : « Je suis face au Nord »', async ({ page }) => {
  await ouvrirChambre(page, 'intermediaire');
  await page.locator('.bouton-photo-nord').click();
  const fenetre = page.locator('dialog.fenetre-photo-nord');
  await expect(fenetre.locator('[data-action="sans-boussole"]')).toBeVisible({ timeout: 5000 });
  await expect(fenetre).toContainText('Pas de boussole');
  await expect(fenetre.locator('[data-action="libre"]')).toBeVisible();
  await fenetre.locator('[data-action="fermer"]').click();
  await expect(fenetre).toHaveCount(0);
  // Un type sans arrivées / sorties garde « Photo point ».
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Borne' }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await expect(page.locator('.bouton-photo-nord')).toHaveCount(0);
  await expect(page.locator('.photo-a5')).toContainText('Photo point');
});
