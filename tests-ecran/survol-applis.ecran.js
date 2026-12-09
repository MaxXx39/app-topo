// 0.479.0 (n° 149, essai 0.478.0 pas OK) : survol à la souris aussi dans Plans de chantier, Plateformes et Métré :
// la bulle n'apparaît qu'après un court arrêt sur le trait ; clic = « Calque touché » ; bouton « Survol » pour l'éteindre.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
const DXF = ['0', 'SECTION', '2', 'ENTITIES',
  '0', 'LINE', '8', 'BORDURE', '10', String(E0), '20', String(N0), '11', String(E0 + 40), '21', String(N0),
  '0', 'LINE', '8', 'ROUTE', '10', String(E0), '20', String(N0 + 30), '11', String(E0 + 40), '21', String(N0 + 30),
  '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

function fichierProjet() {
  const projet = creerProjet('Survol');
  const a = lirePlanDxf(DXF, 'Plan bordures').plan;
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-09T08:00:00Z', ...a, couleur: null, dejaCale: true }];
  return Buffer.from(ecrireFichierProjet(projet));
}

for (const appli of ['plans-chantier', 'plateformes', 'metre']) {
  test(`${appli} : survol à la souris (bulle après un arrêt), clic = Calque touché, bouton Survol`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1400, height: 900 });
    const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'expert' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'survol.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
    await page.locator(`.tuile-appli[data-appli="${appli}"]`).click();
    const vue = page.locator('dialog[open]').last();
    if (appli === 'plans-chantier') {
      await vue.locator('[data-action="nouveau"]').click();
      await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
      await page.getByRole('button', { name: 'OK', exact: true }).click();
    }
    await expect(vue.locator('[data-action="survol-souris"]')).toHaveClass(/actif/);
    const fenetre = vue.locator('[data-zone="barre-calques"]');
    const toile = await vue.locator('canvas').last().boundingBox();
    const x = toile.x + toile.width / 2;
    // Trouver un trait : un clic dessus ouvre directement « Calque touché ».
    let yTrait = null;
    for (let y = toile.y + 30; y < toile.y + toile.height - 30 && yTrait === null; y += 4) {
      await page.mouse.click(x, y);
      if (await fenetre.locator('.fiche-calque-touche').count()) yTrait = y;
    }
    expect(yTrait).not.toBeNull();
    await expect(fenetre).toContainText('Plan bordures');
    await fenetre.locator('[data-action="annuler-calques"]').click();
    await expect(fenetre).toBeHidden();
    // Survol : rien tout de suite, la bulle après un court arrêt.
    const bulle = vue.locator('.bulle-survol-fixe');
    await page.mouse.move(x, toile.y + 5);
    await page.mouse.move(x, yTrait);
    await page.waitForTimeout(80);
    await expect(bulle).toHaveCount(0);
    await expect(bulle).toContainText(/Calque (BORDURE|ROUTE) · DXF Plan bordures/);
    if (process.env.IMAGES) await page.screenshot({ path: `tests-ecran/tmp/survol-${appli}.png` });
    // La souris quitte le trait : la bulle part.
    await page.mouse.move(x, toile.y + 5);
    await expect(bulle).toHaveCount(0);
    // Bouton « Survol » éteint : plus de bulle, le clic n'ouvre plus Calque touché.
    await vue.locator('[data-action="survol-souris"]').click();
    await expect(vue.locator('[data-action="survol-souris"]')).not.toHaveClass(/actif/);
    await page.mouse.move(x, yTrait);
    await page.waitForTimeout(500);
    await expect(bulle).toHaveCount(0);
    await page.mouse.click(x, yTrait);
    await page.waitForTimeout(200);
    await expect(fenetre.locator('.fiche-calque-touche')).toHaveCount(0);
    expect(erreurs).toEqual([]);
  });
}
