// 0.450.0 (demande n° 123, maquette B) : Matériel › Planning › « Prévu + vu » : deux bandes par article (en haut le prévu, en
// bas ce que les tablettes ont vu, couleur du chantier) ; un jour qui ne colle pas est encadré en rouge.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const PARC = {
  version: 1, modifieLe: '2026-12-01T08:00:00Z',
  categories: [{ id: 'c1', nom: 'Tablettes', logo: '' }],
  articles: [{ id: 'a1', numero: '9534', designation: 'Tablette 9534', categorieId: 'c1', couleur: '#F4A6B8', statut: 'actif' }],
  chantiers: [
    { id: 'k1', numero: '10203', nom: 'Gland', cle: '10203', archive: false },
    { id: 'k2', numero: '10311', nom: 'Nyon', cle: '10311', archive: false },
  ],
  affectations: [{ id: 'f1', articleId: 'a1', chantierId: 'k1', debut: '2026-12-07', fin: '2026-12-18' }],
};
const ligne = (jour, projet) => ({ jour, projetId: projet, projet, appareil: 'Tablette', utilisateur: '', article: '9534', ouvertures: 1, debut: `${jour}T08:00:00Z`, fin: `${jour}T16:00:00Z`, points: 4, implantations: 0, controles: 0 });
const JOURNAL = { appareilId: 'x', appareil: 'Tablette', utilisateur: '', article: '9534', modifieLe: '2026-12-15T16:00:00Z', jours: [ligne('2026-12-07', '10203 Gland'), ligne('2026-12-08', '10203 Gland'), ligne('2026-12-09', '10311 Nyon')], controles: [] };

test('Matériel : « Prévu + vu » en deux bandes, jour à vérifier encadré', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-16T10:00:00') });
  await page.setViewportSize({ width: 1280, height: 900 });
  const erreurs = await ouvrirTopo(page, { mode: 'expert', appli: 'bureau' });
  await page.evaluate(async ({ parc, journal }) => {
    localStorage.setItem('topo-journal', JSON.stringify(journal));
    await new Promise((ok, ko) => {
      const d = indexedDB.open('topo-materiel', 1);
      d.onupgradeneeded = () => { d.result.createObjectStore('parc'); d.result.createObjectStore('fichiers', { keyPath: 'id' }); };
      d.onsuccess = () => { const t = d.result.transaction('parc', 'readwrite'); t.objectStore('parc').put(parc, 'parc'); t.oncomplete = () => { d.result.close(); ok(); }; t.onerror = () => ko(t.error); };
      d.onerror = () => ko(d.error);
    });
  }, { parc: PARC, journal: JOURNAL });
  await page.locator('.tuile-appli[data-appli="materiel"]').click();
  const materiel = page.locator('dialog.page-materiel[open]');
  await expect(materiel).toBeVisible();
  // Plus de « Réel » ni « Comparer » : « Prévu » et « Prévu + vu ».
  await expect(materiel.locator('[data-action="affichage-reel"]')).toHaveCount(0);
  await materiel.locator('[data-action="affichage-comp"]').click();
  await expect(materiel.locator('[data-action="affichage-comp"]')).toHaveText('Prévu + vu');
  const grille = materiel.locator('.grille-planning.deux-bandes');
  await expect(grille).toBeVisible();
  // Lu 7 et ma 8 : vus à Gland comme prévu (bande du bas, pas de cadre) ; me 9 : vu à Nyon (cadre rouge) ; je 10 → ma 15 :
  // prévus, pas vus (bande pointillée, cadre).
  const jour = (j) => grille.locator(`.ligne-pl[data-article="a1"] .jour-pl[data-j="${j}"]`);
  await expect(jour(7).locator('.vu-bas')).toHaveCount(1);
  await expect(jour(7).locator('.cadre-a-verifier')).toHaveCount(0);
  await expect(jour(9).locator('.cadre-a-verifier')).toHaveCount(1);
  await expect(jour(10).locator('.vu-bas-manque')).toHaveCount(1);
  // Couleurs : prévu à Gland = couleur du 1er chantier ; vu le 9 à Nyon = couleur du 2e.
  const fond7 = await jour(7).locator('.vu-bas').evaluate((e) => getComputedStyle(e).backgroundColor);
  const fond9 = await jour(9).locator('.vu-bas').evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(fond7).toBe('rgb(47, 111, 214)');
  expect(fond9).toBe('rgb(138, 79, 208)');
  await expect(materiel.locator('.legende-recap')).toContainText('en haut : prévu');
  // 0.525.0 (n° 195) : le mois entier tient dans la page (le style du Planning chantier le réduisait à 4 jours).
  const place = await grille.evaluate((g) => ({ fin: g.querySelector('.ligne-pl[data-article="a1"] .jour-pl[data-j="31"]').getBoundingClientRect().right, page: g.closest('dialog').getBoundingClientRect().right, affichage: getComputedStyle(g).display }));
  expect(place.affichage).not.toBe('grid');
  expect(place.fin).toBeLessThanOrEqual(place.page);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/materiel-prevu-vu.png' });
  expect(erreurs).toEqual([]);
});
