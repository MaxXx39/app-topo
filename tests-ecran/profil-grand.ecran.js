// 0.527.0 (n° 193, dès Base) : Implanter › Ligne : toucher le petit profil en long l'ouvre en grand (toute la ligne) ;
// zoom, « Suivre la canne », « Hauteurs », « Tout voir », ✕.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
// Une ligne de 120 m en 3D (de 401.20 à 400.00) : le profil a ses altitudes.
const DXF = ['0', 'SECTION', '2', 'ENTITIES', '0', 'LINE', '8', 'AXE', '10', String(E0), '20', String(N0), '30', '401.2', '11', String(E0 + 120), '21', String(N0), '31', '400', '0', 'ENDSEC', '0', 'EOF'].join('\r\n');
const etat = (est, nord) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude: 400.9 } });

for (const [appli, w, h] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`Profil en long en grand (${appli} ${w}, Base)`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: w, height: h });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'base' });
    const { plan } = lirePlanDxf(DXF, 'Axe');
    const projet = creerProjet('Axe');
    projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-08T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'axe.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
    await page.locator('.tuile-appli[data-appli="implanter"]').click();
    await page.locator('.partie-sous').click();
    await page.getByRole('button', { name: 'Ligne', exact: true }).first().click();
    await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 30, N0 + 0.2));
    const cadre = await page.locator('#plan .plan-cadre').boundingBox();
    let choisie = false;
    for (let y = cadre.y + 60; y < cadre.y + cadre.height - 40 && !choisie; y += 4) {
      await page.mouse.click(cadre.x + cadre.width / 2, y);
      choisie = (await page.getByText(/Ligne DXF/).count()) > 0;
    }
    expect(choisie).toBe(true);
    await page.locator('.relais-implanter').first().click();
    await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 30, N0 + 0.2));
    const petit = page.locator('[data-vivant="profil-reseau"]');
    await expect(petit.locator('svg')).toBeVisible();
    await expect(petit).toContainText('agrandir');
    if (process.env.IMAGES) await page.screenshot({ path: `tests-ecran/tmp/profil-${appli}-1-petit.png` });
    await petit.click();
    const f = page.locator('dialog.fenetre-profil-grand[open]');
    await expect(f).toBeVisible();
    await expect(f.locator('[data-lecture]')).toContainText('Canne : 30.00 m · Z 400.900 · ligne 400.900');
    // Toute la ligne : les deux bouts (401.200 et 400.000) sont dans la vue.
    const zone = await f.locator('.zone-profil-grand').boundingBox();
    const dessin = await f.locator('.feuille-profil-grand svg').boundingBox();
    expect(dessin.x).toBeGreaterThanOrEqual(zone.x - 1);
    expect(dessin.x + dessin.width).toBeLessThanOrEqual(zone.x + zone.width + 1);
    await expect(f.locator('svg')).toContainText('401.200');
    if (process.env.IMAGES) await page.screenshot({ path: `tests-ecran/tmp/profil-${appli}-2-grand.png` });
    // Zoom : le dessin grandit ; « Suivre la canne » : la canne au milieu, même quand elle avance.
    await f.locator('[data-zoom="1.5"]').click();
    await f.locator('[data-zoom="1.5"]').click();
    expect((await f.locator('.feuille-profil-grand svg').boundingBox()).width).toBeGreaterThan(dessin.width * 2);
    await f.locator('[data-suivre]').click();
    await expect(f.locator('[data-suivre]')).toHaveAttribute('aria-pressed', 'true');
    // La canne est redessinée 2 fois par seconde : sa place est lue en une seule fois dans la page.
    const milieu = () => page.evaluate((m) => { const c = document.querySelector('dialog.fenetre-profil-grand .canne-coupe').getBoundingClientRect(); return Math.abs(c.x + c.width / 2 - m); }, zone.x + zone.width / 2);
    expect(await milieu()).toBeLessThan(3);
    await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 60, N0 + 0.2));
    await expect(f.locator('[data-lecture]')).toContainText('Canne : 60.00 m', { timeout: 4000 });
    expect(await milieu()).toBeLessThan(3);
    if (process.env.IMAGES) await page.screenshot({ path: `tests-ecran/tmp/profil-${appli}-3-suivre.png` });
    // Glisser à la main coupe « Suivre la canne ».
    await page.mouse.move(zone.x + zone.width / 2, zone.y + zone.height - 40);
    await page.mouse.down();
    await page.mouse.move(zone.x + zone.width / 2 + 80, zone.y + zone.height - 60, { steps: 4 });
    await page.mouse.up();
    await expect(f.locator('[data-suivre]')).toHaveAttribute('aria-pressed', 'false');
    // Hauteurs : auto → × 1 → × 2… ; « Tout voir » ; ✕.
    await expect(f.locator('[data-hauteurs]')).toContainText('auto');
    await f.locator('[data-hauteurs]').click();
    await expect(f.locator('[data-hauteurs]')).toHaveText('Hauteurs × 1');
    await f.locator('[data-tout]').click();
    const apres = await f.locator('.feuille-profil-grand svg').boundingBox();
    expect(apres.x + apres.width).toBeLessThanOrEqual(zone.x + zone.width + 1);
    await f.locator('[data-fermer]').click();
    await expect(page.locator('dialog.fenetre-profil-grand')).toHaveCount(0);
    await expect(petit.locator('svg')).toBeVisible();
    expect(erreurs).toEqual([]);
  });
}
