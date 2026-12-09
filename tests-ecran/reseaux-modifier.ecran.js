// 0.423.0 (demande n° 13) : Réseaux : modifier un réseau après coup, type pour tous les projets (listes partagées Drive),
// écran utilisable sur un téléphone.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

// même cadrage que reseaux-troncons.ecran.js (20 m = 330 px)
const TXT = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500020.000\t1117000.000\t399.800', '3\t2500040.000\t1117000.000\t399.600', '4\t2500020.000\t1117010.000\t401.000'].join('\r\n');

async function preparer(page) {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(TXT) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
  await page.locator('.tuile-appli[data-appli="reseaux"]').click();
  return erreurs;
}

test.describe('PC', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test('Réseaux : ✎ Modifier (FE, Ø, point en plus) et type pour tous les projets', async ({ page }) => {
    const erreurs = await preparer(page);
    const ecran = page.locator('#reseaux-ecran');
    await ecran.locator('[data-action="mode-reseau"][data-valeur="points"]').click();
    { const bp = ecran.locator('[data-action="accroche-reseau"][data-valeur="point"]'); if (await bp.count()) await bp.click(); else await expect(ecran.locator('.barre-dessin-mesure button[data-accroche="point"]')).toHaveClass(/actif/); } // 0.484.0 : à la souris, Point est allumé au départ
    for (const x of [574, 904]) await cliquer(page, x, 560);
    await ecran.locator('[data-champ="diametre-reseau"]').fill('200');
    await page.locator('button:visible', { hasText: 'Enregistrer le réseau' }).first().click();
    await expect(ecran.locator('.note-reseau').first()).toContainText('Longueur 20.000 m');

    // Modifier : le réseau revient dans « Créer », on change le Ø, on ajoute le 3e point au bout, on enregistre.
    await ecran.locator('[data-action="modifier-reseau"]').click();
    await expect(ecran.locator('.bandeau-modif-reseau')).toContainText('Modifier « EU-1 »');
    await expect(ecran.locator('[data-champ="fe-point-reseau"]')).toHaveCount(2);
    await expect(ecran.locator('[data-champ="fe-point-reseau"]').first()).toHaveValue('400.000');
    await ecran.locator('[data-champ="diametre-reseau"]').fill('250');
    await cliquer(page, 1234, 560);
    await expect(ecran.locator('[data-champ="fe-point-reseau"]')).toHaveCount(3);
    await page.locator('button:visible', { hasText: /Enregistrer les changements|Enreg\./ }).first().click();
    await expect(ecran.locator('.ligne-reseau')).toHaveCount(1);
    await expect(ecran.locator('h3', { hasText: 'EU-1' })).toContainText('Ø250');
    await expect(ecran.locator('.note-reseau').first()).toContainText('Longueur 40.000 m');

    // « Abandonner » : rien ne change.
    await ecran.locator('[data-action="modifier-reseau"]').click();
    await ecran.locator('[data-champ="nom-reseau"]').fill('XX');
    await ecran.locator('[data-action="abandonner-modif-reseau"]').click();
    await expect(ecran.locator('h3', { hasText: 'EU-1' })).toBeVisible();

    // Type « Fibre » pour tous les projets : code de sécurité, puis il est dans les listes partagées.
    await ecran.locator('[data-action="vue-reseaux"][data-valeur="creer"]').click();
    await ecran.locator('[data-action="nouveau-type-reseau"]').click();
    await ecran.locator('[data-champ="nom-type-reseau"]').fill('Fibre');
    await ecran.locator('[data-action="type-partage-reseau"]').click();
    await ecran.locator('[data-action="ajouter-type-reseau"]').click();
    await page.locator('dialog.fenetre-code [data-champ="code"]').fill('1196');
    await page.locator('dialog.fenetre-code [data-cle="valider"]').click();
    await expect(ecran.locator('.puce-type.actif')).toHaveText('Fibre');
    const partages = await page.evaluate(() => JSON.parse(localStorage.getItem('topo-listes-partagees')).typesReseau);
    expect(partages).toEqual([{ cle: 'Fibre', couleur: '#9333ea' }]);
    expect(erreurs).toEqual([]);
  });
});

test.describe('téléphone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test('Réseaux sur un téléphone : rien ne dépasse en largeur', async ({ page }) => {
    const erreurs = await preparer(page);
    const ecran = page.locator('#reseaux-ecran');
    await expect(ecran.locator('[data-action="vue-reseaux"][data-valeur="creer"]')).toBeVisible();
    await ecran.locator('[data-action="mode-reseau"][data-valeur="points"]').click();
    await ecran.locator('[data-action="nouveau-type-reseau"]').click();
    // Le plus large des éléments de l'écran ne dépasse pas l'écran du téléphone.
    const largeur = () => page.evaluate(() => Math.max(...[...document.querySelectorAll('#reseaux-ecran *')].filter((el) => el.offsetParent).map((el) => el.getBoundingClientRect().right)));
    expect(await largeur()).toBeLessThanOrEqual(390);
    if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/reseaux-telephone.png', fullPage: true });
    // Un réseau de 3 points (accroche Point), puis « Voir » : coupe et tableau des tronçons à la largeur du téléphone.
    await ecran.locator('[data-action="annuler-type-reseau"]').click();
    { const bp = ecran.locator('[data-action="accroche-reseau"][data-valeur="point"]'); if (await bp.count()) await bp.click(); else await expect(ecran.locator('.barre-dessin-mesure button[data-accroche="point"]')).toHaveClass(/actif/); } // 0.484.0 : à la souris, Point est allumé au départ
    const pts = await page.evaluate(() => [...document.querySelectorAll('#plan svg text')].filter((t) => ['1', '2', '3'].includes(t.textContent.trim())).map((t) => { const r = t.getBoundingClientRect(); return [t.textContent.trim(), r.x, r.bottom]; }));
    for (const n of ['1', '2', '3']) { const [, x, y] = pts.find((q) => q[0] === n); await cliquer(page, x + 4, y + 10); }
    await expect(ecran.locator('[data-champ="fe-point-reseau"]')).toHaveCount(3);
    expect(await largeur()).toBeLessThanOrEqual(390);
    if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/reseaux-telephone-points.png', fullPage: true });
    await ecran.locator('[data-champ="diametre-reseau"]').fill('200');
    await page.locator('button:visible', { hasText: 'Enreg.' }).first().click();
    await expect(ecran.locator('.ligne-reseau')).toHaveCount(1);
    expect(await largeur()).toBeLessThanOrEqual(390);
    if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/reseaux-telephone-voir.png', fullPage: true });
    expect(erreurs).toEqual([]);
  });
});
