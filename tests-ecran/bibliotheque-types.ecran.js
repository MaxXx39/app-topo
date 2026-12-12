// 0.512.0 (n° 183) : bibliothèque des types sur une seule page (style de la « Fiche des types »), ouverte par la roue ⚙
// d'une catégorie (Expert) : valeurs des listes, couleurs des natures, nouvelle liste, types modifiés / ajoutés / retirés.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirNature } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

for (const [nom, largeur, hauteur] of [['Topo Android 600', 600, 960], ['Topo Android 800', 800, 1280]]) {
  test(`n° 183 : bibliothèque des types sur une page (${nom}, Expert)`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await page.locator('.bouton-nature[data-valeur="chantier"]').click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    const bib = page.locator('.bibliotheque-types');
    const taper = async (texte) => {
      const f = page.locator('dialog[open]').last();
      await f.locator('input[data-champ="texte"]').fill(texte);
      await f.locator('button[data-cle="ok"]').click();
    };
    // La roue de « Réseau » : une seule page avec les 6 catégories, ouverte à Réseau.
    await page.locator('.case-type-bandeau').click();
    await page.locator('.roue-categorie-type[data-categorie-type="reseau"]').click();
    await expect(bib.locator('h2')).toHaveText('Bibliothèque des types');
    await expect(bib.locator('.categorie-bib h3')).toHaveText(['Terrain', 'Réseau', 'Route, bordure', 'Bâtiment, mur', 'Végétation', 'Divers / géomètre']);
    await expect(bib.locator('[data-categorie-bib="reseau"] h3')).toBeInViewport();
    const reseau = bib.locator('[data-categorie-bib="reseau"]');
    // Rien ne dépasse à droite.
    expect(await bib.locator('.corps-bib').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    // Ø : valeurs tapées séparées par des virgules ; une valeur illisible est refusée et dite.
    const diam = reseau.locator('[data-valeurs-liste="diametre"]');
    await expect(diam).toHaveValue(/1000/);
    await diam.fill('abc, 200');
    await diam.press('Tab');
    await expect(bib.locator('.message-bib')).toContainText('Ø illisible');
    await reseau.locator('[data-valeurs-liste="diametre"]').fill('110, 160, 200, 315');
    await reseau.locator('[data-valeurs-liste="diametre"]').press('Tab');
    await expect(bib.locator('.message-bib')).toContainText('Liste enregistrée');
    // Natures : une ajoutée, elle reçoit une couleur.
    const natures = reseau.locator('[data-valeurs-liste="nature"]');
    await natures.fill(`${await natures.inputValue()}, Fibre`);
    await natures.press('Tab');
    await expect(reseau.locator('[data-couleur-nature="Fibre"]')).toHaveCount(1);
    await reseau.locator('[data-couleur-nature="EU"]').fill('#ff0000');
    await expect(reseau.locator('[data-couleur-nature="EU"]')).toHaveValue('#ff0000');
    // Un type à nature : « selon Nature » à la place de la couleur.
    await expect(reseau.locator('[data-type-bib="CAP"] .selon-bib')).toHaveText('selon Nature');
    // Routes : nouvelle liste « État » (Bon, Usé), cochée dans Bordures.
    const routes = bib.locator('[data-categorie-bib="routes"]');
    await routes.locator('[data-plus-liste="routes"]').click();
    await taper('État');
    await routes.locator('[data-valeurs-liste="perso:État"]').fill('Bon, Usé');
    await routes.locator('[data-valeurs-liste="perso:État"]').press('Tab');
    await routes.locator('[data-type-bib="BORD"] [data-case-type="perso:État"]').check();
    await expect(bib.locator('.message-bib')).toContainText('BORD enregistré');
    await expect(routes.locator('[data-type-bib="BORD"] [data-case-type="perso:État"]')).toBeChecked();
    // Bordures : « Levé sur » FE / Arrière.
    await expect(routes.locator('[data-type-bib="BORD"] [data-mode-type]:checked')).toHaveCount(2);
    // Terrain : un type ajouté, renommé, puis retiré.
    const terrain = bib.locator('[data-categorie-bib="terrain"]');
    await terrain.locator('[data-plus-type="terrain"]').click();
    await taper('Talus');
    await expect(terrain.locator('[data-type-bib="TA"]')).toHaveCount(1);
    await terrain.locator('[data-type-bib="TA"] [data-champ-type="nom"]').fill('Talus milieu');
    await terrain.locator('[data-type-bib="TA"] [data-champ-type="nom"]').press('Tab');
    await terrain.locator('[data-type-bib="TA"] [data-champ-type="ligne"]').selectOption('ligne');
    await expect(terrain.locator('[data-type-bib="TA"] [data-champ-type="nom"]')).toHaveValue('Talus milieu');
    await expect(terrain.locator('[data-type-bib="TA"] [data-champ-type="ligne"]')).toHaveValue('ligne');
    await bib.locator('[data-fermer]').click();
    await expect(page.locator('body')).not.toHaveClass(/clavier-ouvert/);
    // Dans Lever : Bordures demande « État » ; Tuyau propose 110 et plus 1000.
    await page.locator('.case-type-bandeau').click();
    await page.locator('.fenetre-type-leve button', { hasText: 'Bordures' }).first().click();
    await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
    const b2 = page.locator('.bandeau-2');
    await expect(b2.locator('select[data-chantier="autre:État"] option')).toHaveText(['—', 'Bon', 'Usé']);
    await page.locator('.case-type-bandeau').click();
    await expect(page.locator('.fenetre-type-leve')).toContainText('Talus milieu');
    await page.locator('.fenetre-type-leve button', { hasText: 'Tuyau' }).first().click();
    await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
    const diametres = await b2.locator('select[data-chantier="diametre"] option').allTextContents();
    expect(diametres).toContain('110');
    expect(diametres).not.toContain('1000');
    // Retirer le type et la liste.
    await page.locator('.case-type-bandeau').click();
    await page.locator('.roue-categorie-type[data-categorie-type="terrain"]').click();
    await bib.locator('[data-retirer-type="TA"]').click();
    await page.locator('dialog[open]').last().getByRole('button', { name: 'Retirer le type' }).click();
    await expect(bib.locator('[data-type-bib="TA"]')).toHaveCount(0);
    await bib.locator('[data-retirer-liste="État"]').click();
    await page.locator('dialog[open]').last().getByRole('button', { name: 'Supprimer la liste' }).click();
    await expect(bib.locator('[data-valeurs-liste="perso:État"]')).toHaveCount(0);
    await expect(bib.locator('[data-type-bib="BORD"] [data-case-type="perso:État"]')).toHaveCount(0);
    expect(erreurs).toEqual([]);
  });
}
