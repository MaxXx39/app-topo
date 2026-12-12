// 0.534.0 (n° 199, maquette validée le 11.12) : arrivées / sorties cachées sur le plan, crayon du plan, « Relier » en
// touchant deux chambres (choix par la direction, schéma en cas de doute), noms le long du tuyau, schéma dans la fiche.
import { test, expect } from '@playwright/test';
import { poserTuyauSurSchema, ouvrirTopo, choisirNature, toutVoir } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E = 2500000, N = 1117000;
const etat = (est, nord, altitude) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude } });

async function prendre(page, est, nord, altitude) {
  await page.evaluate(([e, est, nord, altitude]) => {
    (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est, nord, altitude, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
    window.recevoirEtatRecepteur(e);
  }, [etat(est, nord, altitude), est, nord, altitude]);
  await page.locator('.zone-levee .relais-prendre').click();
}

/** P-EU-CH-1 avec ses sorties (accroches), P-EU-CH-2 à 20 m à l'est avec une arrivée à l'ouest (accroche 18). */
async function deuxChambres(page, appli, w, h, sorties, mode = 'expert') {
  await page.setViewportSize({ width: w, height: h });
  await ouvrirTopo(page, { appli, mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E, N, 412.9));
  await prendre(page, E, N, 412.9);
  for (const [i, accroche] of sorties.entries()) await poserTuyauSurSchema(page, { accroche, sens: 'sortie', champs: { profondeur: '1.72' }, fermer: i === sorties.length - 1 });
  await prendre(page, E + 20, N, 412.48);
  await poserTuyauSurSchema(page, { accroche: 18, sens: 'arrivee', champs: { profondeur: '1.62' } });
  await toutVoir(page); // 0.538.0 (R43) : zoom à 20 m après le 1er point
  if (mode !== 'expert') await page.evaluate((m) => window.__topoEssai?.changerMode?.(m), mode);
}

/** Centre à l'écran des deux chambres (cercles des ouvrages). */
async function centresChambres(page) {
  return page.evaluate(() => [...document.querySelectorAll('.panneau-plan svg circle.ouvrage-reseau')].map((c) => {
    const r = c.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  }));
}

for (const [appli, w, h] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`${appli} ${w} × ${h} : crayon › Relier en touchant les deux chambres`, async ({ page }) => {
    test.setTimeout(90_000);
    await deuxChambres(page, appli, w, h, [6]);
    // Les arrivées / sorties ne sont plus des points nommés sur le plan : seulement leurs petits traits.
    await expect(page.locator('.panneau-plan svg text', { hasText: 'P-EU-CH-1-S1' })).toHaveCount(0);
    await expect(page.locator('.panneau-plan svg path.ouvrage-reseau')).toHaveCount(2);
    // Le crayon, en bas à gauche du plan : les trois outils en Expert.
    const crayon = page.locator('.crayon-plan');
    await expect(crayon).toBeVisible();
    const boite = await crayon.boundingBox();
    const plan = await page.locator('.panneau-plan').boundingBox();
    expect(boite.x - plan.x).toBeLessThan(20);
    expect(plan.y + plan.height - (boite.y + boite.height)).toBeLessThan(60);
    await crayon.click();
    await expect(page.locator('.menu-crayon-plan [data-outil]')).toHaveText([/Relier des réseaux/, /Point entre 2 points/, /Poser une pièce/]);
    await page.locator('.menu-crayon-plan [data-outil="relier"]').click();
    await expect(page.locator('#barre-raccorder')).toContainText('touche le 1er bout');
    const [c1] = await centresChambres(page);
    await page.mouse.click(c1[0], c1[1]);
    await expect(page.locator('#barre-raccorder')).toContainText('P-EU-CH-1');
    // 0.539.0 (n° 203) : au 1er toucher, le plan se cadre sur la chambre et ses voisines : on relit la place de CH-2.
    await page.waitForTimeout(300);
    const [, c2] = await centresChambres(page);
    await page.mouse.click(c2[0], c2[1]);
    await expect(page.locator('#message-flottant')).toContainText('P-EU-CH-1-S1 relié à P-EU-CH-2-E1');
    await page.locator('#barre-raccorder [data-action="finir-raccorder"]').click();
    // Relié : plus de petits traits, le nom court de chaque bout est écrit le long du tuyau.
    await expect(page.locator('.tuyau-chambre')).toHaveCount(1);
    await expect(page.locator('.panneau-plan svg path.ouvrage-reseau')).toHaveCount(0);
    // De loin (tuyau de moins de 30 px à l'écran) les noms sont cachés ; 0.538.0 (R43) : le plan est déjà assez près.
    await expect(page.locator('.nom-raccord-tuyau')).toHaveText(['S1', 'E1']);
    if (appli === 'android') await page.screenshot({ path: 'test-results/crayon-0534-plan.png' });
    // Toucher une chambre : sa fiche montre son schéma (avec A1).
    const [, c2zoom] = await centresChambres(page);
    await page.mouse.click(c2zoom[0], c2zoom[1]);
    await expect(page.locator('#fiche-point-plan .schema-chambre-mini svg')).toBeVisible();
    await expect(page.locator('#fiche-point-plan .schema-chambre-mini')).toContainText('E1');
    if (appli === 'android') await page.screenshot({ path: 'test-results/crayon-0534-fiche.png' });
  });
}

test('android 600 : deux sorties presque dans la même direction : le schéma demande laquelle', async ({ page }) => {
  test.setTimeout(90_000);
  await deuxChambres(page, 'android', 600, 960, [5, 7]); // 15° au nord et 15° au sud de l'est : même écart
  await page.locator('.crayon-plan').click();
  await page.locator('.menu-crayon-plan [data-outil="relier"]').click();
  const [c1] = await centresChambres(page);
  await page.mouse.click(c1[0], c1[1]);
  await page.waitForTimeout(300); // 0.539.0 : le plan se cadre au 1er toucher
  const [, c2] = await centresChambres(page);
  await page.mouse.click(c2[0], c2[1]);
  const choix = page.locator('dialog.fenetre-choix-raccord');
  await expect(choix).toBeVisible();
  await expect(choix).toContainText('P-EU-CH-1 : quelle sortie ?');
  await expect(choix.locator('.ligne-choix-raccord')).toHaveCount(2);
  await page.screenshot({ path: 'test-results/crayon-0534-choix.png' });
  await choix.locator('.ligne-choix-raccord[data-nom="P-EU-CH-1-S2"]').click();
  await expect(page.locator('#message-flottant')).toContainText('P-EU-CH-1-S2 relié à P-EU-CH-2-E1');
});

test('Intermédiaire : le crayon n\'a que « Point entre 2 points »', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 800, height: 1280 });
  await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.locator('.crayon-plan').click();
  await expect(page.locator('.menu-crayon-plan [data-outil]')).toHaveText([/Point entre 2 points/]);
  // Sans ligne : il dit pourquoi.
  await page.locator('.menu-crayon-plan [data-outil="insererDansLigne"]').click();
  await expect(page.locator('#message-flottant')).toContainText('il faut une ligne');
});
