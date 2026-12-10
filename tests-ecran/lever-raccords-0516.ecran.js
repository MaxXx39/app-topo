// 0.516.0 (n° 185, Expert) : Lever : bandeau « Arrivées / sorties » d'une chambre. On lève la direction du tuyau ;
// le point est créé sur le bord de la chambre, à l'altitude du FE (tampon − profondeur), nommé -A1 / -S1.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, montrerListePoints } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E = 2500000, N = 1117000;
const etat = (est, nord, altitude) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude } });

async function ouvrirChambre(page, appli, w, h, mode = 'expert') {
  await page.setViewportSize({ width: w, height: h });
  await ouvrirTopo(page, { appli, mode });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
  await expect(page.locator('.case-type-bandeau .abrev-type')).toHaveText('CH');
}

async function prendre(page, est, nord, altitude) {
  await page.evaluate(([e, est, nord, altitude]) => {
    (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est, nord, altitude, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
    window.recevoirEtatRecepteur(e);
  }, [etat(est, nord, altitude), est, nord, altitude]);
  await page.locator('.zone-levee .relais-prendre').click();
}

for (const [appli, w, h] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`${appli} ${w} × ${h} : chambre, arrivée A1 et sortie S1`, async ({ page }) => {
    test.setTimeout(90_000);
    await ouvrirChambre(page, appli, w, h);
    await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E, N, 412.48));
    // Replié au départ : une languette ; dépliée sans chambre : « à lever d'abord ».
    const languette = page.locator('.languette-raccords');
    await expect(languette).toHaveAttribute('aria-expanded', 'false');
    await languette.click();
    await expect(page.locator('.bandeau-3 .info-raccords')).toContainText('à lever');
    // La chambre : centre levé au tampon (412.480).
    await prendre(page, E, N, 412.48);
    await expect(page.locator('.bandeau-3 .ouvrage-raccords select')).toHaveValue('P-CH-1');
    await expect(page.locator('.bandeau-3 .ouvrage-raccords')).toContainText('412.480');
    // Arrivée : sans profondeur, refusée.
    await page.locator('.bandeau-3 [data-champ-chantier="raccordSens"][data-valeur="arrivee"]').click();
    await expect(page.locator('.id-a5 input')).toHaveValue('P-CH-1-A1');
    await prendre(page, E + 3, N + 4, 412.3);
    await expect(page.locator('#message-flottant')).toContainText('profondeur');
    // Avec la profondeur : point sur le bord (cercle de 60 cm : 0.18 / 0.24 du centre), FE = 412.480 − 1.62.
    await page.locator('.bandeau-2-raccord [data-chantier="raccordProf"]').fill('1.62');
    await page.locator('.bandeau-2-raccord [data-champ-chantier="raccordPrincipale"][data-valeur="1"]').click();
    await prendre(page, E + 3, N + 4, 412.3);
    await expect(page.locator('.id-a5 input')).toHaveValue('P-CH-1-A2');
    // Sortie.
    await page.locator('.bandeau-3 [data-champ-chantier="raccordSens"][data-valeur="sortie"]').click();
    await expect(page.locator('.id-a5 input')).toHaveValue('P-CH-1-S1');
    await page.locator('.bandeau-2-raccord [data-chantier="raccordProf"]').fill('2,15');
    await page.locator('.bandeau-2-raccord [data-champ-chantier="raccordChute"][data-valeur="1"]').click();
    await prendre(page, E - 5, N, 412.4);
    await montrerListePoints(page);
    await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(3);
    await expect(page.locator('.points-leve-chantier tbody')).toContainText('Arrivée A1');
    await expect(page.locator('.points-leve-chantier tbody')).toContainText('Sortie S1');
    await expect(page.locator('.points-leve-chantier tbody')).toContainText('410.860');
    await expect(page.locator('.points-leve-chantier tbody')).toContainText('410.330');
    // La fiche du point : sur le bord de la chambre.
    await page.locator('.points-leve-chantier tbody tr', { hasText: 'P-CH-1-A1' }).click();
    await expect(page.locator('#fiche-point-plan')).toContainText('2500000.180');
    await expect(page.locator('#fiche-point-plan')).toContainText('1117000.240');
    // Retour à la chambre : le 2e bandeau redevient celui du type.
    await page.locator('#fiche-point-plan [data-action="fermer-fiche"]').first().dispatchEvent('click');
    await page.locator('.bandeau-3 [data-champ-chantier="raccordSens"][data-valeur=""]').click();
    await expect(page.locator('.bandeau-2-raccord')).toHaveCount(0);
    await expect(page.locator('.id-a5 input')).toHaveValue('P-CH-2');
    // L'écran ne défile pas (Topo Android).
    const [haut, vue] = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight]);
    if (appli === 'android') expect(haut).toBeLessThanOrEqual(vue + 2);
  });
}

test('Intermédiaire : pas de bandeau « Arrivées / sorties »', async ({ page }) => {
  await ouvrirChambre(page, 'android', 600, 960, 'intermediaire');
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E, N, 412.48));
  await expect(page.locator('.bandeau-2')).toBeVisible();
  await expect(page.locator('.bandeau-3')).toHaveCount(0);
});
