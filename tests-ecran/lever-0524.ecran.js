// 0.523.0 : n° 169 (avant le choix du type, plus d'anciens boutons « Ligne | Point » derrière les bandeaux ; textes plus
// petits), n° 190 (bouton Photo dans l'éditeur de chambre), n° 189 (dessus / profondeur d'une pièce posée au doigt).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirType, poserTuyauSurSchema, choisirNature, toutVoir } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E = 2500000, N = 1117000;
const etat = (est, nord, altitude) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude } });
const capture = async (page, nom) => { if (process.env.CAPTURE) await page.screenshot({ path: `${process.env.CAPTURE}/${nom}.png` }); };
async function prendre(page, est, nord, altitude) {
  await page.evaluate(([e, est, nord, altitude]) => {
    (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est, nord, altitude, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
    window.recevoirEtatRecepteur(e);
  }, [etat(est, nord, altitude), est, nord, altitude]);
  await page.locator('.zone-levee .relais-prendre').click();
}
async function nouveauLeve(page, appli, w, h, mode, clavier = false) {
  await page.setViewportSize({ width: w, height: h });
  const erreurs = await ouvrirTopo(page, { appli, mode, clavier });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  return erreurs;
}

for (const [appli, w, h] of [['android', 600, 960], ['android', 800, 1280], ['tablette-windows', 1280, 800]]) {
  test(`n° 169 ${appli} ${w} : rien derrière les bandeaux avant le type, textes plus petits`, async ({ page }) => {
    const erreurs = await nouveauLeve(page, appli, w, h, 'intermediaire', true);
    await page.getByRole('button', { name: '+ Nouveau levé' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
    // 0.524.0 (capture du 11.12) : clavier ouvert pour le nom du levé : la page derrière ne change pas.
    if (!(await page.locator('.clavier-topo').isVisible())) await page.locator('dialog[open] input').first().click();
    await expect(page.locator('.clavier-topo')).toBeVisible();
    await expect(page.locator('body')).not.toHaveClass(/clavier-ouvert/);
    await expect(page.locator('#leve-direct .roles-leve')).toBeHidden();
    await page.locator('.clavier-topo-touche.ok').click(); // 0.541.0 : clavier en page complète : son OK valide la fenêtre
    if (await page.locator('dialog[open]').count()) await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E, N, 400));
    await expect(page.locator('.bandeaux-a5 .case-type-bandeau')).toContainText('Choisir le type');
    await expect(page.locator('#leve-direct .roles-leve')).toBeHidden();
    await capture(page, `l-${appli}-${w}-1-sans-type`);
    await choisirType(page, 'Tuyau');
    await expect(page.locator('#leve-direct .roles-leve')).toBeHidden();
    const taille = (s) => page.locator(s).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    const max = w >= 1000 ? 24 : 27;
    expect(await taille('.bandeaux-a5 .nom-type-bandeau > span')).toBeLessThanOrEqual(max);
    expect(await taille('.bandeaux-a5 .id-a5 .nom-point')).toBeLessThanOrEqual(max);
    expect(await taille('.bandeaux-a5 .valeur-nature-a5 > b')).toBeLessThanOrEqual(21);
    expect(await taille('.bandeaux-a5 .ligne-bandeau2 b')).toBeLessThanOrEqual(18);
    await capture(page, `l-${appli}-${w}-2-tuyau`);
    // 0.524.0 : titres « Nature » et « ID point » en haut de leur case ; 2e bandeau à peine gris.
    for (const [caseA5, titre] of [['.bandeaux-a5 .rg-type-a5 .bouton-nature-a5', 'small'], ['.bandeaux-a5 .id-a5', 'span']]) {
      const c = await page.locator(caseA5).boundingBox();
      const t = await page.locator(`${caseA5} > ${titre}`).first().boundingBox();
      expect(t.y - c.y).toBeLessThan(12);
    }
    expect(await page.locator('.bandeaux-a5 > .bandeau-2').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(241, 242, 244)');
    // 0.541.0 (n° 204) : clavier de Topo sur une case du 2e bandeau : page complète, autres cases du bandeau en boutons, OK.
    await choisirType(page, 'Chambre');
    await page.locator('.bandeau-2 [data-chantier="profondeur"]').click();
    const clavier = page.locator('.clavier-topo-plein');
    await expect(clavier).toBeVisible();
    await expect(page.locator('body')).not.toHaveClass(/clavier-ouvert/);
    expect((await clavier.boundingBox()).height).toBeGreaterThanOrEqual(h - 2);
    await expect(clavier.locator('.clavier-topo-contexte')).toContainText('Lever');
    await expect(clavier.locator('.clavier-topo-case.actif')).toHaveCount(1);
    expect(await clavier.locator('.clavier-topo-case').count()).toBeGreaterThan(1);
    await expect(clavier.locator('.clavier-topo-touche.ok')).toHaveText('OK');
    await capture(page, `l-${appli}-${w}-3-clavier`);
    expect(erreurs).toEqual([]);
  });
}

test('n° 190 et n° 189 (android 600) : photo dans l\'éditeur de chambre, dessus et profondeur d\'une pièce', async ({ page }) => {
  test.setTimeout(120_000);
  const erreurs = await nouveauLeve(page, 'android', 600, 960, 'expert');
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E, N, 412.9));
  await prendre(page, E, N, 412.9);
  await poserTuyauSurSchema(page, { accroche: 6, sens: 'sortie', champs: { profondeur: '1.72', diametre: '250' } });
  await prendre(page, E + 20, N, 412.48);
  await expect(page.locator('.bouton-editer-chambre')).toContainText('P-EU-CH-2');
  await poserTuyauSurSchema(page, { accroche: 18, sens: 'arrivee', champs: { profondeur: '1.62' } });
  // n° 190 : le bouton Photo de l'éditeur ; la photo porte le nom de la chambre.
  await page.locator('.bouton-editer-chambre').click();
  const editeur = page.locator('dialog.fenetre-editeur-chambre');
  await expect(editeur.locator('.bouton-photo-fiche')).toContainText('Photo');
  const jpeg = Buffer.from(await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 40; c.height = 30;
    const g = c.getContext('2d'); g.fillStyle = '#3a7'; g.fillRect(0, 0, 40, 30);
    return c.toDataURL('image/jpeg').split(',')[1];
  }), 'base64');
  await editeur.locator('input[data-champ="photo-fiche"]').setInputFiles({ name: 'chambre.jpg', mimeType: 'image/jpeg', buffer: jpeg });
  const dessin = page.locator('dialog.fenetre-dessin-photo');
  await dessin.waitFor({ timeout: 5000 }).catch(() => {});
  if (await dessin.count()) await page.keyboard.press('Escape');
  await expect(editeur.locator('[data-action="voir-photo-fiche"]')).toHaveCount(1);
  await capture(page, 'l-editeur-photo');
  await editeur.locator('[data-action="voir-photo-fiche"]').click();
  await expect(page.locator('dialog.fenetre-photo')).toContainText('P-EU-CH-2');
  await page.locator('dialog.fenetre-photo button', { hasText: 'Fermer' }).click();
  await editeur.locator('[data-action="fermer"]').click();
  await toutVoir(page); // 0.538.0 (R43) : zoom à 20 m après le 1er point
  // n° 189 : pièce posée avec dessus + profondeur → FE = dessus − profondeur.
  await page.locator('.bouton-chambres-bandeau[data-action="ouvrirChambres"]').click();
  const fenetre = page.locator('dialog.fenetre-chambres');
  await fenetre.locator('select[data-action="lier"][data-nom="P-EU-CH-1-S1"]').selectOption('P-EU-CH-2-E1');
  await fenetre.locator('.ligne-outils [data-action="poser-piece"]').click();
  const trait = await page.locator('.tuyau-chambre').first().boundingBox();
  await page.mouse.click(trait.x + trait.width * 0.5, trait.y + trait.height / 2);
  const fiche = page.locator('dialog.fenetre-champs');
  await expect(fiche).toContainText('Nouvelle pièce');
  await fiche.locator('[data-champ="type"]').selectOption('te');
  await fiche.locator('[data-champ="dessus"]').fill('412.60');
  await fiche.locator('[data-champ="profondeur"]').fill('1.50');
  await capture(page, 'l-piece-fiche');
  await fiche.locator('[data-cle="ok"]').click();
  await page.locator('#barre-raccorder [data-action="finir-raccorder"]').click();
  await page.locator('.bouton-chambres-bandeau[data-action="ouvrirChambres"]').click();
  await expect(fenetre.locator('.piece-tuyau').first()).toContainText('Té · FE 411.100 · prof. 1.50');
  await capture(page, 'l-piece-chambres');
  expect(erreurs).toEqual([]);
});
