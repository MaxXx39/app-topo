// 0.487.0 (n° 157) : bandeau de Lever sur tablette : case du type (fenêtre de choix), textes sous les icônes,
// plan jusqu'au bandeau sous Windows, clavier K1 (Windows) / K2 (Android).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirType, choisirNature, rangerClavier } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

async function ouvrirLeve(page, appli, w, h, nature = 'chantier') {
  await page.setViewportSize({ width: w, height: h });
  await ouvrirTopo(page, { appli, mode: 'intermediaire', clavier: true });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator(`.tuile-appli[data-appli="${nature === 'stock' ? 'stock' : 'lever'}"]`).click(); // 0.492.0 : appli Stock
  await page.locator(`.bouton-nature[data-valeur="${nature}"]`).click();
  if (nature !== 'stock') await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click(); // 0.496.0 (n° 169)
  else {
    await page.locator('.fenetre-categorie-stock').getByRole('button', { name: 'Sans catégorie' }).click(); // 0.513.0 (n° 158)
    // Puis le nom du stock : attendre que sa fenêtre soit ouverte (elle vient juste après la catégorie).
    await rangerClavier(page);
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  }
  await rangerClavier(page);
  const f = page.locator('dialog[open]');
  if (await f.count()) await f.getByRole('button', { name: /OK|Valider|Enreg/ }).first().click();
  await page.waitForTimeout(500);
  if (nature === 'chantier') await choisirType(page); // 0.509.0 : pas de type au départ
}

test('Topo Tablette Windows : type dans le bandeau, plan jusqu\'au bandeau, clavier pleine largeur', async ({ page }) => {
  await ouvrirLeve(page, 'tablette-windows', 1113, 696);
  await expect(page.locator('.case-type-bandeau')).toBeVisible();
  await expect(page.locator('.chantier-leve .rangee-chantier').first()).toBeHidden();
  await expect(page.locator('.outil-a5', { hasText: 'Photo point' })).toBeVisible(); // 0.504.0 (5e maquette)
  await expect(page.locator('.outil-a5', { hasText: 'Retirer' })).toBeVisible(); // 0.504.0 (5e maquette)
  await expect(page.locator('.outil-a5', { hasText: 'Delta' })).toBeVisible(); // 0.504.0 (5e maquette)
  const plan = await page.locator('.panneau-plan').boundingBox();
  // 0.491.0 : la remarque est toujours dans le 2e bandeau : le plan descend jusqu'à lui.
  const bandeau = await page.locator('.bandeau-2').boundingBox();
  expect(bandeau.y - (plan.y + plan.height)).toBeLessThan(24);
  expect(bandeau.y - (plan.y + plan.height)).toBeGreaterThan(-2);
  await page.locator('.case-type-bandeau').click();
  await expect(page.locator('.fenetre-type-leve')).toBeVisible();
  await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await expect(page.locator('.fenetre-type-leve')).toHaveCount(0);
  await expect(page.locator('.case-type-bandeau')).toContainText('Chambre');
  await expect(page.locator('[data-champ="nom-point"]')).toHaveValue(/CH/);
  await page.locator('[data-champ="nom-point"]').click();
  const clavier = await page.locator('.clavier-topo').boundingBox();
  expect(clavier.width).toBeGreaterThan(1100);
});

test('Topo Android : levé Stock, touches du clavier plus hautes', async ({ page }) => {
  await ouvrirLeve(page, 'android', 800, 1280, 'stock');
  // 0.513.0 (n° 158) : un stock numéroté n'a plus de type de point (noms S1-C-1…) : Contour | Ligne | Point.
  await expect(page.locator('.case-type-bandeau:visible')).toHaveCount(0);
  await page.locator('[data-champ="nom-point"]:visible').click();
  const touche = await page.locator('.clavier-topo-lettres .clavier-topo-touche').first().boundingBox();
  expect(Math.round(touche.height)).toBe(62);
});

