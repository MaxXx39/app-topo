// 0.430.0 (demande n° 98) : Exporter › Transférer (Expert) : les éléments cochés sont copiés dans un autre projet de
// l'appareil (existant ou nouveau) ; une surface de points emmène son levé ; le projet ouvert ne change pas.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;

function fichier(nom, remplir) {
  const projet = creerProjet(nom);
  remplir?.(projet);
  return { name: `${nom}.topo.json`, mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) };
}

/** Projets de l'appareil (IndexedDB « topo ») : { titre: projet }. */
const projetsDeLAppareil = (page) => page.evaluate(() => new Promise((ok) => {
  const d = indexedDB.open('topo');
  d.onsuccess = () => {
    const r = d.result.transaction('projets').objectStore('projets').getAll();
    r.onsuccess = () => ok(Object.fromEntries(r.result.map((p) => [p.nom || p.nomAuto, p])));
  };
}));

test.use({ viewport: { width: 1280, height: 900 } });

test('Exporter › Transférer : vers un projet existant, puis vers un nouveau', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  const ouvrirFichier = async (f) => {
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles(f);
  };
  await ouvrirFichier(fichier('Chantier A', (p) => {
    p.leves = [{ id: 'l1', nom: 'LV-stock', importeLe: '2026-12-05T08:00:00Z', points: [[0, 0], [10, 0], [10, 10]].map(([e, n], i) => ({ nom: String(i + 1), est: E0 + e, nord: N0 + n, altitude: 400 })) },
      { id: 'l2', nom: 'Imp-bornes', importeLe: '2026-12-05T08:00:00Z', points: [{ nom: 'B1', est: E0, nord: N0 + 20, altitude: 401 }] }];
    p.surfaces = [{ id: 's1', nom: 'Stock 1', type: 'points', nature: 'stock', leveId: 'l1', tousLesPoints: true, points: [], contour: [], lignesRupture: [], trianglesSupprimes: [] }];
  }));
  // Le projet B, aussi sur l'appareil.
  const b = JSON.parse(fichier('Chantier B').buffer.toString());
  await page.evaluate((projet) => new Promise((ok) => {
    const d = indexedDB.open('topo');
    d.onsuccess = () => {
      const t = d.result.transaction('projets', 'readwrite');
      t.objectStore('projets').put(projet);
      t.oncomplete = ok;
    };
  }), b);
  await page.getByRole('button', { name: 'Exporter', exact: true }).first().click();
  const ex = page.locator('#exporter-projet');
  await ex.locator('[data-format-export="transfert"]').click();
  await expect(ex.locator('[data-action="exporter"]')).toHaveText('Transférer');
  const liste = ex.locator('[data-champ="projet-transfert"]');
  await expect(liste.locator('option')).toContainText(['＋ Nouveau projet', 'Chantier B']);
  // Seulement la surface « Stock 1 » : son levé vient avec.
  await ex.locator('[data-rapide="rien"]').click();
  await ex.locator('[data-element-export="s1"]').check();
  await liste.selectOption({ label: 'Chantier B' });
  await ex.locator('[data-action="exporter"]').click();
  await expect(ex.locator('[data-zone="message"]')).toHaveText('2 éléments copiés dans « Chantier B » (dont 1 nécessaire : levé ou surface utilisés).');
  let projets = await projetsDeLAppareil(page);
  expect(projets['Chantier B'].surfaces.map((s) => s.id)).toEqual(['s1']);
  expect(projets['Chantier B'].leves.map((l) => l.id)).toEqual(['l1']);
  expect(projets['Chantier A'].leves).toHaveLength(2);
  // Une 2e fois : rien de copié deux fois.
  await ex.locator('[data-action="exporter"]').click();
  await expect(ex.locator('[data-zone="message"]')).toHaveText('Rien de nouveau : tout est déjà dans « Chantier B ».');
  // Vers un nouveau projet : son nom est demandé.
  await ex.locator('[data-element-export="l2"]').check();
  await liste.selectOption('nouveau');
  await ex.locator('[data-action="exporter"]').click();
  await page.locator('dialog[open] input[data-champ="texte"]').fill('Bornes');
  await page.locator('dialog[open] button[data-cle="ok"]').click();
  await expect(ex.locator('[data-zone="message"]')).toContainText('dans « Bornes »');
  projets = await projetsDeLAppareil(page);
  expect(projets.Bornes.leves.map((l) => l.id).sort()).toEqual(['l1', 'l2']);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/transfert.png', fullPage: true });
  expect(erreurs).toEqual([]);
});
