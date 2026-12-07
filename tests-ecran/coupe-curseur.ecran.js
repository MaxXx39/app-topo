// 0.438.0 (demande n° 112, Intermédiaire) : fenêtre Coupe : curseur (distance, altitudes, écart) et même endroit sur le plan ;
// souris sur le trait de coupe du plan → endroit montré sur la coupe ; Mesurer accroché aux sommets ; « En bas ».
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test.use({ viewport: { width: 800, height: 1280 } });

/** Un tas (pyramide de 4 m, sommet en (10, 10)) sur un terrain plat à 400 m ; coupe A de (-5, 10) à (25, 10), 30 m. */
function fichierProjet() {
  const E = 2600000, N = 1200000;
  const p = (nom, e, n, z) => ({ nom, est: E + e, nord: N + n, altitude: 400 + z });
  const projet = creerProjet('Coupe curseur');
  projet.surfaces = [
    { id: 'tas', nom: 'Tas', type: 'landxml', nature: 'stock', nomFichier: 'tas.xml', points: [p('a', 0, 0, 0), p('b', 20, 0, 0), p('c', 20, 20, 0), p('d', 0, 20, 0), p('s', 10, 10, 4)], faces: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] },
    { id: 'sol', nom: 'Terrain', type: 'landxml', nature: 'terrain', nomFichier: 'sol.xml', points: [p('1', -10, -10, 0), p('2', 30, -10, 0), p('3', 30, 30, 0), p('4', -10, 30, 0)], faces: [[0, 1, 2], [0, 2, 3]] },
  ];
  projet.leves = [{ id: 'l1', nom: 'LV-Points', points: [p('P1', -5, 10, 0), p('P2', 25, 10, 0)] }];
  projet.coupes = [{ id: 'cA', nom: 'A', couleur: '#f97316', debut: { est: E - 5, nord: N + 10 }, fin: { est: E + 25, nord: N + 10 }, exageration: 1, dansPdf: false, masques: [], points: true, distancePoints: 1, profondeur: 0, mesures: [] }];
  return Buffer.from(ecrireFichierProjet(projet));
}

/** Position à l'écran d'un point du dessin de la coupe (mm de la viewBox). */
const versEcranCoupe = (page, x, y) => page.evaluate(([x, y]) => {
  const svg = document.querySelector('.fenetre-coupe .bloc-coupe svg.dessin-coupe');
  const pt = svg.createSVGPoint();
  [pt.x, pt.y] = [x, y];
  const r = pt.matrixTransform(svg.getScreenCTM());
  return { x: r.x, y: r.y };
}, [x, y]);

