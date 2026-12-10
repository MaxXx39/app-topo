// 0.495.0 (demande n° 152) : Planning chantier : un chapitre, deux tâches enchaînées, une durée allongée sur une tâche
// commencée dans le passé = retard : Topo demande s'il faut décaler la suivante ; ⚙ Calendrier : un jour férié.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

test('Planning chantier : tâches, retard et calendrier', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.locator('.tuile-appli[data-appli="planning"]').click();
  const appli = page.locator('dialog.page-planning[open]');
  await expect(appli.locator('.vide')).toBeVisible();
  await appli.locator('[data-action="ajouter-chapitre"]').click();
  await appli.locator('[data-tache-champ="nom"]').fill('Terrassement');
  await appli.locator('[data-tache-champ="nom"]').press('Enter');
  await appli.locator('[data-action="ajouter-tache"]').click();
  await appli.locator('[data-tache-champ="nom"]').fill('Décapage');
  await appli.locator('[data-tache-champ="nom"]').blur();
  // Début il y a 3 semaines : pas commencée, elle ne peut commencer qu'aujourd'hui.
  const passe = new Date();
  passe.setDate(passe.getDate() - 21);
  await appli.locator('[data-tache-champ="debut"]').fill(iso(passe));
  await appli.locator('[data-tache-champ="debut"]').blur();
  await appli.locator('[data-action="ajouter-tache"]').click();
  await appli.locator('[data-tache-champ="nom"]').fill('Fouille');
  await appli.locator('[data-tache-champ="nom"]').blur();
  await expect(appli.locator('.nom-planning')).toHaveCount(3);
  await expect(appli.locator('[data-tache-champ="apres"] option:checked')).toHaveText('Décapage');
  // Décapage : 4 jours au lieu de 1 → la fin recule → question « Décaler les tâches suivantes ? ».
  await appli.locator('.nom-planning', { hasText: 'Décapage' }).click();
  await appli.locator('[data-tache-champ="duree"]').fill('4');
  await appli.locator('[data-tache-champ="duree"]').blur();
  const question = page.locator('dialog.fenetre-choix[open]');
  await expect(question.locator('h2')).toHaveText('Décaler les tâches suivantes ?');
  await question.getByRole('button', { name: /Décaler/ }).click();
  await expect(appli.locator('.retard-planning').first()).toContainText('j');
  await appli.locator('[data-tache-champ="cause"]').selectOption('Météo');
  await expect(appli.locator('.retard-planning').first()).toContainText('Météo');
  await expect(appli.locator('[data-zone="resume"]')).toContainText('fin recalculée');
  await page.screenshot({ path: 'tests-ecran/tmp/planning.png' });
  // ⚙ Calendrier : un jour férié.
  await appli.locator('[data-action="reglages"]').click();
  await appli.locator('[data-ferie="du"]').fill('2027-01-01');
  await appli.locator('[data-ferie="nom"]').fill('Nouvel an');
  await appli.locator('[data-action="ajouter-ferie"]').click();
  await expect(appli.locator('[data-categorie="feries"] summary')).toContainText('(1)');
  await appli.locator('.partie-appli[data-action="retour"]').click();
  await expect(page.locator('dialog.page-planning')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

// 0.496.0 (n° 170) : ⚙ Calendrier › « ＋ Fériés Genève » / « ＋ Fériés Vaud » remplit les jours fériés du canton (2 années).
test('Planning chantier : jours fériés de Genève et de Vaud', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.locator('.tuile-appli[data-appli="planning"]').click();
  const appli = page.locator('dialog.page-planning[open]');
  await appli.locator('[data-action="feries-canton"][data-canton="ge"]').click();
  await expect(appli).toContainText('Jeûne genevois');
  await expect(appli).toContainText('Jours fériés et vacances (18)');
  await appli.locator('[data-action="feries-canton"][data-canton="vd"]').click();
  await expect(appli).toContainText('Lundi du Jeûne fédéral');
  expect(erreurs).toEqual([]);
});
