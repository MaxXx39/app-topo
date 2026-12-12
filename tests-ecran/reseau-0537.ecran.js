// 0.537.0 (n° 201, lot 3 « réseau ») : « Relier » proposé après une chambre, entrée E1, pente entre les centres,
// contre-pente en rouge avec un message, grille toujours EC avec sa liste « Nature grille ».
import { test, expect } from '@playwright/test';
import { poserTuyauSurSchema, ouvrirTopo, choisirNature, toutVoir } from './outils.js';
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

async function ouvrirLeve(page, appli, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await ouvrirTopo(page, { appli, mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
}

for (const [appli, w, h] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`${appli} : Relier après une chambre, entrée E1, contre-pente en rouge`, async ({ page }) => {
    test.setTimeout(90_000);
    await ouvrirLeve(page, appli, w, h);
    await page.locator('.case-type-bandeau').click();
    await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
    await choisirNature(page);
    await prendre(page, E, N, 412.9);
    // 1re chambre : pas d'autre ouvrage, pas de « Relier » dans la barre.
    await expect(page.locator('#barre-editer-chambre [data-action="relier"]')).toHaveCount(0);
    await poserTuyauSurSchema(page, { accroche: 6, sens: 'sortie', champs: { profondeur: '1.72' } }); // FE 411.180
    await prendre(page, E + 20, N, 412.48);
    await expect(page.locator('#barre-editer-chambre [data-action="relier"]')).toBeVisible();
    // Entrée à 0.50 m : FE 411.980, plus haut que la sortie (411.180) : contre-pente.
    await poserTuyauSurSchema(page, { accroche: 18, sens: 'arrivee', champs: { profondeur: '0.50' } });
    await toutVoir(page); // 0.538.0 (R43)
    await page.locator('.crayon-plan').click();
    await page.locator('.menu-crayon-plan [data-outil="relier"]').click();
    const centres = () => page.evaluate(() => [...document.querySelectorAll('.panneau-plan svg circle.ouvrage-reseau')].map((c) => {
      const r = c.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    }));
    await page.mouse.click(...(await centres())[0]);
    await page.waitForTimeout(300); // 0.539.0 (n° 203) : le plan se cadre sur la chambre et ses voisines
    await page.mouse.click(...(await centres())[1]);
    await expect(page.locator('#message-flottant')).toContainText('Contre-pente');
    await expect(page.locator('#message-flottant')).toContainText('P-EU-CH-2-E1');
    await page.locator('#barre-raccorder [data-action="finir-raccorder"]').click();
    // 0.8 m sur 20 m entre les centres = −4.0 %.
    await expect(page.locator('.texte-tuyau.contre-pente')).toContainText('-4.0 % contre-pente');
    expect(await page.locator('.texte-tuyau.contre-pente').evaluate((t) => getComputedStyle(t).fill)).toBe('rgb(220, 38, 38)');
    await page.screenshot({ path: `tests-ecran/tmp/0537-${appli}-contre-pente.png` });
  });
}

test('Topo Tablette Windows : grille sans nature à choisir, liste « Nature grille »', async ({ page }) => {
  await ouvrirLeve(page, 'tablette-windows', 1280, 800);
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Grille' }).first().click();
  await expect(page.locator('.bouton-nature-a5:visible')).toHaveCount(0);
  const liste = page.locator('.bandeau-2 select[data-chantier="autre:Nature grille"]');
  await expect(liste.locator('option')).toContainText(['Ronde', 'Carré', 'Rectangle', 'Dépotoir', 'Avaloir']);
});
