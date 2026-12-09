// 0.468.0 (demande n° 139) : le PDF d'un plan de chantier est dessiné en vrais traits (crayon PDF), plus en image.
import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
import { nouveauPlanChantier } from '../src/topo/plan-chantier.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : PDF en traits (grue, zones, clôture, cote, texte)', async ({ page }) => {
  test.setTimeout(90_000);
  const E = 2600000;
  const N = 1200000;
  const projet = creerProjet('PDF traits');
  const pc = nouveauPlanChantier('PIC traits');
  const ph = pc.phaseActive;
  pc.fond = { ...pc.fond, ortho: false };
  pc.objets = [
    { id: 'z1', type: 'zone', categorie: 'installation', points: [[E - 20, N - 10], [E + 10, N - 10], [E + 10, N + 15], [E - 20, N + 15]], phase: ph, etiquette: 'Base vie', afficherSurface: true },
    { id: 'z2', type: 'zone', categorie: 'interdite', points: [[E + 20, N - 25], [E + 45, N - 25], [E + 45, N]], phase: ph },
    { id: 'l1', type: 'ligne', style: 'cloture', points: [[E - 30, N - 30], [E + 50, N - 30], [E + 50, N + 30], [E - 30, N + 30]], phase: ph },
    { id: 'l2', type: 'ligne', style: 'eau', points: [[E - 25, N + 20], [E + 40, N + 20]], phase: ph },
    { id: 'g1', type: 'grue', modele: 'tour', fleche: 40, point: [E, N], rotation: 30, phase: ph },
    { id: 'c1', type: 'cotation', points: [[E - 30, N - 35], [E + 50, N - 35]], phase: ph },
    { id: 't1', type: 'texte', point: [E + 20, N + 10], texte: 'Accès chantier', taille: 2, phase: ph },
    // 0.471.0 : zone avec texture de matériau (« e.createPattern is not a function ») et cote verticale.
    { id: 'z3', type: 'zone', categorie: 'stockage', materiau: 'gravier', points: [[E - 28, N - 28], [E - 22, N - 28], [E - 22, N - 22], [E - 28, N - 22]], phase: ph },
    { id: 'c2', type: 'cotation', points: [[E + 55, N - 30], [E + 55, N + 30]], phase: ph },
  ];
  projet.plansChantier = [pc];
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'pdf.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const p2 = page.locator('dialog.page-chantier');
  await p2.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await p2.locator('[data-ecran="feuille"]').click();
  await page.waitForTimeout(500);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/pdf-traits-apercu.png' });
  await p2.locator('[data-action="feuille-pdf"]').click();
  const fenetre = page.locator('dialog.fenetre-exporter[open]');
  const telechargement = page.waitForEvent('download', { timeout: 60_000 });
  await fenetre.locator('[data-action="exporter"]').click();
  await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click({ timeout: 60_000 });
  const d = await telechargement;
  const morceaux = [];
  for await (const m of await d.createReadStream()) morceaux.push(m);
  const pdf = Buffer.concat(morceaux);
  if (process.env.IMAGES) {
    mkdirSync('tests-ecran/tmp', { recursive: true });
    writeFileSync('tests-ecran/tmp/pdf-traits.pdf', pdf);
  }
  const texte = pdf.toString('latin1');
  expect(texte.startsWith('%PDF-')).toBe(true);
  // Sans fond swisstopo ni plan importé : aucune image dans la page (tout est en traits), et le texte est du vrai texte.
  expect(texte).not.toMatch(/\/Subtype \/Image/);
  expect(pdf.length).toBeGreaterThan(5000);
  expect(erreurs).toEqual([]);
});

// 0.486.0 (n° 139, essai pas OK) : un plan DXF de fond sort aussi en vrais traits dans le PDF (plus en image).
test('Plans de chantier : PDF avec un plan DXF de fond, en traits', async ({ page }) => {
  test.setTimeout(90_000);
  const E = 2600000;
  const N = 1200000;
  const l = ['0', 'SECTION', '2', 'ENTITIES'];
  for (let i = 0; i < 6; i++) l.push('0', 'LINE', '8', 'MURS', '10', String(E - 30 + i * 12), '20', String(N - 20), '30', '0', '11', String(E - 30 + i * 12), '21', String(N + 20), '31', '0');
  l.push('0', 'TEXT', '8', 'TEXTES', '10', String(E - 10), '20', String(N), '30', '0', '40', '3', '1', 'MURDXF');
  l.push('0', 'ENDSEC', '0', 'EOF');
  const { lirePlanDxf } = await import('../src/topo/dxf-plan.js');
  const { plan } = lirePlanDxf(l.join('\r\n'), 'Plan archi');
  const projet = creerProjet('PDF DXF');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-09T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  const pc = nouveauPlanChantier('PIC DXF');
  pc.fond = { ...pc.fond, ortho: false };
  pc.objets = [{ id: 't1', type: 'texte', point: [E + 20, N + 10], texte: 'Accès', taille: 2, phase: pc.phaseActive }];
  projet.plansChantier = [pc];
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'pdf.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const p2 = page.locator('dialog.page-chantier');
  await p2.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await p2.locator('[data-ecran="feuille"]').click();
  await page.waitForTimeout(500);
  await p2.locator('[data-action="feuille-pdf"]').click();
  const fenetre = page.locator('dialog.fenetre-exporter[open]');
  const telechargement = page.waitForEvent('download', { timeout: 60_000 });
  await fenetre.locator('[data-action="exporter"]').click();
  await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click({ timeout: 60_000 });
  const d = await telechargement;
  const morceaux = [];
  for await (const m of await d.createReadStream()) morceaux.push(m);
  const pdf = Buffer.concat(morceaux);
  if (process.env.IMAGES) writeFileSync('tests-ecran/tmp/pdf-dxf-traits.pdf', pdf);
  const texte = pdf.toString('latin1');
  // Le plan DXF est en traits et son texte en vrai texte : aucune image dans la page.
  expect(texte.startsWith('%PDF-')).toBe(true);
  expect(texte).not.toMatch(/\/Subtype \/Image/);
  expect(erreurs).toEqual([]);
});
