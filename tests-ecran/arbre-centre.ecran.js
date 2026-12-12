// 0.500.0 (n° 173) : arbre levé par 3 points autour du tronc : un seul point, au centre du cercle (Topo Android, Base).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, montrerListePoints, choisirNature } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E = 2500000, N = 1117000;
const etat = (est, nord) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude: 400 } });

test('Arbre : « 3 points » = un seul point au centre du cercle, logo d\'arbre', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 800, height: 1280 });
  await ouvrirTopo(page, { appli: 'android', mode: 'base' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Arbre' }).click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  const b2 = page.locator('.bandeau-2');
  // 0.504.0 (n° 174) : « Type levé » = boutons côte à côte (comme Rond | Carré).
  const choix = b2.locator('.bascule-bandeau2 [data-champ-chantier="typeLeve"]');
  await expect(choix).toHaveText(['Centre', '2 pts', '3 pts']); // 0.533.0 (n° 199) : plus de « Voir rem. »
  await expect(page.locator('.tuile-pris-a5')).toHaveCount(0);
  await choix.filter({ hasText: '3 pts' }).click();
  await expect(page.locator('.tuile-pris-a5')).toHaveText('0 sur 3');
  // Trois points sur un cercle de rayon 0,30 m autour de (E + 5, N + 7).
  await montrerListePoints(page);
  const angles = [0.2, 2.1, 4.4];
  for (const [i, a] of angles.entries()) {
    const est = E + 5 + 0.3 * Math.cos(a), nord = N + 7 + 0.3 * Math.sin(a);
    await page.evaluate(([e, est, nord]) => {
      (window.AppliAndroid ??= {}).prendrePoint = () => JSON.stringify({ ok: true, point: { est, nord, altitude: 400, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
      window.recevoirEtatRecepteur(e);
    }, [etat(est, nord), est, nord]);
    await page.getByRole('button', { name: /^Enreg\./ }).click();
    if (i < 2) {
      await expect(page.locator('.tuile-pris-a5')).toHaveText(`${i + 1} sur 3`);
      await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(0);
    }
  }
  // Un seul point, au centre ; la fiche dit comment il a été levé et le diamètre du tronc.
  await expect(page.locator('.points-leve-chantier tbody tr')).toHaveCount(1);
  await expect(page.locator('.tuile-pris-a5')).toHaveText('0 sur 3');
  await page.locator('.points-leve-chantier tbody tr').first().click();
  const fiche = page.locator('#fiche-point-plan');
  await expect(fiche).toContainText('2500005.000');
  await expect(fiche).toContainText('1117007.000');
  await expect(fiche).toContainText('3 points');
  await expect(fiche).toContainText('0.60');
});
