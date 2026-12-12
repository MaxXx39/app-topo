// 0.504.0 (n° 174, 5e maquette validée le 10.12) : levé chantier sur tablette : deux bandeaux en bas, gros Enreg.,
// écran fixe sur Topo Android ; chambre ronde levée par 3 points = un seul point au centre, avec son Ø calculé.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, montrerListePoints, choisirNature } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E = 2500000, N = 1117000;
const etat = (est, nord) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude: 400 } });

async function ouvrirChambre(page, appli, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await ouvrirTopo(page, { appli, mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await expect(page.locator('.case-type-bandeau .abrev-type')).toHaveText('CH');
}

test('Topo Android 600 × 960 : écran fixe, Enreg. à droite du 1er bandeau, chambre par 3 points', async ({ page }) => {
  test.setTimeout(90_000);
  await ouvrirChambre(page, 'android', 600, 960);
  const b1 = await page.locator('.b1-a5').boundingBox();
  const enreg = await page.locator('.zone-levee .relais-prendre').boundingBox();
  const id = await page.locator('.id-a5').boundingBox();
  // Enreg. : à droite, de la hauteur du 1er bandeau (pas du 2e) ; l'ID point n'est pas dessous.
  expect(enreg.x).toBeGreaterThanOrEqual(b1.x + b1.width);
  expect(Math.abs(enreg.height - b1.height)).toBeLessThan(4);
  expect(id.x + id.width).toBeLessThanOrEqual(enreg.x);
  // L'écran ne défile plus ; la liste est entre le plan et les bandeaux.
  const [haut, vue] = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight]);
  expect(haut).toBeLessThanOrEqual(vue + 2);
  await expect(page.locator('.boutons-taille-plan')).toBeHidden();
  await montrerListePoints(page);
  // Le plan se règle après un dessin de l'écran : on attend qu'il soit posé (0.513.0 : l'essai lisait parfois trop tôt).
  await expect.poll(async () => {
    const liste = await page.locator('.points-leve-chantier').boundingBox();
    const b2 = await page.locator('.bandeaux-a5 > .bandeau-2').boundingBox();
    return liste.y + liste.height - b2.y;
  }).toBeLessThanOrEqual(1);
  // Rond levé par 3 points.
  await page.locator('.bascule-bandeau2 [data-champ-chantier="typeLeve"]', { hasText: '3 pts' }).click();
  await expect(page.locator('.tuile-pris-a5')).toHaveText('0 sur 3');
  for (const a of [0.3, 2.2, 4.1]) {
    const est = E + 2 + 0.5 * Math.cos(a), nord = N + 3 + 0.5 * Math.sin(a);
    await page.evaluate(([e, est, nord]) => {
      (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est, nord, altitude: 400, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
      window.recevoirEtatRecepteur(e);
    }, [etat(est, nord), est, nord]);
    await page.locator('.zone-levee .relais-prendre').click();
  }
  await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(1);
  await page.locator('.points-leve-chantier tbody tr').first().click();
  const fiche = page.locator('#fiche-point-plan');
  await expect(fiche).toContainText('2500002.000');
  await expect(fiche).toContainText('Ø calculé (m)');
  await expect(fiche).toContainText('1.00');
  // 0.508.0 : la ligne E / N est posée sur le bas du plan (plus de marge au-dessus des bandeaux).
  const enNord = await page.locator('#leve-direct .ligne-position-delta').boundingBox();
  const cadrePlan = await page.locator('.panneau-plan').boundingBox();
  expect(enNord.y + enNord.height).toBeLessThanOrEqual(cadrePlan.y + cadrePlan.height + 1);
  await page.locator('#fiche-point-plan [data-action="fermer-fiche"]').first().dispatchEvent('click');
  // La languette plie la liste vers le bas : le plan descend jusqu'aux bandeaux.
  const planAvant = await page.locator('.panneau-plan').boundingBox();
  // 0.508.0 : ⌄ cache la liste, puis ⌄ cache tout (bandeaux et Enreg.) ; ⌃ les remontre.
  await page.locator('.fleches-a5 [data-action="descendreA5"]').click();
  await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(0);
  await expect.poll(async () => (await page.locator('.panneau-plan').boundingBox()).height).toBeGreaterThan(planAvant.height + 60);
  const planMenu = await page.locator('.panneau-plan').boundingBox();
  await page.locator('.fleches-a5 [data-action="descendreA5"]').click();
  await expect(page.locator('.bandeaux-a5')).toBeHidden();
  await expect(page.locator('.zone-levee .relais-prendre')).toBeHidden();
  await expect.poll(async () => (await page.locator('.panneau-plan').boundingBox()).height).toBeGreaterThan(planMenu.height + 150);
  await page.locator('.fleches-a5 [data-action="monterA5"]').click();
  await expect(page.locator('.bandeaux-a5')).toBeVisible();
  await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(0);
  await page.locator('.fleches-a5 [data-action="monterA5"]').click();
  await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(1);
});

test('Topo Tablette Windows 1280 × 800 : 1er bandeau sur une rangée, Enreg. au bout', async ({ page }) => {
  await ouvrirChambre(page, 'tablette-windows', 1280, 800);
  const b1 = await page.locator('.b1-a5').boundingBox();
  const enreg = await page.locator('.zone-levee .relais-prendre').boundingBox();
  expect(b1.height).toBeLessThan(100);
  expect(enreg.y).toBeGreaterThanOrEqual(b1.y);
  expect(enreg.y + enreg.height).toBeLessThanOrEqual(b1.y + b1.height + 1);
  expect(enreg.x + enreg.width).toBeLessThanOrEqual(b1.x + b1.width + 1);
  const [photo, type, id] = [await page.locator('.photo-a5').boundingBox(), await page.locator('.case-type-bandeau').boundingBox(), await page.locator('.id-a5').boundingBox()];
  expect(photo.x).toBeLessThan(type.x);
  expect(type.x).toBeLessThan(id.x);
  expect(id.x + id.width).toBeLessThanOrEqual(enreg.x + 1);
});
