// 0.415.0 : tuile « Nouvel utilisateur » dans « Qui utilise Topo ? » (n° 73, Expert) et bouton « Réduire » (n° 74).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const UTILISATEURS = [{ id: 'a', nom: 'GAUSSET', prenom: 'Quentin', abreviation: 'GAQ' }];
const preparer = (page) => page.addInitScript((u) => {
  if (sessionStorage.getItem('essai-pret')) return;
  sessionStorage.setItem('essai-pret', '1');
  localStorage.setItem('topo-listes-partagees', JSON.stringify({ utilisateurs: u }));
  localStorage.setItem('topo-appareil', JSON.stringify({ id: 'x', nom: 'Tablette essai', utilisateur: 'GAUSSET Quentin' }));
}, UTILISATEURS);

test('Qui utilise Topo ? : Nouvel utilisateur (Expert) ajouté et choisi', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  await preparer(page);
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'expert' });
  const fenetre = page.locator('dialog.fenetre-utilisateur[open]');
  await fenetre.locator('summary', { hasText: 'Nouvel utilisateur' }).click();
  await fenetre.locator('[data-nouveau-nom]').fill('Goyard');
  await fenetre.locator('[data-nouveau-prenom]').fill('Maxime');
  await fenetre.locator('[data-action="utilisateur-ajouter"]').click();
  await expect(fenetre.locator('.dernier-utilisateur')).toHaveCount(0);
  const app = await page.evaluate(() => JSON.parse(localStorage.getItem('topo-appareil')));
  expect(app.utilisateur).toBe('GOYARD Maxime');
  const listes = await page.evaluate(() => JSON.parse(localStorage.getItem('topo-listes-partagees')));
  expect(listes.utilisateurs.find((u) => u.nom === 'GOYARD').abreviation).toBe('MGO');
  expect(erreurs).toEqual([]);
});

test('Qui utilise Topo ? : pas de Nouvel utilisateur en Intermédiaire', async ({ page }) => {
  await preparer(page);
  await ouvrirTopo(page, { appli: 'web' });
  await expect(page.locator('dialog.fenetre-utilisateur[open] [data-nom]').first()).toBeVisible();
  await expect(page.locator('dialog.fenetre-utilisateur .nouvel-utilisateur-demarrage')).toHaveCount(0);
});

test('Réduire : Topo Tablette Windows oui, Topo Bureau non', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows' });
  const reduire = page.locator('.pied-applis .bouton-pied-applis.reduire');
  await expect(reduire).toBeVisible();
  await expect(page.locator('.pied-applis .bouton-pied-applis.fermer')).toBeVisible();
  await reduire.click();
  const messages = await page.evaluate(() => window.__messagesWindows.map((m) => JSON.stringify(m)).join(' '));
  expect(messages).toContain('reduireAppli');
  await page.screenshot({ path: 'tests-ecran/tmp/reduire.png' });
  expect(erreurs).toEqual([]);
});

test('Réduire : pas sur Topo Bureau', async ({ page }) => {
  await ouvrirTopo(page, { appli: 'bureau' });
  await expect(page.locator('.pied-applis .bouton-pied-applis').first()).toBeVisible();
  await expect(page.locator('.pied-applis .bouton-pied-applis.reduire')).toHaveCount(0);
});
