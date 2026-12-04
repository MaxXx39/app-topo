// 0.424.0 (demande n° 89) : Réglages › Affichage › « Lignes des plans DXF » Fin / Moyen / Large : les traits du plan DXF
// s'épaississent à l'écran (plus de pixels colorés sur le canvas du plan).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

// Petit plan : quelques bâtiments et une route.
const E0 = 2500000, N0 = 1117000;
const L = [];
const ligne = (pts, ferme) => {
  L.push('0', 'LWPOLYLINE', '8', 'BAT', '62', '1', '90', String(pts.length), '70', ferme ? '1' : '0');
  for (const [x, y] of pts) L.push('10', (E0 + x).toFixed(3), '20', (N0 + y).toFixed(3));
};
for (let i = 0; i < 4; i++) ligne([[5 + i * 22, 30], [20 + i * 22, 30], [20 + i * 22, 45], [5 + i * 22, 45]], true);
ligne([[-10, 0], [110, 0]]); ligne([[-10, 12], [110, 12]]);
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...L, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

test('Réglages : lignes des plans DXF Fin → Large : traits plus épais', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'expert' });
  // Le réglage se choisit dans Réglages › Affichage.
  await page.locator('.bouton-pied-applis', { hasText: 'Réglages' }).click();
  await page.locator('[data-page-reglages="affichage"]').click();
  await page.locator('label.puce-mode', { has: page.locator('input[data-reglage="epaisseurDxf"][value="moyen"]') }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('topo-reglages')).epaisseurDxf)).toBe('moyen');
  await page.getByRole('button', { name: 'Retour aux applications' }).click();
  // Un projet avec un plan DXF, ouvert dans l'appli Plan (le plan est visible).
  const { plan } = lirePlanDxf(DXF, 'Plan rue');
  const projet = creerProjet('Rue');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-04T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'rue.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="plan"]').click();
  await page.waitForTimeout(800);
  // Nombre de pixels dessinés (non transparents) sur les canvas du plan, avec l'épaisseur donnée.
  const pixels = async (epaisseur) => {
    await page.evaluate((v) => localStorage.setItem('topo-reglages', JSON.stringify({ ...JSON.parse(localStorage.getItem('topo-reglages') ?? '{}'), epaisseurDxf: v })), epaisseur);
    await page.locator('#plan [data-action="tout-voir"]').first().click();
    await page.waitForTimeout(500);
    return page.evaluate(() => {
      let max = 0;
      for (const c of document.querySelectorAll('#plan canvas')) {
        if (!c.width || !c.height) continue;
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++;
        max = Math.max(max, n);
      }
      return max;
    });
  };
  const fin = await pixels('fin');
  expect(fin).toBeGreaterThan(100);
  const large = await pixels('large');
  expect(large).toBeGreaterThan(fin * 1.5);
  expect(erreurs).toEqual([]);
});
