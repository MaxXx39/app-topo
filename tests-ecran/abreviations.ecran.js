// 0.407.0 (demandes n° 37 et 43) : abréviations à la règle MGO (mises à jour au démarrage), recherche dans Matériel ›
// Utilisateurs, abréviation dans « Dessiné par ».
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const UTILISATEURS = [
  { id: 'a', nom: 'GOYARD', prenom: 'Maxime', abreviation: 'GOM' }, // ancienne règle : devient MGO
  { id: 'b', nom: 'GAUSSET', prenom: 'Quentin', abreviation: 'GAQ' }, // ancienne règle : devient QGA
  { id: 'c', nom: 'DE MATOS', prenom: 'Stéphan', abreviation: 'STE' }, // tapée à la main : gardée
];

test('Abréviations MGO, recherche des utilisateurs, « Dessiné par »', async ({ page }) => {
  await page.addInitScript((u) => {
    if (sessionStorage.getItem('essai-pret')) return;
    sessionStorage.setItem('essai-pret', '1');
    localStorage.setItem('topo-listes-partagees', JSON.stringify({ utilisateurs: u }));
    localStorage.setItem('topo-appareil', JSON.stringify({ id: 'x', nom: 'Tablette essai', utilisateur: 'GOYARD Maxime' }));
  }, UTILISATEURS);
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  // Fenêtre de démarrage : continuer comme le dernier utilisateur
  const demarrage = page.locator('dialog.fenetre-utilisateur[open]');
  await expect(demarrage.locator('.dernier-utilisateur')).toContainText('MGO');
  await demarrage.locator('.dernier-utilisateur').click();
  // Mise à jour au démarrage
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('topo-listes-partagees')).utilisateurs.map((u) => u.abreviation).join(','))).toBe('MGO,QGA,STE');
  // Tuile du haut : l'abréviation de l'utilisateur (c'est elle qui va dans « Dessiné par »)
  await expect(page.locator('#pastille-utilisateur')).toHaveText('MGO');
  // Matériel › Utilisateurs : recherche
  await page.locator('.tuile-appli[data-appli="materiel"]').click();
  const materiel = page.locator('dialog.page-materiel[open]');
  await materiel.locator('[data-partie="utilisateurs"]').click();
  const lignes = materiel.locator('tr[data-utilisateur]:not([hidden])');
  await expect(lignes).toHaveCount(4);
  await materiel.locator('[data-utilisateur-chercher]').fill('max go');
  await expect(lignes).toHaveCount(1);
  await expect(lignes.first()).toHaveAttribute('data-a', 'MGO');
  await materiel.locator('[data-utilisateur-chercher]').fill('qga');
  await expect(lignes).toHaveCount(1);
  await expect(lignes.first()).toHaveAttribute('data-n', 'GAUSSET');
  await materiel.locator('[data-utilisateur-chercher]').fill('zzz');
  await expect(lignes).toHaveCount(0);
  await expect(materiel.locator('[data-utilisateur-rien]')).toBeVisible();
  await page.screenshot({ path: 'test-results/utilisateurs-recherche.png' });
  expect(erreurs).toEqual([]);
});