test('Coupe : curseur, plan ↔ coupe, Mesurer accroché, fenêtre en bas (Topo Android, portrait)', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.evaluate(() => localStorage.removeItem('topo-coupe-en-bas'));
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'coupe.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="plan"]').click();
  await page.locator('#plan [data-action="coupes"]').first().click();
  const fenetre = page.locator('dialog.fenetre-coupe[open]');
  const svg = fenetre.locator('.bloc-coupe svg.dessin-coupe');
  await expect(svg).toBeVisible();

  // 1) Curseur au sommet du tas (15 m depuis A) : altitudes du tas et du terrain, écart, rond sur le plan.
  const sommet = await page.evaluate(() => {
    const lignes = [...document.querySelectorAll('.fenetre-coupe svg.dessin-coupe polyline.profil')];
    const pts = lignes.flatMap((l) => l.getAttribute('points').trim().split(/\s+/).map((c) => c.split(',').map(Number)));
    return pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  });
  const ecranSommet = await versEcranCoupe(page, sommet[0], sommet[1]);
  await page.mouse.move(ecranSommet.x + 1, ecranSommet.y + 1); // à 1 px : accroché au sommet
  const info = fenetre.locator('.info-curseur');
  await expect(info).toContainText('15.000 m');
  await expect(info).toContainText('Tas 404.000');
  await expect(info).toContainText('Terrain 400.000');
  await expect(info).toContainText('écart');
  // 0.439.0 : croix (trait horizontal) et repère d'accroche « sommet » = carré ; pointeur en croix, pas la main.
  await expect(fenetre.locator('.curseur-coupe .trait-curseur.horizontal')).toHaveCount(1);
  await expect(fenetre.locator('.curseur-coupe rect.accroche-curseur.sommet')).toHaveCount(1);
  expect(await svg.evaluate((e) => getComputedStyle(e).cursor)).toBe('crosshair');
  await expect(page.locator('#plan .curseur-coupe-plan')).toHaveCount(1);
  await page.screenshot({ path: 'tests-ecran/tmp/coupe-curseur-1.png' });

  // 2) « En bas » : la fenêtre se range en bas, le plan se voit au-dessus.
  await fenetre.locator('[data-action="en-bas"]').click();
  await expect(fenetre).toHaveClass(/en-bas/);
  // 0.439.0 : posée sur le bas du plan seulement (pas sur la bande du bas de l'appli).
  const boite = await fenetre.boundingBox();
  const zone = await page.locator('#plan .plan-cadre').boundingBox();
  expect(boite.y).toBeGreaterThan(500);
  expect(Math.abs(boite.y + boite.height - (zone.y + zone.height))).toBeLessThan(2);
  expect(Math.abs(boite.x - zone.x)).toBeLessThan(2);
  expect(Math.abs(boite.width - zone.width)).toBeLessThan(2);
  console.log('zone du plan', zone, 'fenêtre', boite);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('topo-coupe-en-bas')).actif)).toBe(true);
  // La poignée change la hauteur.
  const poignee = fenetre.locator('.poignee-hauteur-coupe');
  const p = await poignee.boundingBox();
  await page.mouse.move(p.x + p.width / 2, p.y + 5);
  await page.mouse.down();
  await page.mouse.move(p.x + p.width / 2, 600, { steps: 4 });
  await page.mouse.up();
  expect((await fenetre.boundingBox()).y).toBeLessThan(640);
  await page.screenshot({ path: 'tests-ecran/tmp/coupe-curseur-2.png' });

  // 3) Plan → coupe : la souris sur le milieu du trait de coupe du plan montre 15 m sur la coupe.
  const milieu = await page.evaluate(() => {
    const l = document.querySelector('#plan g.coupes line');
    const pt = l.ownerSVGElement.createSVGPoint();
    pt.x = (Number(l.getAttribute('x1')) + Number(l.getAttribute('x2'))) / 2;
    pt.y = (Number(l.getAttribute('y1')) + Number(l.getAttribute('y2'))) / 2;
    const r = pt.matrixTransform(l.getScreenCTM());
    return { x: r.x, y: r.y };
  });
  expect(milieu.y).toBeLessThan((await fenetre.boundingBox()).y); // le trait se voit au-dessus de la fenêtre
  await page.mouse.move(milieu.x, milieu.y + 2);
  await expect(info).toContainText(/^1[45]\.\d{3} m/);
  await expect(fenetre.locator('.curseur-coupe')).toHaveCount(1);

  // 3b) 0.439.0 : molette sur la coupe : zoom autour de la souris, « Tout voir » revient.
  const avant = await svg.getAttribute('viewBox');
  const centre = await svg.boundingBox();
  await page.mouse.move(centre.x + centre.width / 2, centre.y + centre.height / 2);
  await page.mouse.wheel(0, -300);
  await expect.poll(() => svg.getAttribute('viewBox')).not.toBe(avant);
  const toutVoir = fenetre.locator('.tout-voir-coupe');
  await expect(toutVoir).toBeVisible();
  await toutVoir.click();
  await expect(svg).toHaveAttribute('viewBox', avant);
  await expect(toutVoir).toBeHidden();

  // 4) Mesurer : 2 touchers près du sommet et du pied du tas (à 1 px) : accrochés, Δh de 4 m sur 10 m.
  await fenetre.locator('[data-action="tiroir"]').click();
  await fenetre.locator('[data-action="mesurer"]').first().click();
  await fenetre.locator('[data-action="tiroir"]').click();
  const pied = await page.evaluate(() => {
    const l = [...document.querySelectorAll('.fenetre-coupe svg.dessin-coupe polyline.profil')].find((x) => x.getAttribute('points').split(' ').length >= 3);
    return l.getAttribute('points').trim().split(/\s+/)[0].split(',').map(Number);
  });
  const s2 = await versEcranCoupe(page, sommet[0], sommet[1]);
  await page.mouse.click(s2.x + 1, s2.y + 1);
  const p2 = await versEcranCoupe(page, pied[0], pied[1]);
  await page.mouse.click(p2.x - 1, p2.y + 1);
  await fenetre.locator('[data-action="tiroir"]').click();
  await expect(fenetre.locator('.mesure-liste').first()).toContainText('10.000 m · Δh -4.000');
  await page.screenshot({ path: 'tests-ecran/tmp/coupe-curseur-3.png' });
  expect(erreurs).toEqual([]);
});

// 0.439.0 : sur PC (Topo Bureau), « En bas » se pose sous le plan seulement, pas sous toute l'appli.
test.describe('PC', () => {
  test.use({ viewport: { width: 1400, height: 900 } });
  test('Coupe « En bas » sur PC : posée sur le bas du plan seulement (Topo Bureau)', async ({ page }) => {
    const erreurs = await ouvrirTopo(page, { appli: 'bureau', mode: 'intermediaire' });
    await page.evaluate(() => localStorage.removeItem('topo-coupe-en-bas'));
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'coupe.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
    // Sur PC, le plan est à droite de la page Projet (pas de tuile Plan).
    await page.locator('#plan [data-action="coupes"]').first().click();
    const fenetre = page.locator('dialog.fenetre-coupe[open]');
    await fenetre.locator('[data-action="en-bas"]').click();
    await expect(fenetre).toHaveClass(/en-bas/);
    const boite = await fenetre.boundingBox();
    const zone = await page.locator('#plan .plan-cadre').boundingBox();
    console.log('PC zone', zone, 'fenêtre', boite);
    expect(Math.abs(boite.y + boite.height - (zone.y + zone.height))).toBeLessThan(2);
    expect(Math.abs(boite.x - zone.x)).toBeLessThan(2);
    expect(Math.abs(boite.width - zone.width)).toBeLessThan(2);
    // Molette sur la coupe : zoom.
    const svg = fenetre.locator('.bloc-coupe svg.dessin-coupe');
    const avant = await svg.getAttribute('viewBox');
    const b = await svg.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.wheel(0, -300);
    await expect.poll(() => svg.getAttribute('viewBox')).not.toBe(avant);
    await page.screenshot({ path: 'tests-ecran/tmp/coupe-curseur-pc.png' });
    expect(erreurs).toEqual([]);
  });
});
