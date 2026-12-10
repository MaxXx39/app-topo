// 0.489.0 (demande n° 158) : levé chantier : nature gardée (liste qui n'envoie que « change »), remarque vidée après
// chaque point, liste des points du levé, question « Continuer / Nouvelle ligne » en revenant de Point à Ligne.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, montrerListePoints } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const etat = (est) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord: 1117000, altitude: 400 } });

for (const [appli, largeur, hauteur] of [['android', 800, 1280], ['tablette-windows', 1280, 800]]) {
  test(`Levé chantier (${appli}) : nature, remarque, liste des points, reprise de ligne`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: largeur, height: hauteur });
    await ouvrirTopo(page, { appli, mode: 'expert' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await page.locator('.bouton-nature[data-valeur="chantier"]').click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click(); // 0.496.0 (n° 169)
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await page.locator('.case-type-bandeau').click();
    await page.locator('.fenetre-type-leve button', { hasText: 'Bordure' }).first().click();
    await expect(page.locator('.case-role-bandeau [data-role="ligne"]')).toHaveClass(/actif/);
    // Nature choisie par un simple « change » (comme certaines tablettes) : gardée après la remarque et un redessin.
    await page.evaluate(() => { const s = document.querySelector('.bandeau-2 select[data-chantier="nature"]'); s.value = 'Basse'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.locator('.bandeau-2 input[data-chantier="remarque"]').fill('fissure');
    const ok = page.locator('.clavier-topo-touche.ok');
    if (await ok.isVisible()) await ok.click();
    await montrerListePoints(page);
    // Trois points sur la ligne.
    for (const x of [0, 5, 9]) {
      await page.evaluate(([e, x]) => {
        (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est: 2500000 + x, nord: 1117000, altitude: 400, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
        window.recevoirEtatRecepteur(e);
      }, [etat(2500000 + x), x]);
      await page.getByRole('button', { name: /^Enreg\./ }).click();
      await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount([0, 5, 9].indexOf(x) + 1);
      // La remarque ne sert qu'au point pris.
      await expect(page.locator('.bandeau-2 input[data-chantier="remarque"]')).toHaveValue('');
    }
    await expect(page.locator('.bandeau-2 select[data-chantier="nature"]')).toHaveValue('Basse');
    const premiere = page.locator('.points-leve-chantier tbody tr').first();
    await expect(premiere).toContainText('L-BORD-1-3');
    await expect(premiere).toContainText('Basse');
    await expect(page.locator('.points-leve-chantier tbody tr').last()).toContainText('fissure');
    await expect(page.locator('.resume-terrain')).toHaveCount(0);
    // 0.491.0 : pas de ✕ dans la liste ; toucher un point = sa fiche ; la flèche plie la liste.
    await expect(page.locator('.points-leve-chantier [data-action="supprimerPointLevee"]')).toHaveCount(0);
    await page.locator('tr[data-point-leve="L-BORD-1-2"]').click();
    await expect(page.locator('#fiche-point-plan')).toContainText('L-BORD-1-2');
    await page.locator('#fiche-point-plan [data-action="fermer-fiche"]').first().click();
    // 0.504.0 (n° 174) : Topo Android aussi : languette jaune (⌄ / ⌃) posée sur le bord du plan.
    // 0.508.0 : Topo Android : deux flèches ⌃ ⌄ à la place de la languette.
    const fleches = page.locator('.fleches-a5');
    const android = await fleches.isVisible();
    await (android ? fleches.locator('[data-action="descendreA5"]') : page.locator('.languette-points')).click();
    await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(0);
    await (android ? fleches.locator('[data-action="monterA5"]') : page.locator('.languette-points')).click();
    await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(3);
    // Point puis Ligne : question « Continuer / Nouvelle ligne ».
    await page.locator('.case-role-bandeau [data-role="isole"]').click();
    await page.locator('.case-role-bandeau [data-role="ligne"]').click();
    const question = page.locator('dialog[open]');
    await expect(question).toContainText('Continuer L-BORD-1');
    await question.getByRole('button', { name: 'Nouvelle ligne' }).click();
    await expect(page.locator('.ligne-bandeau2')).toContainText('L-BORD-2');
    await expect(page.locator('.ligne-bandeau2')).toContainText('0 pt(s)');
  });
}

// 0.490.0 (demande n° 159) : Topo Tablette Windows : Lever › Menu, menu rangé : plus rien de Lever (ni Enreg.) sur le plan.
test('Menu rangé (Windows) : aucune info de Lever sur le plan', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click(); // 0.496.0 (n° 169)
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  const enreg = page.getByRole('button', { name: /^Enreg\./ });
  await expect(enreg).toBeVisible();
  await page.getByRole('button', { name: 'Lever', exact: true }).click();
  await page.locator('.languette-menu').click();
  await expect(page.locator('.bouton-menu-range')).toBeVisible();
  await expect(enreg).toBeHidden();
  await expect(page.locator('.bandeau-2')).toBeHidden();
});
