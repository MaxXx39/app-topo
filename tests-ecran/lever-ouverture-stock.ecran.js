// 0.492.0 (demandes n° 158, 160, 162) : Lever s'ouvre sur « + Nouveau levé » et la liste des levés du projet (plus de Stock,
// Terrain… dans Lever) ; l'appli Stock (dès Intermédiaire) a ses stocks à elle ; la fiche d'un point écrit « abréviation · nom ».
import { test, expect } from '@playwright/test';
import { ouvrirTopo, montrerListePoints, choisirType } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };

/** Revient à la page Applications par le bouton de la bande du bas. */
async function menu(page) {
  await page.locator('#bande-appli [data-nav="appli"]').first().click();
  await expect(page.locator('.tuile-appli').first()).toBeVisible();
}

for (const [appli, largeur, hauteur] of [['android', 800, 1280], ['tablette-windows', 1280, 800]]) {
  test(`Ouverture de Lever et appli Stock (${appli})`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'intermediaire' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    // Plus de choix de nature : un seul « + Nouveau levé », pas encore de liste.
    await expect(page.locator('.ouverture-leve .bouton-nature')).toHaveCount(1);
    await expect(page.locator('.bouton-nature[data-valeur="stock"]')).toHaveCount(0);
    await expect(page.locator('.liste-levees-ouverture')).toHaveCount(0);
    await page.getByRole('button', { name: '+ Nouveau levé' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click(); // 0.496.0 (n° 169)
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await page.evaluate((e) => {
      window.AppliAndroid ??= {};
      window.AppliAndroid.prendrePoint = () => JSON.stringify({ ok: true, point: { est: 2500001, nord: 1117000, altitude: 400, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
      window.recevoirEtatRecepteur(e);
    }, etat);
    await choisirType(page); // 0.509.0 : pas de type au départ
    await page.getByRole('button', { name: /^Enreg\./ }).click();
    await montrerListePoints(page);
    await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(1);
    // n° 162 : abréviation et nom complet du type (liste et fiche).
    await expect(page.locator('.points-leve-chantier tbody tr').first()).toContainText('·');
    await page.locator('.points-leve-chantier tbody tr').first().click();
    await expect(page.locator('#fiche-point-plan tr', { hasText: 'Libellé' })).toContainText(' · ');
    await page.locator('#fiche-point-plan [data-action="fermer-fiche"]').first().click();
    // Rouvrir Lever : la liste des levés (celui-ci, 1 pt) ; le toucher le reprend.
    await menu(page);
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await expect(page.locator('.ligne-levee-ouverture')).toHaveCount(1);
    await expect(page.locator('.ligne-levee-ouverture')).toContainText('1 pt');
    await page.locator('.ligne-levee-ouverture').click();
    await montrerListePoints(page);
    await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(1);
    // Appli Stock : ses stocks seulement (aucun encore), « + Nouveau stock » ouvre un stock avec son contour.
    await menu(page);
    await page.locator('.tuile-appli[data-appli="stock"]').click();
    await expect(page.locator('.liste-levees-ouverture')).toHaveCount(0);
    await page.getByRole('button', { name: '+ Nouveau stock' }).click();
    await page.locator('.fenetre-categorie-stock').getByRole('button', { name: 'Sans catégorie' }).click(); // 0.513.0
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await expect(page.locator('[data-role="contour"]:visible').first()).toBeVisible();
    // Retour à Lever : le stock n'est pas dans sa liste.
    await menu(page);
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await expect(page.locator('.ligne-levee-ouverture')).toHaveCount(1);
    await menu(page);
    await page.locator('.tuile-appli[data-appli="stock"]').click();
    await expect(page.locator('.ligne-levee-ouverture')).toHaveCount(1);
    // 0.494.0 (n° 158) : roue ⚙ : le stock part dans les archives, avec confirmation.
    await page.locator('.roue-levee-ouverture').click();
    // Intermédiaire : un seul « Supprimer », qui range dans les archives (comme la page Gérer).
    await expect(page.locator('dialog[open]').getByRole('button', { name: /^Supprimer/ })).toHaveCount(1);
    await expect(page.locator('dialog[open]').getByRole('button', { name: /^Archiver/ })).toHaveCount(0);
    await page.locator('dialog[open]').getByRole('button', { name: /^Supprimer/ }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Supprimer', exact: true }).click();
    await expect(page.locator('.liste-levees-ouverture')).toHaveCount(0);
    expect(erreurs).toEqual([]);
  });
}
