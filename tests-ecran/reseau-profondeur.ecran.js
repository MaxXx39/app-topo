// 0.428.0 (demande n° 102) : Réseaux › Créer : avec une surface de référence, colonne « Prof. » : la profondeur tapée donne
// FE = Z du terrain − profondeur (gris, « profondeur ») ; le réseau enregistré a ce FE. Téléphone : rien ne dépasse.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;

function fichierProjet() {
  const projet = creerProjet('Profondeur');
  // Terrain plat à 402.000.
  const points = [[-20, -15], [60, -15], [60, 15], [-20, 15]].map(([e, n], i) => ({ nom: `t${i}`, est: E0 + e, nord: N0 + n, altitude: 402 }));
  projet.surfaces = [{ id: 'plat', nom: 'Terrain', type: 'landxml', nomFichier: '', points, faces: [[0, 1, 2], [0, 2, 3]] }];
  projet.leves = [{ id: 'l1', nom: 'Imp-cana', importeLe: '2026-12-05T08:00:00Z', points: [0, 20, 40].map((e, i) => ({ nom: String(i + 1), est: E0 + e, nord: N0, altitude: 400 })) }];
  return Buffer.from(ecrireFichierProjet(projet));
}

async function preparer(page) {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'prof.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="reseaux"]').click();
  const ecran = page.locator('#reseaux-ecran');
  await ecran.locator('[data-action="mode-reseau"][data-valeur="points"]').click();
  { const bp = ecran.locator('[data-action="accroche-reseau"][data-valeur="point"]'); if (await bp.count()) await bp.click(); else await expect(ecran.locator('.barre-dessin-mesure button[data-accroche="point"]')).toHaveClass(/actif/); } // 0.484.0 : à la souris, Point est allumé au départ
  // Les points 1, 2, 3 : on touche juste sous leur numéro sur le plan.
  const pts = await page.evaluate(() => [...document.querySelectorAll('#plan svg text')].filter((t) => ['1', '2', '3'].includes(t.textContent.trim())).map((t) => { const r = t.getBoundingClientRect(); return [t.textContent.trim(), r.x, r.bottom]; }));
  for (const n of ['1', '2', '3']) { const [, x, y] = pts.find((q) => q[0] === n); await cliquer(page, x + 4, y + 10); }
  await expect(ecran.locator('[data-champ="fe-point-reseau"]')).toHaveCount(3);
  return { erreurs, ecran };
}

test.describe('PC', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test('Réseaux : profondeur seule → FE = terrain − profondeur', async ({ page }) => {
    const { erreurs, ecran } = await preparer(page);
    // Sans surface de référence : pas de colonne « Prof. ».
    await expect(ecran.locator('[data-champ="prof-point-reseau"]')).toHaveCount(0);
    await ecran.locator('[data-champ="surface-reseau"]').selectOption('plat');
    await expect(ecran.locator('[data-champ="prof-point-reseau"]')).toHaveCount(3);
    // Point 1 : FE tapé 400 ; point 2 : profondeur 1.8 → 400.200 ; point 3 : pente −1 % (20 m) → 400.000.
    await ecran.locator('[data-champ="fe-point-reseau"][data-index="0"]').fill('400');
    await ecran.locator('[data-champ="prof-point-reseau"][data-index="1"]').fill('1.8');
    const fe2 = ecran.locator('[data-champ="fe-point-reseau"][data-index="1"]');
    await expect(fe2).toHaveAttribute('placeholder', '400.200');
    await expect(fe2.locator('xpath=..').locator('.note-interpole')).toHaveText('profondeur');
    await ecran.locator('[data-champ="pente-point-reseau"][data-index="2"]').fill('-1');
    // Taper le FE vide la profondeur (un seul des trois par point).
    await ecran.locator('[data-champ="diametre-reseau"]').fill('200');
    await page.locator('button:visible', { hasText: 'Enregistrer le réseau' }).first().click();
    await expect(ecran.locator('.ligne-reseau')).toHaveCount(1);
    await expect(ecran.locator('.note-reseau').first()).toContainText('FE 400.000 → 400.000');
    expect(erreurs).toEqual([]);
  });
});

test.describe('téléphone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test('Réseaux : colonne « Prof. » sur un téléphone, rien ne dépasse', async ({ page }) => {
    const { erreurs, ecran } = await preparer(page);
    await ecran.locator('[data-champ="surface-reseau"]').selectOption('plat');
    await ecran.locator('[data-champ="prof-point-reseau"][data-index="1"]').fill('1.8');
    const largeur = await page.evaluate(() => Math.max(...[...document.querySelectorAll('#reseaux-ecran *')].filter((el) => el.offsetParent).map((el) => el.getBoundingClientRect().right)));
    expect(largeur).toBeLessThanOrEqual(390);
    if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/reseau-profondeur-telephone.png', fullPage: true });
    expect(erreurs).toEqual([]);
  });
});
