// 0.530.0 (n° 199, photos du CC180 du 11.12) : éditeur de chambre : la fenêtre de l'appareil photo de Windows passe
// par-dessus l'éditeur (elle restait cachée derrière) ; « ▲ devant la tablette » n'est plus sous la flèche du Nord ;
// la profondeur de la principale est proposée d'office au tuyau suivant du même Ø.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, poserTuyauSurSchema, choisirNature } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E = 2500000, N = 1117000;
const etat = (est, nord, altitude) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, cap: 0, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude } });

async function chambreLevee(page, appli, w, h) {
  await page.setViewportSize({ width: w, height: h });
  const erreurs = await ouvrirTopo(page, { appli, mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await page.locator('.bandeau-2 [data-chantier="profondeur"]').fill('2.15');
  await page.locator('.bandeau-2 .bascule-bandeau2 button').first().click();
  await page.evaluate(([e]) => {
    (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est: e.position.est, nord: e.position.nord, altitude: e.position.altitude, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
    window.recevoirEtatRecepteur(e);
  }, [etat(E, N, 412.48)]);
  await page.locator('.zone-levee .relais-prendre').click();
  await page.locator('#barre-editer-chambre [data-action="editer"]').click();
  return erreurs;
}

test('Topo Tablette Windows : l\'appareil photo passe par-dessus l\'éditeur de chambre', async ({ page }, info) => {
  await chambreLevee(page, 'tablette-windows', 1280, 800);
  const editeur = page.locator('dialog.fenetre-editeur-chambre');
  await editeur.locator('.bouton-photo-fiche').click();
  const camera = page.locator('dialog.fenetre-camera[open]');
  await expect(camera).toBeVisible();
  // Ce qu'on touche au milieu du bouton « Fermer » de la caméra est bien ce bouton (rien par-dessus).
  const dessus = await camera.locator('[data-camera="fermer"]').evaluate((b) => {
    const r = b.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b;
  });
  expect(dessus).toBe(true);
  await page.screenshot({ path: info.outputPath('camera.png') });
  await camera.locator('[data-camera="fermer"]').click();
  await expect(camera).toHaveCount(0);
  await expect(editeur).toBeVisible();
});

test('Éditeur de chambre : « devant la tablette » à gauche, profondeur de la principale proposée', async ({ page }, info) => {
  const erreurs = await chambreLevee(page, 'android', 600, 960);
  const editeur = page.locator('dialog.fenetre-editeur-chambre');
  // Nord en haut (cap 0) : le texte ne touche pas la flèche du Nord.
  const texte = await editeur.locator('.devant-schema').boundingBox();
  const nord = await editeur.locator('.nord-schema').boundingBox();
  expect(texte.x + texte.width).toBeLessThan(nord.x);
  // Arrivée principale Ø 250 à 1,62 m ; la sortie Ø 250 reçoit 1,62 d'office ; un autre Ø la retire.
  await poserTuyauSurSchema(page, { accroche: 6, champs: { profondeur: '1,62', diametre: '250' }, fermer: false });
  await editeur.locator('.touche-tuyau').first().dispatchEvent('click');
  await editeur.locator('[data-bascule="principale"][data-valeur="1"]').click();
  await editeur.locator('[data-action="enreg"]').click();
  await editeur.locator('[data-accroche="18"]').dispatchEvent('click');
  await editeur.locator('[data-bascule="sens"][data-valeur="sortie"]').click();
  await editeur.locator('[data-champ="diametre"]').selectOption('250');
  await expect(editeur.locator('[data-champ="profondeur"]')).toHaveValue('1,62');
  await page.screenshot({ path: info.outputPath('propose.png') });
  await editeur.locator('[data-champ="diametre"]').selectOption('200');
  await expect(editeur.locator('[data-champ="profondeur"]')).toHaveValue('');
  // Une profondeur tapée à la main n'est jamais remplacée.
  await editeur.locator('[data-champ="profondeur"]').fill('1,10');
  await editeur.locator('[data-champ="diametre"]').selectOption('250');
  await expect(editeur.locator('[data-champ="profondeur"]')).toHaveValue('1,10');
  expect(erreurs).toEqual([]);
});
