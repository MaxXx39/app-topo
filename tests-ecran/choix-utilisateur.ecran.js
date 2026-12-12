// 0.402.0 (demande n° 40) : au démarrage, le dernier utilisateur en jaune, les 2 d'avant, puis la recherche.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const UTILISATEURS = [
  { id: 'a', nom: 'GAUSSET', prenom: 'Quentin', abreviation: 'GAQ' },
  { id: 'b', nom: 'GARCIA', prenom: 'Ana', abreviation: 'GAA' },
  { id: 'c', nom: 'DE MATOS', prenom: 'Stéphan', abreviation: 'DES' },
  { id: 'd', nom: 'ZBINDEN', prenom: 'Luc', abreviation: 'ZBL' },
];

test('Qui utilise Topo ? : derniers en haut, recherche par lettres', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  await page.addInitScript((u) => {
    if (sessionStorage.getItem('essai-pret')) return;
    sessionStorage.setItem('essai-pret', '1');
    localStorage.setItem('topo-listes-partagees', JSON.stringify({ utilisateurs: u }));
    localStorage.setItem('topo-appareil', JSON.stringify({ id: 'x', nom: 'Tablette essai', utilisateur: 'ZBINDEN Luc', utilisateursRecents: ['ZBINDEN Luc', 'GARCIA Ana', 'DE MATOS Stéphan'] }));
  }, UTILISATEURS);
  const erreurs = await ouvrirTopo(page, { appli: 'android' });
  // La fenêtre de démarrage s'ouvre toute seule (il y a une liste d'utilisateurs).
  const fenetre = page.locator('dialog.fenetre-utilisateur[open]');
  await expect(fenetre.locator('.dernier-utilisateur')).toContainText('ZBINDEN Luc');
  await expect(fenetre.locator('.derniers-utilisateurs [data-nom]')).toHaveText([/GARCIA Ana/, /DE MATOS Stéphan/]);
  await expect(fenetre.locator('.liste-utilisateurs [data-nom]')).toHaveText([/Invité/, /GAUSSET Quentin/]);
  await fenetre.locator('.recherche-utilisateur').fill('ga');
  await expect(fenetre.locator('.liste-utilisateurs [data-nom]')).toHaveText([/GARCIA Ana/, /GAUSSET Quentin/]);
  await fenetre.locator('.recherche-utilisateur').fill('gau');
  await fenetre.locator('.recherche-utilisateur').press('Enter');
  await expect(fenetre.locator('.dernier-utilisateur')).toHaveCount(0); // étape suivante (ou fenêtre fermée)
  const app = await page.evaluate(() => JSON.parse(localStorage.getItem('topo-appareil')));
  expect(app.utilisateur).toBe('GAUSSET Quentin');
  expect(app.utilisateursRecents).toEqual(['GAUSSET Quentin', 'ZBINDEN Luc', 'GARCIA Ana']);
  expect(erreurs).toEqual([]);
});

// 0.413.0 : clavier de Topo ouvert (Topo Tablette Windows, paysage) : les personnes trouvées restent au-dessus du clavier.
test('Qui utilise Topo ? : OK du clavier de Topo choisit la personne trouvée', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript((u) => {
    if (sessionStorage.getItem('essai-pret')) return;
    sessionStorage.setItem('essai-pret', '1');
    localStorage.setItem('topo-listes-partagees', JSON.stringify({ utilisateurs: u }));
    localStorage.setItem('topo-appareil', JSON.stringify({ id: 'x', nom: 'Tablette essai', utilisateur: 'ZBINDEN Luc', utilisateursRecents: ['ZBINDEN Luc', 'GARCIA Ana', 'DE MATOS Stéphan'] }));
  }, UTILISATEURS);
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', clavier: true });
  const fenetre = page.locator('dialog.fenetre-utilisateur[open]');
  await fenetre.locator('.recherche-utilisateur').click();
  const clavier = page.locator('.clavier-topo');
  await expect(clavier).toBeVisible();
  for (const t of ['g', 'a', 'u']) await clavier.locator(`[data-touche="${t}"]`).click();
  const trouve = fenetre.locator('.liste-utilisateurs [data-nom]', { hasText: 'GAUSSET Quentin' });
  // 0.541.0 (n° 204) : clavier en page complète : la liste est filtrée derrière ; OK choisit la 1re personne trouvée
  // (comme Entrée), sinon ✕ range le clavier et on touche la personne.
  await expect(trouve).toHaveCount(1);
  await expect(clavier.locator('.clavier-topo-touche.ok')).toHaveText('OK');
  await clavier.locator('.clavier-topo-touche.ok').click();
  await expect(page.locator('dialog.fenetre-utilisateur[open]')).toHaveCount(0);
  const app = await page.evaluate(() => JSON.parse(localStorage.getItem('topo-appareil')));
  expect(app.utilisateur).toBe('GAUSSET Quentin');
  expect(erreurs).toEqual([]);
});
