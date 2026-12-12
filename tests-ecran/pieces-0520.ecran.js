// 0.520.0 (n° 188, Expert) : pièce posée en touchant un tuyau du plan (FE calculé, pente par tronçon), types Té / Y /
// Coude / Réduction dans la bibliothèque, tuyau qui finit sur un point levé (« Finir sur … »).
import { test, expect } from '@playwright/test';
import { poserTuyauSurSchema, ouvrirTopo, montrerListePoints, choisirNature, toutVoir } from './outils.js';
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

/** Deux chambres à 20 m : P-EU-CH-1 (sortie S1, FE 411.180) et P-EU-CH-2 (arrivée A1, FE 410.860). */
async function deuxChambres(page, appli, w, h) {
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
  await poserTuyauSurSchema(page, { accroche: 6, sens: 'sortie', champs: { profondeur: '1.72', diametre: '250' } });
  await prendre(page, E + 20, N, 412.48);
  await expect(page.locator('.bouton-editer-chambre')).toContainText('P-EU-CH-2');
  await poserTuyauSurSchema(page, { accroche: 18, sens: 'arrivee', champs: { profondeur: '1.62' } });
  await toutVoir(page); // 0.538.0 (R43) : zoom à 20 m après le 1er point
}

/** Touche le tuyau du plan à la part t (0 = début à gauche, 1 = fin) : le tuyau est horizontal à l'écran. */
async function toucherTuyau(page, t) {
  const boite = await page.locator('.tuyau-chambre').first().boundingBox();
  await page.mouse.click(boite.x + boite.width * t, boite.y + boite.height / 2);
}

for (const [appli, w, h] of [['android', 600, 960], ['android', 800, 1280], ['tablette-windows', 1280, 800]]) {
  test(`${appli} ${w} × ${h} : poser un coude au doigt sur le tuyau, FE calculé, puis FE tapé = deux pentes`, async ({ page }) => {
    test.setTimeout(120_000);
    await deuxChambres(page, appli, w, h);
    await page.locator('.bouton-chambres-bandeau[data-action="ouvrirChambres"]').click();
    const fenetre = page.locator('dialog.fenetre-chambres');
    await fenetre.locator('select[data-action="lier"][data-nom="P-EU-CH-1-S1"]').selectOption('P-EU-CH-2-E1');
    await expect(fenetre).toContainText('1.6 %');
    await fenetre.locator('.ligne-outils [data-action="poser-piece"]').click();
    await expect(page.locator('#barre-raccorder')).toContainText('touche le tuyau');
    await toucherTuyau(page, 0.5);
    const fiche = page.locator('dialog.fenetre-champs');
    await expect(fiche).toContainText('Nouvelle pièce');
    await fiche.locator('[data-champ="type"]').selectOption('coude');
    await fiche.locator('[data-champ="angle"]').selectOption('45');
    await capture(page, `p-${appli}-${w}-1-fiche`);
    await fiche.locator('[data-cle="ok"]').click();
    await expect(page.locator('.piece-tuyau-plan')).toHaveCount(1);
    await expect(page.locator('.detail-piece')).toHaveText('Coude 45°');
    // Toujours une seule pente : le FE du coude est calculé sur le tuyau.
    await expect(page.locator('.fleche-tuyau')).toHaveCount(1);
    // On retouche la pièce : FE tapé (411.100) → deux tronçons, deux pentes.
    await toucherTuyau(page, 0.5);
    await expect(fiche).toContainText('Pièce : Coude 45°');
    await expect(fiche.locator('[data-champ="fe"]')).toHaveAttribute('placeholder', /calculé : 411\.020/);
    await fiche.locator('[data-champ="fe"]').fill('411.100');
    await fiche.locator('[data-cle="ok"]').click();
    await expect(page.locator('.fleche-tuyau')).toHaveCount(2);
    await capture(page, `p-${appli}-${w}-2-plan`);
    await page.locator('#barre-raccorder [data-action="finir-raccorder"]').click();
    await page.locator('.bouton-chambres-bandeau[data-action="ouvrirChambres"]').click();
    await expect(fenetre.locator('.piece-tuyau').first()).toContainText('Coude 45° · FE 411.100');
    await expect(fenetre).toContainText('0.8 % puis 2.4 %'); // 0.537.0 (R38) : longueurs entre les centres (10 m + 10 m)
    await capture(page, `p-${appli}-${w}-3-chambres`);
    // Retirée par ✕ : une seule pente de nouveau.
    await fenetre.locator('[data-action="retirer-piece"]').first().click();
    await expect(fenetre.locator('.piece-tuyau')).toHaveCount(0);
    await expect(fenetre).toContainText('1.6 %');
  });
}