// 0.488.0 (n° 158, « un seul levé ») : fenêtre du type par catégorie, Point | Ligne réglé par le type, 2e bandeau blanc.
test('Topo Android : levé unique, type par catégorie, Ligne tout seul et 2e bandeau', async ({ page }) => {
  await ouvrirLeve(page, 'android', 800, 1280);
  await page.locator('.case-type-bandeau').click();
  await expect(page.locator('.fenetre-type-leve .nom-categorie-type b', { hasText: /^Terrain$/ })).toBeVisible();
  await expect(page.locator('.fenetre-type-leve .nom-categorie-type', { hasText: 'Réseau' })).toBeVisible();
  // Tout sur une page (pas de défilement) ; chaque type a sa couleur propre.
  const [hauteurTypes, visible] = await page.locator('.categories-type-leve').evaluate((e) => [e.scrollHeight, e.clientHeight]);
  expect(hauteurTypes).toBeLessThanOrEqual(visible + 1);
  const couleurs = await page.locator('.fenetre-type-leve .types-categorie .symbole-libelle').evaluateAll((l) => new Set(l.map((e) => e.style.color)).size);
  expect(couleurs).toBeGreaterThan(5);
  await page.locator('.fenetre-type-leve button', { hasText: 'Tuyau' }).click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  // Tuyau = ligne : la case passe sur « Ligne », le 2e bandeau montre Fin de ligne, la nature et Dessus | FE.
  await expect(page.locator('.case-role-a5 button.actif')).toHaveText('Ligne');
  // 0.518.0 (n° 169) : Point | Ligne est la 1re case du 2e bandeau ; la nature est à côté du type ; choix actif en jaune.
  await expect(page.locator('.bandeau-2 > .case-role-a5')).toBeVisible();
  await expect(page.locator('.groupe-type-bandeau .bouton-nature-a5')).toBeVisible();
  // 0.504.0 (n° 174, 5e maquette) : sur Android, le type est sur la 1re rangée du bandeau, l'ID point dessous.
  const [xType, xId] = [await page.locator('.groupe-type-bandeau').boundingBox(), await page.locator('.champ-id-point').boundingBox()];
  expect(xType.y + xType.height).toBeLessThanOrEqual(xId.y + 1);
  expect(await page.locator('.case-role-a5 button.actif').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(253, 230, 138)') // 0.524.0 : jaune pastel (2e bandeau plus discret);
  // Le nom du point tient en entier dans sa case.
  expect(await page.locator('[data-champ="nom-point"]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  // Tuyau levé sur le dessus sans Ø : la case du Ø est en rouge et le dit.
  await expect(page.locator('.bandeau-2 .champ-bandeau2.manque small')).toHaveText('Ø obligatoire');
  // 0.532.0 (n° 200) : bouton à deux choix : plus de titre visible, les deux choix l'un sur l'autre.
  await expect(page.locator('.bandeau-2 .case-bascule2 small', { hasText: 'Levé sur' })).toBeHidden();
  await expect(page.locator('.bandeau-2 .bascule-empilee[aria-label="Levé sur"] button')).toHaveText(['Dessus tuyau', 'FE']);
  expect(await page.locator('.bandeau-2 .bascule-bandeau2 button.actif').last().evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(253, 230, 138)');
  await expect(page.locator('.bandeau-2 .ligne-bandeau2 b')).toHaveText('L-EU-TUY-1');
  // 0.488.2 : plus de cadre « Ligne en cours » en haut ; ses actions s'ouvrent depuis la case du 2e bandeau.
  await expect(page.locator('.element-en-cours.role-ligne .corps-element')).toBeHidden();
  await page.locator('.bandeau-2 .ligne-bandeau2').click();
  await expect(page.locator('dialog[open]').getByRole('button', { name: /Nouvelle ligne/ })).toBeVisible();
  await expect(page.locator('dialog[open]').getByRole('button', { name: /Continuer une ligne/ })).toBeVisible();
  await page.locator('dialog[open]').getByRole('button', { name: 'Retour' }).click();
  const b2 = page.locator('.bandeau-2');
  await expect(b2).toBeVisible();
  await expect(b2.locator('.fin-ligne-bandeau2')).toBeVisible();
  await expect(b2.locator('.bouton-nature-a5')).toHaveCount(0);
  await expect(b2.locator('.bascule-bandeau2 button', { hasText: 'FE' })).toBeVisible();
  const fond = await b2.evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(fond).toBe('rgb(241, 242, 244)'); // 0.524.0 : à peine gris
  // Le 2e bandeau est juste au-dessus du bandeau du point.
  const haut = await b2.boundingBox();
  const bandeau = await page.locator('.b1-a5').boundingBox();
  expect(bandeau.y - (haut.y + haut.height)).toBeLessThan(12);
  expect(bandeau.y).toBeGreaterThan(haut.y);
  // Terrain naturel : point ; sur Android, le 2e bandeau ne garde que Point | Ligne et la remarque.
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Terrain naturel' }).click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await expect(page.locator('.case-role-a5 button.actif')).toHaveText('Point');
  await expect(page.locator('.bandeau-2 select')).toHaveCount(0);
  await expect(page.locator('[data-champ="nom-point"]')).toHaveValue(/TN/);
});
