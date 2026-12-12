// 0.543.0 (n° 202, Expert) : les réseaux levés dans Lever sont montrés tels quels dans l'appli Réseaux (Voir, Implanter),
// la fenêtre Coupe et la 3D ; on les modifie dans Lever (ni ✎ Modifier, ni Supprimer ici).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
import { creerListeDeLevee, creerChantier } from '../src/topo/leve-direct.js';

const E = 2500000, N = 1117000;

/** Projet avec un levé chantier : deux chambres EU reliées (FE 411.180 → 410.860) et une ligne de tuyau EC levée sur le dessus. */
function projetAvecLeve() {
  const projet = creerProjet('Essai');
  const leve = creerListeDeLevee(projet);
  const chantier = creerChantier(projet, leve);
  chantier.nom = 'LV-Chant essai';
  const chambre = (nom, est, tampon, profondeur) => ({ nom, est, nord: N, altitude: tampon, chantier: { libelle: 'CH', nature: 'EU', forme: 'ronde', mode: 'tampon', profondeur, altitudeLevee: tampon, radier: tampon - profondeur, tampon } });
  const raccord = (ouvrage, sens, est, fe) => ({ nom: `${ouvrage}-${sens === 'sortie' ? 'S1' : 'E1'}`, est, nord: N, altitude: fe, chantier: { libelle: 'CH', nature: 'EU', raccord: { ouvrage, sens, numero: 1 }, filEau: fe, diametre: 250, materiau: 'PVC' } });
  const tuyau = (k, est, fe) => ({ nom: `L-EC-TUY-1-${k}`, est, nord: N + 6, altitude: fe, chantier: { libelle: 'TUY', nature: 'EC', mode: 'dessus', diametre: 160, altitudeLevee: fe + 0.16, filEau: fe } });
  leve.points.push(
    chambre('P-EU-CH-1', E, 412.9, 1.72), raccord('P-EU-CH-1', 'sortie', E + 0.3, 411.18),
    chambre('P-EU-CH-2', E + 20, 412.48, 1.62), raccord('P-EU-CH-2', 'arrivee', E + 19.7, 410.86),
    tuyau(1, E, 411.5), tuyau(2, E + 20, 411.3),
  );
  chantier.tuyaux = [{ id: 't1', de: 'P-EU-CH-1-S1', a: 'P-EU-CH-2-E1' }];
  chantier.lignes = [{ noms: ['L-EC-TUY-1-1', 'L-EC-TUY-1-2'], libelle: 'TUY', nature: 'EC' }];
  return projet;
}

test('Topo Tablette Windows : Réseaux › Voir et Implanter montrent les réseaux du levé chantier', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projetAvecLeve())) });
  await page.locator('.tuile-appli[data-appli="reseaux"]').click();
  const ecran = page.locator('#reseaux-ecran');
  await ecran.locator('[data-action="vue-reseaux"][data-valeur="voir"]').click();
  await expect(ecran.locator('.ligne-reseau')).toHaveCount(2);
  await expect(ecran.locator('.ligne-reseau').first()).toContainText('P-EU-CH-1 → P-EU-CH-2');
  await expect(ecran.locator('.ligne-reseau').first()).toContainText('Levé');
  await expect(ecran.locator('.ligne-reseau').nth(1)).toContainText('L-EC-TUY-1');
  // Le réseau du levé : FE des deux bouts, Ø 250, pas de ✎ Modifier ni Supprimer, la coupe se dessine.
  await expect(ecran.locator('h3', { hasText: 'P-EU-CH-1 → P-EU-CH-2' })).toContainText('Ø250');
  await expect(ecran.locator('.note-reseau').first()).toContainText('411.180 → 410.860');
  // Pente entre les centres des chambres (20 m), comme dans Lever : (410.860 − 411.180) / 20 = −1.60 %.
  await expect(ecran.locator('.note-reseau').first()).toContainText('Longueur 20.000 m');
  await expect(ecran.locator('.note-reseau').first()).toContainText('−1.60 %');
  await expect(ecran.locator('.note-leve-reseau')).toContainText('LV-Chant essai');
  await expect(ecran.locator('[data-action="modifier-reseau"]')).toHaveCount(0);
  await expect(ecran.locator('[data-action="supprimer-reseau"]')).toHaveCount(0);
  await expect(ecran.locator('[data-champ="diametre-troncon-reseau"]')).toHaveCount(0);
  await expect(ecran.locator('svg').first()).toBeVisible();
  await ecran.locator('[data-action="coupe-reseau"][data-valeur="axe"]').click();
  await expect(ecran.locator('svg').first()).toBeVisible();
  // Implanter : le réseau levé est dans la liste.
  await ecran.locator('[data-action="vue-reseaux"][data-valeur="implanter"]').click();
  await expect(ecran.locator('select[data-champ="reseau-implanter"] option')).toHaveCount(2);
  await expect(ecran.locator('select[data-champ="reseau-implanter"] option').first()).toContainText('· levé');
  await ecran.locator('[data-action="implanter-reseau"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-onglet', 'terrain');
  expect(erreurs).toEqual([]);
});
