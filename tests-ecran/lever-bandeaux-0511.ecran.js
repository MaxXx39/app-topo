// 0.511.0 (n° 174, maquette du 10.12) : bandeaux de Lever : case Type sans titre (pastille et logo), coins d'une chambre
// carrée, fenêtre des natures avec leurs couleurs, bordure levée sur FE ou Arrière.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirType } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };

for (const [appli, largeur, hauteur] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`Lever (${appli}) : bandeaux de la 0.511.0`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'intermediaire' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await page.getByRole('button', { name: '+ Nouveau levé' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await page.evaluate((e) => {
      window.AppliAndroid ??= {};
      window.AppliAndroid.prendrePoint = () => JSON.stringify({ ok: true, point: { est: 2500001, nord: 1117000, altitude: 400, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
      window.recevoirEtatRecepteur(e);
    }, etat);
    await choisirType(page, 'Chambre');
    const caseType = page.locator('.bandeaux-a5 .case-type-bandeau');
    await expect(caseType.locator('small')).toHaveCount(0);
    await expect(caseType.locator('.pile-type .abrev-type')).toHaveText('CH');
    await expect(caseType.locator('.pile-type .symbole-libelle')).toHaveCount(1);
    // Chambre carrée : « Coins pris 0 / 3 » dans le 2e bandeau.
    await page.locator('.bandeau-2 button', { hasText: 'Carré' }).click();
    await expect(page.locator('.bandeau-2 .info-centre')).toContainText('0 / 3');
    // Nature : la fenêtre montre chaque nature avec sa couleur ; un toucher la choisit et la ferme.
    await page.locator('.bouton-nature-a5').click();
    const fenetre = page.locator('.choix-natures-a5');
    await expect(fenetre.locator('button')).toHaveCount(9);
    const boite = await fenetre.boundingBox();
    expect(boite.x).toBeGreaterThanOrEqual(0);
    expect(boite.x + boite.width).toBeLessThanOrEqual(largeur);
    // 0.527.0 (n° 169, capture du 11.12) : rien ne passe par-dessus la fenêtre des natures (la flèche du panneau y passait).
    const cache = await fenetre.evaluate((f) => {
      const r = f.getBoundingClientRect();
      const dessus = [];
      for (let x = r.left + 6; x < r.right; x += 12) for (let y = r.top + 6; y < r.bottom; y += 12) {
        const e = document.elementFromPoint(x, y);
        if (e && !f.contains(e)) dessus.push(e.className?.baseVal ?? e.className ?? e.tagName);
      }
      return [...new Set(dessus)];
    });
    expect(cache).toEqual([]);
    await fenetre.locator('button[data-valeur="EC"]').click();
    await expect(fenetre).toHaveCount(0);
    await expect(page.locator('.bouton-nature-a5 b')).toHaveText('EC');
    // Bordure : levée sur FE (proposé) ou Arrière ; « Bordure bus » dans les natures.
    await choisirType(page, 'Bordures');
    const leveSur = page.locator('.bandeau-2 .case-bascule2', { hasText: 'Levé sur' });
    await expect(leveSur.locator('button.actif')).toHaveText('FE');
    await leveSur.locator('button', { hasText: 'Arrière' }).click();
    await expect(leveSur.locator('button.actif')).toHaveText('Arrière');
    await page.locator('.bouton-nature-a5').click();
    await expect(page.locator('.choix-natures-a5 button', { hasText: 'Bordure bus' })).toHaveCount(1);
    // Les deux bandeaux se touchent.
    const b2 = await page.locator('.bandeaux-a5 > .bandeau-2').boundingBox();
    const b1 = await page.locator('.bandeaux-a5 .b1-a5').boundingBox();
    expect(Math.abs(b1.y - (b2.y + b2.height))).toBeLessThan(2);
    expect(erreurs).toEqual([]);
  });
}
