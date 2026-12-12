// 0.519.0 (n° 186, maquette validée le 11.12, Expert) : éditeur de chambre : schéma avec graduations, tuyau posé au
// doigt, « Lever la direction », fourreaux, déplacer, supprimer ; barre « Éditer la chambre | Continuer » après l'Enreg.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, montrerListePoints, poserTuyauSurSchema, choisirNature } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E = 2500000, N = 1117000;
const etat = (est, nord, altitude) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude } });
const capture = async (page, nom) => { if (process.env.CAPTURE) await page.screenshot({ path: `${process.env.CAPTURE}/${nom}.png` }); };

async function ouvrirChambre(page, appli, w, h, mode = 'expert') {
  await page.setViewportSize({ width: w, height: h });
  const erreurs = await ouvrirTopo(page, { appli, mode });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await expect(page.locator('.case-type-bandeau .abrev-type')).toHaveText('CH');
  return erreurs;
}
async function prendre(page, est, nord, altitude) {
  await page.evaluate(([e, est, nord, altitude]) => {
    (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est, nord, altitude, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
    window.recevoirEtatRecepteur(e);
  }, [etat(est, nord, altitude), est, nord, altitude]);
  await page.locator('.zone-levee .relais-prendre').click();
}

for (const [appli, w, h] of [['android', 600, 960], ['android', 800, 1280], ['tablette-windows', 1280, 800]]) {
  test(`${appli} ${w} × ${h} : éditer une chambre sur le schéma`, async ({ page }) => {
    test.setTimeout(120_000);
    const erreurs = await ouvrirChambre(page, appli, w, h);
    await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E, N, 412.48));
    // Pas de chambre : pas de bouton. La chambre levée : la barre propose de l'éditer.
    await expect(page.locator('.bouton-editer-chambre')).toHaveCount(0);
    await page.locator('.bandeau-2 [data-chantier="profondeur"]').fill('2.15');
    await page.locator('.bandeau-2 .bascule-bandeau2 button').first().click();
    await prendre(page, E, N, 412.48);
    const barre = page.locator('#barre-editer-chambre');
    await expect(barre).toContainText('P-EU-CH-1');
    await expect(page.locator('.bouton-editer-chambre')).toContainText('P-EU-CH-1');
    await capture(page, `ed-${appli}-${w}-1-barre`);
    await barre.locator('[data-action="editer"]').click();
    const editeur = page.locator('dialog.fenetre-editeur-chambre');
    await expect(editeur.locator('.titre-editeur')).toContainText('P-EU-CH-1');
    await expect(editeur.locator('[data-accroche]')).toHaveCount(24);
    await expect(editeur.locator('.centre-schema')).toContainText('FE 410.330');
    await expect(barre).toHaveCount(0);
    // Arrivée posée à l'est (accroche 6 = 90°) : refusée sans profondeur, puis FE = 412.480 − 1.62.
    await editeur.locator('[data-accroche="6"]').dispatchEvent('click');
    await expect(editeur.locator('.tete-formulaire')).toContainText('Arrivée sur le schéma');
    await editeur.locator('[data-action="enreg"]').click();
    await expect(editeur.locator('.erreur-editeur')).toContainText('profondeur');
    await editeur.locator('[data-champ="profondeur"]').fill('1,62');
    await editeur.locator('[data-champ="diametre"]').selectOption('250');
    await editeur.locator('[data-bascule="principale"][data-valeur="1"]').click();
    await capture(page, `ed-${appli}-${w}-2-formulaire`);
    await editeur.locator('[data-action="enreg"]').click();
    await expect(editeur.locator('.texte-schema').first()).toContainText('A1 ★ Ø250 PVC');
    await expect(editeur.locator('.texte-schema').first()).toContainText('FE 410.860');
    // Sortie au sud-ouest (accroche 15 = 225°), avec une chute.
    await poserTuyauSurSchema(page, { accroche: 15, sens: 'sortie', champs: { profondeur: '2.18', diametre: '300' }, fermer: false });
    await expect(editeur.locator('.tuyau-schema')).toHaveCount(2);
    // Fourreaux Swisscom : deux tailles, pas de profondeur ; nommé D1.
    await editeur.locator('[data-accroche="0"]').dispatchEvent('click');
    await editeur.locator('[data-champ="nature"]').selectOption('Swisscom');
    await expect(editeur.locator('[data-champ="profondeur"]')).toHaveCount(0);
    await editeur.locator('[data-fourreau="0"][data-champ="nombre"]').fill('6');
    await editeur.locator('[data-fourreau="0"][data-champ="gaine"]').selectOption('80/92');
    await editeur.locator('[data-action="plus-fourreaux"]').click();
    await editeur.locator('[data-fourreau="1"][data-champ="nombre"]').fill('2');
    // 0.536.0 (R37) : gaine absente de la liste : « Autre… » puis on la tape.
    await editeur.locator('[data-fourreau="1"][data-champ="gaine"]').selectOption('__autre');
    await page.locator('dialog[open] input').last().fill('110');
    await page.locator('dialog[open] [data-cle="ok"]').last().click();
    await editeur.locator('[data-champ="disposition"]').fill('2 × 4');
    await capture(page, `ed-${appli}-${w}-3-fourreaux`);
    await editeur.locator('[data-action="enreg"]').click();
    await expect(editeur.locator('.schema-chambre')).toContainText('D1');
    await expect(editeur.locator('.schema-chambre')).toContainText('6 × Ø80/92 + 2 × Ø110 (2 × 4)');
    // Modifier A1 : profondeur 1.70 → FE 410.780 ; puis le déplacer au nord-est (accroche 3 = 45°).
    await editeur.locator('[data-raccord="P-EU-CH-1-A1"]').dispatchEvent('click');
    await expect(editeur.locator('.tete-formulaire')).toContainText('A1 · modifier');
    await editeur.locator('[data-champ="profondeur"]').fill('1.70');
    await editeur.locator('[data-action="enreg"]').click();
    await expect(editeur.locator('.schema-chambre')).toContainText('FE 410.780');
    await editeur.locator('[data-raccord="P-EU-CH-1-A1"]').dispatchEvent('click');
    await editeur.locator('[data-action="deplacer"]').click();
    await editeur.locator('[data-accroche="3"]').dispatchEvent('click');
    await expect(editeur.locator('[data-action="lever"]')).toBeVisible();
    // Supprimer D1 (deux touchers).
    await editeur.locator('[data-raccord="P-EU-CH-1-D1"]').dispatchEvent('click');
    await editeur.locator('[data-action="supprimer"]').click();
    await editeur.locator('[data-action="supprimer"]').click();
    await expect(editeur.locator('.tuyau-schema')).toHaveCount(2);
    await capture(page, `ed-${appli}-${w}-4-schema`);
    // « Lever la direction » : mêmes cases, puis le point se prend au récepteur ; l'éditeur se rouvre.
    await editeur.locator('[data-action="lever"]').click();
    await editeur.locator('[data-champ="profondeur"]').fill('2.05');
    await editeur.locator('[data-champ="diametre"]').selectOption('160');
    await editeur.locator('[data-action="enreg"]').click();
    await expect(editeur).toHaveCount(0);
    await expect(page.locator('.bandeau-3.arme')).toContainText('P-EU-CH-1');
    await expect(page.locator('.bandeau-3.arme')).toContainText('Arrivée');
    await expect(page.locator('.id-a5 input')).toHaveValue('P-EU-CH-1-A2');
    await capture(page, `ed-${appli}-${w}-5-direction`);
    await prendre(page, E - 5, N, 412.4);
    await expect(editeur).toBeVisible();
    await expect(editeur.locator('.schema-chambre')).toContainText('A2 Ø160');
    await editeur.locator('[data-action="fermer"]').click();
    await expect(page.locator('.bandeau-3.arme')).toHaveCount(0);
    // Les points : A1 déplacé à 45° sur le rond de 60 cm (0.212 / 0.212), A2 levé à l'ouest (−0.300), FE = altitude.
    await montrerListePoints(page);
    const liste = page.locator('.points-leve-chantier tbody');
    // 0.535.0 (n° 201, R34) : la liste ne montre que les points mesurés ; arrivées / sorties dans le schéma de la fiche.
    await expect(liste.locator('tr')).toHaveCount(1);
    await expect(liste).not.toContainText('Arrivée A1');
    await liste.locator('tr', { hasText: 'P-EU-CH-1' }).click();
    await expect(page.locator('#fiche-point-plan')).toContainText('410.780');
    await expect(page.locator('#fiche-point-plan')).toContainText('410.430');
    // La fiche d'un point de la chambre ouvre aussi l'éditeur.
    await page.locator('#fiche-point-plan [data-action="chambre-editer"]').dispatchEvent('click');
    await expect(editeur.locator('.tuyau-schema')).toHaveCount(3);
    await editeur.locator('[data-action="fermer"]').click();
    if (appli === 'android') {
      const [haut, vue] = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight]);
      expect(haut).toBeLessThanOrEqual(vue + 2);
    }
    expect(erreurs).toEqual([]);
  });
}

