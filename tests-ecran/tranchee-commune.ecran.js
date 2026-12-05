// 0.427.0 (demande n° 76) : Réseaux › Voir : « ＋ Tranchée commune » (2 réseaux, fouille en escalier) : volume de fouille et
// coupe en travers en escalier. Même cas que tests/tranchee-commune.test.js : 95.700 m³.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;

function fichierProjet() {
  const projet = creerProjet('Fouille');
  // Terrain plat à 402.000 (60 m × 30 m).
  const points = [[-20, -15], [40, -15], [40, 15], [-20, 15]].map(([e, n], i) => ({ nom: `t${i}`, est: E0 + e, nord: N0 + n, altitude: 402 }));
  projet.surfaces = [{ id: 'plat', nom: 'Terrain', type: 'landxml', nomFichier: '', points, faces: [[0, 1, 2], [0, 2, 3]] }];
  const reseau = (id, nom, type, diametre, nord, fe) => ({ id, type, nom, diametre, sommets: [{ est: E0, nord: N0 + nord, fe }, { est: E0 + 20, nord: N0 + nord, fe }], tranchee: null, surfaceId: 'plat', source: 'points' });
  projet.canalisations = [reseau('a', 'EU-1', 'EU', 0.2, 0, 400), reseau('b', 'EC-1', 'EC', 0.3, 1, 399)];
  return Buffer.from(ecrireFichierProjet(projet));
}

test.use({ viewport: { width: 1280, height: 900 } });

test('Réseaux : tranchée commune en escalier, volume de fouille', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'fouille.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="reseaux"]').click();
  const ecran = page.locator('#reseaux-ecran');
  await ecran.locator('[data-action="vue-reseaux"][data-valeur="voir"]').click();
  await ecran.locator('[data-action="nouvelle-commune"]').click();
  // Sans réseau coché : message, rien d'enregistré.
  await ecran.locator('[data-action="enregistrer-commune"]').click();
  await expect(page.getByText('Choisis au moins un autre réseau')).toBeVisible();
  await ecran.locator('[data-action="commune-reseau"][data-id="b"]').click();
  await ecran.locator('[data-champ="marge-commune"]').fill('0.3');
  await ecran.locator('[data-champ="lit-commune"]').fill('0.1');
  await ecran.locator('[data-action="enregistrer-commune"]').click();
  const cadre = ecran.locator('.cadre-commune');
  await expect(cadre).toContainText('Tranchée commune « TC-1 »');
  await expect(cadre).toContainText('EU-1 + EC-1');
  await expect(cadre.locator('.volume-commune')).toContainText('95.700 m³');
  // Coupe en travers : la fouille en escalier (un seul polygone), fond à 2 marches.
  await expect(ecran.locator('.svg-coupe-reseau .tranchee-commune-coupe')).toHaveCount(1);
  const fond = await ecran.locator('.svg-coupe-reseau .fond-commune-coupe').getAttribute('points');
  expect(fond.trim().split(/\s+/)).toHaveLength(4);
  // EC-1 montre aussi la même tranchée commune.
  await ecran.locator('[data-action="choisir-reseau"][data-id="b"]').click();
  await expect(ecran.locator('.cadre-commune')).toContainText('95.700 m³');
  // 0.433.0 : sur le plan, le fond et les crêtes de la tranchée commune, avec son nom.
  await expect(page.locator('.tranchee-commune-plan')).toHaveCount(1);
  await expect(page.locator('.crete-tranchee-commune')).toHaveCount(1);
  await expect(page.locator('.nom-tranchee-commune')).toHaveText('TC-1');
  if (process.env.IMAGES) {
    await page.locator('[data-action="tout-voir"]').first().click();
    await page.screenshot({ path: 'tests-ecran/tmp/tranchee-commune-plan.png' });
    await page.screenshot({ path: 'tests-ecran/tmp/tranchee-commune.png', fullPage: true });
    await ecran.locator('.svg-coupe-reseau').screenshot({ path: 'tests-ecran/tmp/tranchee-commune-coupe.png' });
  }
  // Supprimer : les réseaux restent, « ＋ Tranchée commune » revient.
  page.once('dialog', (d) => d.accept());
  await ecran.locator('[data-action="supprimer-commune"]').click();
  await expect(ecran.locator('[data-action="nouvelle-commune"]')).toBeVisible();
  await expect(ecran.locator('.ligne-reseau')).toHaveCount(2);
  await expect(page.locator('.tranchee-commune-plan')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

// 0.434.0 : Réseaux › Implanter : les bords de la tranchée commune (fond et haut du talus), dans Topo Android.
test('Réseaux : implanter le bord G du fond de la tranchée commune', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'fouille.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="reseaux"]').click();
  const ecran = page.locator('#reseaux-ecran');
  await ecran.locator('[data-action="vue-reseaux"][data-valeur="voir"]').click();
  await ecran.locator('[data-action="nouvelle-commune"]').click();
  await ecran.locator('[data-action="commune-reseau"][data-id="b"]').click();
  await ecran.locator('[data-champ="marge-commune"]').fill('0.3');
  await ecran.locator('[data-champ="lit-commune"]').fill('0.1');
  await ecran.locator('[data-champ="talus-commune"]').fill('1');
  await ecran.locator('[data-action="enregistrer-commune"]').click();
  await ecran.locator('[data-action="vue-reseaux"][data-valeur="implanter"]').click();
  await expect(ecran.locator('.titre-commune-implanter')).toContainText('Tranchée commune « TC-1 »');
  await ecran.locator('[data-action="cible-reseau"][data-valeur="communeHautG"]').click();
  await expect(ecran).toContainText('Altitude : celle du bord');
  await ecran.locator('[data-action="cible-reseau"][data-valeur="communeFondG"]').click();
  await ecran.locator('[data-action="implanter-reseau"]').click();
  await expect(page.getByText('TC-1 · bord G du fond').first()).toBeVisible();
  expect(erreurs).toEqual([]);
});
