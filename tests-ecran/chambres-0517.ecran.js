// 0.517.0 (n° 185, Expert) : fiche et liste des chambres, tuyau raccordé (pente, flèche), pièce posée, exports.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E = 2500000, N = 1117000;
const etat = (est, nord, altitude) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude } });

async function prendre(page, est, nord, altitude) {
  await page.evaluate(([e, est, nord, altitude]) => {
    (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est, nord, altitude, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
    window.recevoirEtatRecepteur(e);
  }, [etat(est, nord, altitude), est, nord, altitude]);
  await page.locator('.zone-levee .relais-prendre').click();
}
const sens = (page, valeur) => page.locator(`.bandeau-3 [data-champ-chantier="raccordSens"][data-valeur="${valeur}"]`).click();
async function raccord(page, valeurSens, profondeur, est, nord) {
  await sens(page, valeurSens);
  await page.locator('.bandeau-2-raccord [data-chantier="raccordProf"]').fill(profondeur);
  await page.locator('.bandeau-2-raccord [data-champ-chantier="raccordChute"][data-valeur=""]').click();
  await prendre(page, est, nord, 412);
}

/** Deux chambres à 20 m : P-CH-1 (tampon 412.900, sortie S1 FE 411.180) et P-CH-2 (tampon 412.480, arrivée A1 FE 410.860). */
async function deuxChambres(page, appli, w, h) {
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
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E, N, 412.9));
  await page.locator('.languette-raccords').click();
  await prendre(page, E, N, 412.9);
  await raccord(page, 'sortie', '1.72', E + 5, N);
  await sens(page, '');
  await prendre(page, E + 20, N, 412.48);
  await expect(page.locator('.bandeau-3 .ouvrage-raccords select')).toHaveValue('P-CH-2');
  await raccord(page, 'arrivee', '1.62', E + 10, N);
  await expect(page.locator('.id-a5 input')).toHaveValue('P-CH-2-A2');
}

test('Topo Android 600 × 960 : liste des chambres, raccorder par la liste, pente, pièce, PDF', async ({ page }) => {
  test.setTimeout(90_000);
  await deuxChambres(page, 'android', 600, 960);
  await page.locator('.bouton-chambres-bandeau').click();
  const fenetre = page.locator('dialog.fenetre-chambres');
  await expect(fenetre.locator('.fiche-chambre')).toHaveCount(2);
  await expect(fenetre).toContainText('Tampon 412.900');
  await expect(fenetre).toContainText('0 photo (0 Nord)');
  // La fenêtre tient dans l'écran.
  const boite = await fenetre.boundingBox();
  expect(boite.x).toBeGreaterThanOrEqual(0);
  expect(boite.x + boite.width).toBeLessThanOrEqual(600);
  // Raccorder la sortie S1 de P-CH-1 à l'arrivée A1 de P-CH-2 : 19.4 m entre les bords, (411.180 − 410.860) / 19.4 = 1.6 %.
  await fenetre.locator('select[data-action="lier"][data-nom="P-CH-1-S1"]').selectOption('P-CH-2-A1');
  await expect(fenetre.locator('.fiche-chambre[data-chambre="P-CH-1"]')).toContainText('P-CH-2 A1');
  await expect(fenetre.locator('.fiche-chambre[data-chambre="P-CH-2"]')).toContainText('P-CH-1 S1');
  await expect(fenetre).toContainText('1.6 %');
  // Une pièce posée, puis retirée.
  await fenetre.locator('.fiche-chambre[data-chambre="P-CH-1"] select[data-action="ajouter-piece"]').selectOption('coude');
  await expect(fenetre.locator('.fiche-chambre[data-chambre="P-CH-1"] .piece-tuyau')).toContainText('Coude');
  // PDF : la fenêtre « Exporter » de Topo s'ouvre avec le fichier.
  await fenetre.locator('[data-action="pdf"]').click();
  await expect(page.locator('dialog.fenetre-export')).toContainText('chambres');
  await page.locator('dialog.fenetre-export').evaluate((d) => d.close());
  await fenetre.locator('[data-action="fermer"]').click();
  // Sur le plan : le tuyau, sa flèche, son texte et la pièce.
  await expect(page.locator('.tuyau-chambre')).toHaveCount(1);
  await expect(page.locator('.fleche-tuyau')).toHaveCount(1);
  await expect(page.locator('.texte-tuyau')).toContainText('1.6 %');
  await expect(page.locator('.piece-tuyau-plan')).toHaveCount(1);
  // Détacher.
  await page.locator('.bouton-chambres-bandeau').click();
  await fenetre.locator('.fiche-chambre[data-chambre="P-CH-1"] [data-action="detacher"]').click();
  await expect(fenetre).toContainText('Raccorder à…');
  await fenetre.locator('[data-action="fermer"]').click();
  await expect(page.locator('.tuyau-chambre')).toHaveCount(0);
});

test('Topo Tablette Windows 1280 × 800 : raccorder en touchant le plan', async ({ page }) => {
  test.setTimeout(90_000);
  await deuxChambres(page, 'tablette-windows', 1280, 800);
  await page.locator('.bouton-chambres-bandeau').click();
  await page.locator('dialog.fenetre-chambres [data-action="raccorder-plan"][data-nom="P-CH-1-S1"]').click();
  await expect(page.locator('#barre-raccorder')).toContainText('P-CH-1-S1');
  // Le bout de trait (amorce) de chaque arrivée / sortie part de son point : on touche celui de l'arrivée A1.
  await expect(page.locator('.panneau-plan svg path.ouvrage-reseau')).toHaveCount(2);
  const bouts = await page.evaluate(() => [...document.querySelectorAll('.panneau-plan svg path.ouvrage-reseau')].map((e) => { const p = e.getPointAtLength(0); const m = e.getScreenCTM(); return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f]; }));
  await page.mouse.click(bouts[1][0], bouts[1][1]);
  await expect(page.locator('#message-flottant')).toContainText('P-CH-1-S1 raccordé à P-CH-2-A1');
  await expect(page.locator('.tuyau-chambre')).toHaveCount(1);
  await expect(page.locator('#barre-raccorder')).toContainText('touche une sortie');
  await page.locator('#barre-raccorder [data-action="finir-raccorder"]').click();
  await expect(page.locator('#barre-raccorder')).toHaveCount(0);
});
