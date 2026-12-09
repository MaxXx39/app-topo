// 0.482.0 (n° 153) : Métré a les mêmes accroches et le même Ortho que Plans de chantier (groupes de la bande du bas).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
const DXF = ['0', 'SECTION', '2', 'ENTITIES',
  '0', 'LINE', '8', 'BORDURE', '10', String(E0), '20', String(N0), '11', String(E0 + 40), '21', String(N0 + 30),
  '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

function fichierProjet() {
  const projet = creerProjet('Accroches');
  const a = lirePlanDxf(DXF, 'Plan bordures').plan;
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-09T08:00:00Z', ...a, couleur: null, dejaCale: true }];
  return Buffer.from(ecrireFichierProjet(projet));
}

test('Métré : accroches et Ortho comme Plans de chantier', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1400, height: 900 });
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'a.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="metre"]').click();
  const vue = page.locator('dialog[open]').last();
  // Les 6 accroches (Point et Sommet allumés), Ortho, N S E O, Repère, angle, Survol
  await expect(vue.locator('button[data-accroche]')).toHaveCount(6);
  await expect(vue.locator('button[data-accroche="sommet"]')).toHaveClass(/actif/);
  await expect(vue.locator('button[data-accroche="milieu"]')).not.toHaveClass(/actif/);
  for (const a of ['ortho', 'ortho-zero', 'ortho-repere', 'survol-souris']) await expect(vue.locator(`[data-action="${a}"]`)).toHaveCount(1);
  await expect(vue.locator('[data-construction="ortho"]')).toHaveCount(0); // un seul bouton Ortho
  await vue.locator('button[data-accroche="milieu"]').click();
  await expect(vue.locator('button[data-accroche="milieu"]')).toHaveClass(/actif/);
  // Ortho N S E O puis une longueur en biais : le 2e point est mis à l'horizontale ou la verticale
  await vue.locator('[data-action="ajouter"]').click();
  await vue.locator('[data-action="dessiner"]').click();
  await vue.locator('[data-action="ortho-zero"]').click();
  await expect(vue.locator('[data-action="ortho-zero"]')).toHaveClass(/actif/);
  const toile = await vue.locator('canvas').last().boundingBox();
  const [x, y] = [toile.x + 150, toile.y + 150];
  const quantite = async () => (await vue.locator('[data-zone] .chiffre').first().textContent()).trim();
  await page.mouse.click(x, y);
  await page.mouse.click(x + 200, y + 30);
  const enBiais = await quantite();
  await vue.locator('[data-action="abandonner-dessin"]').click();
  // Ortho coupé : la même longueur tracée bien à l'horizontale donne le même chiffre
  await vue.locator('[data-action="ortho-zero"]').click();
  await expect(vue.locator('[data-action="ortho-zero"]')).not.toHaveClass(/actif/);
  await vue.locator('[data-action="dessiner"]').click();
  await page.mouse.click(x, y);
  await page.mouse.click(x + 200, y);
  expect(await quantite()).toBe(enBiais);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/metre-accroches.png' });
  expect(erreurs).toEqual([]);
});

test('Métré : une Mesure rapide enregistrée devient une mesure du poste', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1400, height: 900 });
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'expert' });
  const projet = creerProjet('Rapide');
  projet.mesuresRapides = [{ id: 'mr1', nom: 'Mesure 1', couleur: '#2563eb', fermee: true,
    points: [{ nom: '1', est: E0, nord: N0, altitude: 400 }, { nom: '2', est: E0 + 10, nord: N0, altitude: 400 }, { nom: '3', est: E0 + 10, nord: N0 + 10, altitude: 400 }, { nom: '4', est: E0, nord: N0 + 10, altitude: 400 }] }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'r.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="metre"]').click();
  const vue = page.locator('dialog[open]').last();
  await vue.locator('[data-action="ajouter"]').click();
  await vue.locator('[data-action="depuis-mesure-rapide"]').click();
  const choix = page.locator('.fenetre-choix');
  await expect(choix).toContainText('40.000 m');
  await choix.locator('button[data-cle="mr1"]').click();
  await expect(vue.locator('.mesures-metre')).toContainText('longueur dessinée');
  await expect(vue).toContainText('Métré 40.000 m');
  // En m² : la surface de la même mesure
  await vue.locator('[data-poste-champ="unite"]').selectOption('m2');
  await vue.locator('[data-action="depuis-mesure-rapide"]').click();
  await expect(choix).toContainText('100.000 m²');
  await choix.locator('button[data-cle="mr1"]').click();
  await expect(vue.locator('.mesures-metre')).toContainText('surface dessinée');
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/metre-mesure-rapide.png' });
  expect(erreurs).toEqual([]);
});
