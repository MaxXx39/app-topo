// 0.538.0 (n° 201, lot 4 « affichage ») : crayon juste au-dessus des bandeaux, étiquettes = nom + altitude, plus de
// colonne Type, « Éditer la chambre » caché après un changement de type, Lever rouvert tel quel au retour,
// liste des points pliée retenue (Topo Tablette Windows), « Enregistrer » dans l'éditeur de chambre.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirNature } from './outils.js';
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

async function choisir(page, nom) {
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: nom }).first().click();
  await choisirNature(page);
}

for (const [appli, w, h] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`${appli} : crayon, étiquettes, liste, Éditer la chambre, retour dans Lever`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    await ouvrirTopo(page, { appli, mode: 'expert' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await page.locator('.bouton-nature[data-valeur="chantier"]').click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await choisir(page, 'Chambre');
    await prendre(page, E, N, 412.9);
    await prendre(page, E + 6, N + 2, 412.5);

    // R19 : étiquette = nom + altitude, sans les attributs (Ø…).
    const textes = await page.locator('#plan svg.plan text').allTextContents();
    expect(textes.some((t) => t.includes('P-EU-CH-1'))).toBe(true);
    expect(textes.some((t) => t.includes('412.900'))).toBe(true);
    expect(textes.some((t) => /Ø|FE /.test(t))).toBe(false);

    // R14 : crayon en bas à gauche du plan, juste au-dessus des bandeaux.
    const crayon = await page.locator('.crayon-plan').boundingBox();
    const bandeaux = await page.locator('.bandeau-2, .bandeau-3').first().boundingBox();
    expect(crayon.y + crayon.height).toBeLessThanOrEqual(bandeaux.y + 1);
    expect(bandeaux.y - (crayon.y + crayon.height)).toBeLessThan(35); // la barre d'échelle reste visible sous lui

    // R24 : « Éditer la chambre » dans le bandeau, caché dès qu'on change de type, jusqu'au prochain point.
    await page.locator('#barre-editer-chambre [data-action="continuer"]').click().catch(() => {});
    await expect(page.locator('.bouton-editer-chambre')).toBeVisible();
    await choisir(page, 'Grille');
    await expect(page.locator('.bouton-editer-chambre')).toHaveCount(0);
    await choisir(page, 'Chambre');
    await expect(page.locator('.bouton-editer-chambre')).toHaveCount(0);
    await prendre(page, E + 12, N, 412.2);
    await expect(page.locator('.bouton-editer-chambre')).toBeVisible();

    // R49 : « Enregistrer » en entier dans l'éditeur de chambre.
    await page.locator('#barre-editer-chambre [data-action="editer"]').click();
    await page.locator('.fenetre-editeur-chambre [data-accroche="6"]').click({ force: true });
    await expect(page.locator('.fenetre-editeur-chambre .bouton-enreg-editeur')).toHaveText('Enregistrer');
    await page.locator('.fenetre-editeur-chambre [data-action="fermer"]').click();

    // R21 : plus de colonne Type dans la liste des points.
    if (appli === 'android') await page.locator('.fleches-a5 [data-action="monterA5"]').first().click();
    await expect(page.locator('.points-leve-chantier thead')).toContainText('Nature');
    await expect(page.locator('.points-leve-chantier thead')).not.toContainText('Type');
    await page.screenshot({ path: `tests-ecran/tmp/0538-${appli}-leve.png` });

    // R42 : Topo Tablette Windows : la liste pliée est retenue sur l'appareil.
    if (appli === 'tablette-windows') {
      await page.locator('.points-leve-chantier [data-action="basculerListePoints"]:visible').first().click();
      expect(await page.evaluate(() => localStorage.getItem('topo-liste-points-lever'))).toBe('repliee');
      await page.locator('.points-leve-chantier [data-action="basculerListePoints"]:visible').first().click();
      expect(await page.evaluate(() => localStorage.getItem('topo-liste-points-lever'))).toBe('depliee');
    }

    // R28 : retour par la page des applications : le levé et le type sont toujours là.
    await page.locator('.partie-appli[data-nav="appli"]').click();
    await expect(page.locator('body.page-applis-ouverte')).toHaveCount(1);
    await expect(page.locator('.crayon-plan')).toBeHidden();
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await expect(page.locator('.case-type-bandeau')).toContainText('Chambre');
    await expect(page.locator('.bouton-nature[data-valeur="chantier"]')).toHaveCount(0);
  });
}
