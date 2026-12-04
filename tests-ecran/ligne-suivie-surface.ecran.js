// 0.426.0 (demande n° 88) : Implanter › Surface : « Suivre une ligne » (toucher une bordure du DXF), la ligne passe en
// orange et sa distance s'affiche sous Monter / Descendre, avec la flèche du côté où elle est ; « ✕ Retirer ».
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
// Une seule ligne : la bordure, d'ouest en est (N = N0 + 10).
const DXF = ['0', 'SECTION', '2', 'ENTITIES', '0', 'LWPOLYLINE', '8', 'BORDURE', '62', '1', '90', '2', '70', '0',
  '10', String(E0), '20', String(N0 + 10), '10', String(E0 + 40), '20', String(N0 + 10), '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

function fichierProjet() {
  const projet = creerProjet('Bordure');
  const { plan } = lirePlanDxf(DXF, 'Plan bordure');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-04T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  // Surface plate à 400.000, 40 m × 20 m.
  const points = [[0, 0], [40, 0], [40, 20], [0, 20]].map(([e, n], i) => ({ nom: `s${i}`, est: E0 + e, nord: N0 + n, altitude: 400 }));
  projet.surfaces = [{ id: 'plate', nom: 'Fond', type: 'landxml', nomFichier: '', points, faces: [[0, 1, 2], [0, 2, 3]] }];
  return Buffer.from(ecrireFichierProjet(projet));
}

const etat = (est, nord) => ({
  connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 25, ageCorrections: 0,
  inclinaisonPrete: false, autorise: true, precisionH: 0.01, precisionV: 0.02, position: { est, nord, altitude: 400.1 },
});

test.use({ viewport: { width: 800, height: 1280 }, hasTouch: true });

test('Implanter › Surface : suivre une bordure, distance et côté', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'bordure.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.locator('.partie-sous').click();
  await page.locator('[data-nav="choix-sous"][data-cle="surface"]').click();
  await page.evaluate(() => {
    const liste = document.querySelector('#leve-direct select[data-champ="surface-controle"]');
    liste.value = 'plate';
    liste.dispatchEvent(new Event('change', { bubbles: true }));
  });
  const ecran = page.locator('#leve-direct');
  await ecran.locator('[data-action="suivreLigne"]').click();
  await expect(ecran.locator('.invite-choix', { hasText: 'Touche la ligne à suivre' })).toBeVisible();
  // Le plan montre tout ; on cherche le trait rouge de la bordure sur une colonne du canvas, puis on le touche.
  await page.locator('#plan [data-action="tout-voir"]').first().click();
  await page.waitForTimeout(500);
  const point = await page.evaluate(() => {
    for (const c of document.querySelectorAll('#plan canvas')) {
      if (!c.width || !c.height) continue;
      const r = c.getBoundingClientRect();
      const x = Math.round(c.width / 2);
      const d = c.getContext('2d').getImageData(x, 0, 1, c.height).data;
      for (let y = 0; y < c.height; y++) {
        const [rr, g, b, a] = d.slice(y * 4, y * 4 + 4);
        if (a > 100 && rr > 150 && g < 100 && b < 100) return { x: r.left + (x * r.width) / c.width, y: r.top + (y * r.height) / c.height };
      }
    }
    return null;
  });
  expect(point).not.toBeNull();
  await cliquer(page, point.x, point.y);
  await expect(ecran.locator('.ligne-suivie-surface.choisie')).toContainText('BORDURE (DXF)');
  // Canne 2 m au sud de la bordure, en marchant vers l'est : la bordure est à gauche.
  for (let i = 0; i <= 8; i++) {
    await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 10 + i * 0.5, N0 + 8));
    await page.waitForTimeout(120);
  }
  const distance = ecran.locator('[data-vivant="distance-ligne"]');
  await expect(distance).toContainText('2.000 m');
  await expect(ecran.locator('[data-vivant="ecart"]')).toContainText('Descendre 0.100 m');
  await expect(distance.locator('.valeur-distance-ligne')).toHaveText('← 2.000 m');
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/ligne-suivie-surface.png' });
  // « ✕ Retirer » : plus de ligne suivie.
  await ecran.locator('[data-action="retirerLigneSuivie"]').click();
  await expect(distance).toHaveCount(0);
  await expect(ecran.locator('[data-action="suivreLigne"]')).toBeVisible();
  expect(erreurs).toEqual([]);
});