test('Topo Tablette Windows 1280 × 800 : té de la bibliothèque levé, tuyau « Finir sur » le té, puis du té à l\'arrivée', async ({ page }) => {
  test.setTimeout(120_000);
  await deuxChambres(page, 'tablette-windows', 1280, 800);
  // Un té levé au FE (411.000) entre les deux chambres : nouveau type de la bibliothèque.
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Té' }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await page.locator('.bandeaux-a5 [data-valeur="fe"]').first().click();
  await prendre(page, E + 10, N, 411.0);
  await expect(page.locator('.id-a5 input')).toHaveValue('P-EU-TE-2');
  // Relier sur le plan : sortie S1 → té (« Finir sur P-EU-TE-1 »), puis té → arrivée A1.
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await page.locator('.bouton-chambres-bandeau[data-action="ouvrirChambres"]').click();
  await page.locator('dialog.fenetre-chambres [data-action="raccorder-plan"][data-nom="P-EU-CH-1-S1"]').click();
  const bouts = await page.evaluate(() => [...document.querySelectorAll('.panneau-plan svg path.ouvrage-reseau')].map((e) => { const p = e.getPointAtLength(0); const m = e.getScreenCTM(); return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f]; }));
  const milieu = [(bouts[0][0] + bouts[1][0]) / 2, (bouts[0][1] + bouts[1][1]) / 2];
  await page.mouse.click(milieu[0], milieu[1]);
  const barre = page.locator('#barre-raccorder');
  await expect(barre).toContainText('P-EU-CH-1-S1 → P-EU-TE-1');
  await barre.locator('[data-action="finir-ici"]').click();
  await expect(page.locator('#message-flottant')).toContainText('P-EU-CH-1-S1 relié à P-EU-TE-1');
  await page.mouse.click(milieu[0], milieu[1]);
  await expect(barre).toContainText('P-EU-TE-1 : touche la suite');
  // 0.539.0 (n° 203) : au 1er toucher, le plan se cadre sur le té et ses voisins : on relit la place de l'arrivée.
  await page.waitForTimeout(300);
  const reste = await page.evaluate(() => [...document.querySelectorAll('.panneau-plan svg path.ouvrage-reseau')].map((e) => { const p = e.getPointAtLength(0); const m = e.getScreenCTM(); return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f]; }));
  await page.mouse.click(reste.at(-1)[0], reste.at(-1)[1]);
  await expect(page.locator('#message-flottant')).toContainText('P-EU-TE-1 relié à P-EU-CH-2-E1');
  await expect(page.locator('.tuyau-chambre')).toHaveCount(2);
  // Deux tuyaux, deux pentes (0.537.0 : longueurs depuis le centre des chambres) : 411.180 → 411.000 sur 10 m = 1.8 % ; 411.000 → 410.860 sur 10 m = 1.4 %.
  await expect(page.locator('.texte-tuyau').filter({ hasText: '1.8 %' })).toHaveCount(1);
  await expect(page.locator('.texte-tuyau').filter({ hasText: '1.4 %' })).toHaveCount(1);
  await capture(page, 'te-windows-plan');
  await barre.locator('[data-action="finir-raccorder"]').click();
  await page.locator('.bouton-chambres-bandeau[data-action="ouvrirChambres"]').click();
  await expect(page.locator('dialog.fenetre-chambres .fiche-chambre[data-chambre="P-EU-CH-1"]')).toContainText('P-EU-TE-1');
  await capture(page, 'te-windows-chambres');
});

for (const [mode, w, h] of [['expert', 600, 960], ['intermediaire', 800, 1280]]) {
  test(`n° 187 (${mode}, ${w} × ${h}) : photo après coup depuis la fiche d'un point déjà levé`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    await ouvrirTopo(page, { appli: 'android', mode });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await page.locator('.bouton-nature[data-valeur="chantier"]').click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await page.locator('.case-type-bandeau').click();
    await page.locator('.fenetre-type-leve button', { hasText: 'Terrain naturel' }).first().click();
    await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
    await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E, N, 412));
    await prendre(page, E, N, 412);
    // Toucher la ligne du point dans la liste = sa fiche (comme sur le plan).
    await montrerListePoints(page);
    await page.locator('tr[data-point-leve="P-TN-1"]').click();
    const fiche = page.locator('#fiche-point-plan');
    await expect(fiche).toContainText('P-TN-1');
    await expect(fiche.locator('.bouton-photo-fiche')).toContainText('Photo');
    const jpeg = Buffer.from(await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 40; c.height = 30;
      const g = c.getContext('2d'); g.fillStyle = '#3a7'; g.fillRect(0, 0, 40, 30);
      return c.toDataURL('image/jpeg').split(',')[1];
    }), 'base64');
    await fiche.locator('input[data-champ="photo-fiche"]').setInputFiles({ name: 'apres.jpg', mimeType: 'image/jpeg', buffer: jpeg });
    // Le dessin sur la photo s'ouvre (comme une photo prise dans Lever) : on le ferme.
    await page.locator('dialog.fenetre-dessin-photo').waitFor({ timeout: 5000 }).catch(() => {});
    for (let i = 0; i < 3 && await page.locator('dialog[open]').count(); i += 1) await page.keyboard.press('Escape');
    await expect(fiche.locator('[data-action="voir-photo-fiche"]')).toHaveCount(1);
    await capture(page, `photo-${mode}-fiche`);
    await fiche.locator('[data-action="voir-photo-fiche"]').click();
    await expect(page.locator('dialog.fenetre-photo')).toContainText('P-TN-1');
  });
}
