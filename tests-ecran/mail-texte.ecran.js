// 0.433.0 (n° 86, réponse du 05.12) : le mail envoyé depuis Exporter a un objet « affaire · projet · contenu du date » et un
// message (affaire, projet, fichier joint, utilisateur, tablette, date et heure). Ici sur Topo Tablette Windows (faux pont).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Mail : objet et message préparés par Topo', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('essai-pret')) return;
    sessionStorage.setItem('essai-pret', '1');
    localStorage.setItem('topo-listes-partagees', JSON.stringify({ adresses: ['chef@essai.ch'], utilisateurs: [{ id: 'a', nom: 'GOYARD', prenom: 'Maxime', abreviation: 'MGO' }] }));
    localStorage.setItem('topo-appareil', JSON.stringify({ id: 'x', nom: 'Tablette 7', utilisateur: 'GOYARD Maxime' }));
  });
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'expert' });
  await page.locator('dialog.fenetre-utilisateur[open] [data-nom]').first().click();
  const projet = creerProjet('Gravière Nord');
  projet.cartouche = { ...(projet.cartouche ?? {}), affaire: '10203' };
  projet.leves = [{ id: 'l1', nom: 'LV-libre', importeLe: '2026-12-05T08:00:00Z', points: [{ nom: '1', est: 2500000, nord: 1117000, altitude: 400 }, { nom: '2', est: 2500010, nord: 1117000, altitude: 401 }] }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'g.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.getByRole('button', { name: 'Exporter', exact: true }).first().click();
  const ex = page.locator('#exporter-projet');
  await ex.locator('[data-format-export="csv"]').click();
  await ex.locator('[data-action="exporter"]').click();
  await page.locator('dialog[open] [data-cle="mail"]').click();
  const lire = () => page.evaluate(() => JSON.stringify(window.__messagesWindows.find((m) => JSON.stringify(m).includes('partagerFichier')) ?? ''));
  await expect.poll(lire).toContain('partagerFichier');
  const texte = await lire();
  expect(texte).toContain('chef@essai.ch');
  expect(texte).toMatch(/10203 · Gravière Nord · [^"]+ du \d\d\.\d\d\.\d{4}/);
  expect(texte).toContain('Affaire : 10203\\nProjet : Gravière Nord\\nFichier joint : 10203_');
  expect(texte).toContain('GOYARD Maxime (MGO)\\nEnvoyé depuis Tablette 7 le ');
  expect(erreurs).toEqual([]);
});
