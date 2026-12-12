// 0.532.0 (n° 200, variante B) : boutons à deux choix l'un sur l'autre et sans titre dans les bandeaux de Lever ; le
// compteur des points pris (« 0 sur 3 ») est une petite tuile sur le plan ; Topo Android : cases réparties sur 2 lignes.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirNature } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };
for (const [appli, largeur, hauteur] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`Lever (${appli}) : deux choix empilés, tuile « sur 3 », lignes réparties`, async ({ page }, info) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'expert' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await page.locator('.bouton-nature[data-valeur="chantier"]').click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await page.evaluate((e) => { window.AppliAndroid ??= {}; window.recevoirEtatRecepteur(e); }, etat);
    await page.locator('.case-type-bandeau').click();
    await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
    await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
    const b2 = page.locator('.bandeaux-a5 > .bandeau-2');
    // Deux choix : pas de titre, l'un sur l'autre, lisibles en entier.
    for (const [haut, bas] of [['Point', 'Ligne'], ['Rond', 'Carré'], ['Tampon', 'FE']]) {
      const cas = b2.locator('.bascule-empilee', { has: page.getByRole('button', { name: haut, exact: true }) });
      await expect(cas.locator('small')).toBeHidden();
      const a = await cas.getByRole('button', { name: haut, exact: true }).boundingBox();
      const b = await cas.getByRole('button', { name: bas, exact: true }).boundingBox();
      expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);
      expect(Math.abs(a.x - b.x)).toBeLessThan(2);
      for (const nom of [haut, bas]) expect(await cas.getByRole('button', { name: nom, exact: true }).evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    }
    // Trois choix : titre gardé, côte à côte.
    await expect(b2.locator('.case-bascule2:not(.bascule-empilee) small')).toHaveText('Rond levé par');
    // Rond par 3 points : la tuile sur le plan, plus de case dans le bandeau.
    await expect(page.locator('.tuile-pris-a5')).toHaveCount(0);
    await b2.getByRole('button', { name: '3 pts' }).click();
    const tuile = page.locator('.tuile-pris-a5');
    await expect(tuile).toHaveText('0 sur 3');
    await expect(b2.locator('.info-centre')).toHaveCount(0);
    expect((await tuile.boundingBox()).y + 10).toBeLessThan((await b2.boundingBox()).y);
    if (appli === 'android') {
      // Deux lignes : aucune ligne avec une seule case, et chaque ligne va jusqu'au bord.
      await expect(b2).toHaveClass(/reparti/);
      const lignes = await b2.evaluate((e) => { const r = {}; for (const c of e.children) if (c.offsetWidth > 0 && !c.classList.contains('saut-bandeau2')) (r[c.offsetTop] ??= []).push(c.offsetLeft + c.offsetWidth); return { lignes: Object.values(r), large: e.clientWidth }; });
      expect(lignes.lignes).toHaveLength(2);
      for (const l of lignes.lignes) { expect(l.length).toBeGreaterThan(1); expect(Math.max(...l)).toBeGreaterThan(lignes.large - 12); }
    }
    await page.screenshot({ path: info.outputPath(`empiles-${appli}.png`) });
    expect(erreurs).toEqual([]);
  });
}