test('Le schéma tourne avec le cap du récepteur ; « Figer » le garde', async ({ page }) => {
  await ouvrirChambre(page, 'android', 600, 960);
  await prendre(page, E, N, 412.48);
  await page.locator('#barre-editer-chambre [data-action="continuer"]').click();
  await expect(page.locator('#barre-editer-chambre')).toHaveCount(0);
  await page.locator('.bouton-editer-chambre').click();
  const editeur = page.locator('dialog.fenetre-editeur-chambre');
  await expect(editeur.locator('.source-cap')).toContainText('Nord en haut');
  // Cap du récepteur 90° : le Nord passe à gauche (flèche tournée de −90°).
  await page.evaluate((e) => window.recevoirEtatRecepteur({ ...e, cap: 90 }), etat(E, N, 412.48));
  await expect(editeur.locator('.source-cap')).toContainText('cap du récepteur');
  await expect(editeur.locator('.nord-schema')).toHaveAttribute('transform', /rotate\(-90\.0 /);
  await expect(editeur.locator('.devant-schema')).toBeVisible();
  await editeur.locator('[data-action="figer"]').click();
  await page.evaluate((e) => window.recevoirEtatRecepteur({ ...e, cap: 200 }), etat(E, N, 412.48));
  await page.waitForTimeout(500);
  await expect(editeur.locator('.nord-schema')).toHaveAttribute('transform', /rotate\(-90\.0 /);
  await expect(editeur.locator('.source-cap')).toContainText('figé');
});

test('Intermédiaire : ni bouton « Éditer la chambre » ni barre', async ({ page }) => {
  await ouvrirChambre(page, 'android', 600, 960, 'intermediaire');
  await prendre(page, E, N, 412.48);
  await expect(page.locator('.bandeau-2')).toBeVisible();
  await expect(page.locator('.bandeau-3')).toHaveCount(0);
  await expect(page.locator('#barre-editer-chambre')).toHaveCount(0);
});
