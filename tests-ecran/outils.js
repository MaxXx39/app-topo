// Outils communs des essais d'écran : ouvrir Topo comme Topo Web, Topo Android, Topo Tablette Windows ou Topo Bureau.
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';

// Pont Windows : le même fichier que celui glissé par TopoTablette.exe / TopoBureau.exe (windows/Topo/pont-windows.js).
const PONT_WINDOWS = readFileSync(new URL('../windows/Topo/pont-windows.js', import.meta.url), 'utf8');

/**
 * Ouvre Topo sur une page neuve. appli : 'web' (défaut), 'android', 'tablette-windows' ou 'bureau' ; mode : 'base',
 * 'intermediaire' (défaut) ou 'expert'. Rend la liste des erreurs de la page (à vérifier vide à la fin de l'essai).
 * clavier : 0.541.0 (n° 204) : le clavier de Topo prend toute la page sur tablette ; il est éteint (comme dans Réglages)
 * sauf pour les essais du clavier (clavier: true), sinon il cache les fenêtres que l'essai remplit.
 */
export async function ouvrirTopo(page, { appli = 'web', mode = 'intermediaire', clavier = false } = {}) {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  // Pas d'Internet pendant les essais (fonds swisstopo, Drive…) : l'appli doit tenir sans.
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort());
  await page.addInitScript(([m, c]) => localStorage.setItem('topo-reglages', JSON.stringify({ mode: m, clavierTopo: c })), [mode, clavier]);
  if (appli === 'android') {
    // Faux pont Android (comme l'APK) : juste ce qu'il faut pour que l'appli se croie dans Topo Android.
    await page.addInitScript(() => {
      window.AppliAndroid = {
        prendrePoint() {}, choisirRecepteur() {}, deconnecterRecepteur() {}, lireReglagesCorrections() { return '{}'; },
        enregistrerFichier() {}, versionApk() { return 'essai'; },
      };
    });
  } else if (appli === 'tablette-windows' || appli === 'bureau') {
    const depart = JSON.stringify({ bureau: appli === 'bureau', version: 'essai' });
    await page.addInitScript(({ code, depart: d }) => {
      // Faux WebView2 : les messages vers C# sont simplement gardés.
      window.__messagesWindows = [];
      window.chrome = { webview: { postMessage: (m) => window.__messagesWindows.push(m), addEventListener() {} } };
      // eslint-disable-next-line no-new-func
      new Function(code.replace('/*DEPART*/ {}', d))();
    }, { code: PONT_WINDOWS, depart });
  }
  await page.goto('./');
  await expect(page.locator('.tuile-appli').first()).toBeVisible();
  return erreurs;
}

/** Ouvre les Réglages depuis la page Applications et rend la ligne « Version de l'appli : … ». */
export async function ligneVersion(page) {
  await page.locator('.bouton-pied-applis', { hasText: 'Réglages' }).click();
  const ligne = page.locator('.version-reglages');
  await expect(ligne).toBeVisible();
  return ligne.textContent();
}

/** Clic comme une main : la souris va au point, s'y arrête, puis clique (sinon, appareil chargé, le dessin peut partir de travers). */
export async function cliquer(page, x, y) {
  await page.mouse.move(x, y, { steps: 4 });
  await page.waitForTimeout(120);
  await page.mouse.click(x, y);
  await page.waitForTimeout(120);
}

/** 0.508.0 : Topo Android : la liste des points du levé est repliée au départ ; ⌃ la montre (rien ailleurs). */
export async function montrerListePoints(page) {
  const monter = page.locator('.fleches-a5 [data-action="monterA5"]');
  if ((page.viewportSize()?.width ?? 1280) >= 900) return;
  await monter.waitFor({ state: 'visible', timeout: 5000 });
  if ((await monter.getAttribute('aria-disabled')) !== 'true') await monter.click();
  await page.locator('.points-leve-chantier:not(.repliee)').waitFor({ timeout: 5000 });
}

/** 0.509.0 : en arrivant dans Lever, aucun type n'est choisi : choisit le type « nom » dans la fenêtre des types. */
export async function choisirType(page, nom = 'Libre', nature = 'EU') {
  await page.locator('.case-type-bandeau').first().click();
  await page.locator('dialog.fenetre-type-leve[open] button', { hasText: nom }).first().click();
  await expect(page.locator('dialog.fenetre-type-leve[open]')).toHaveCount(0);
  await page.waitForTimeout(500); // le plan se remet à la hauteur des bandeaux
  if (nature) await choisirNature(page, nature);
}

/** 0.536.0 (n° 201 R5) : la nature revient vide à chaque type : on la choisit (la 1re de la liste si « nature » n'y est pas). */
export async function choisirNature(page, nature = 'EU') {
  await page.waitForTimeout(150); // le bandeau se redessine après le choix du type
  const vide = page.locator('.bouton-nature-a5.manque:visible');
  if (await vide.count()) {
    await vide.first().click();
    const cases = page.locator('.choix-natures-a5 button:visible');
    const voulue = cases.filter({ hasText: new RegExp(`^${nature}$`) });
    await ((await voulue.count()) ? voulue.first() : cases.first()).click();
    return;
  }
  // Panneau (téléphone) : les puces de nature.
  const puces = page.locator('.nat-chantier:visible');
  if ((await puces.count()) && !(await page.locator('.nat-chantier.actif:visible').count())) {
    const voulue = puces.filter({ hasText: new RegExp(`^${nature}$`) });
    await ((await voulue.count()) ? voulue.first() : puces.first()).click();
  }
}

/**
 * 0.519.0 (n° 186) : Lever, Expert : pose un tuyau sur le schéma de l'éditeur de chambre (ouvert par le bouton du
 * bandeau). accroche : numéro de la graduation (ronde : 0 = nord, 6 = est, 12 = sud, 18 = ouest) ; champs : valeurs à
 * taper ({ profondeur: '1.62', diametre: '250' }) ; sens : 'arrivee' ou 'sortie'. L'éditeur est refermé à la fin.
 */
export async function poserTuyauSurSchema(page, { accroche, sens = 'arrivee', champs = {}, fermer = true }) {
  const editeur = page.locator('dialog.fenetre-editeur-chambre');
  if (!(await editeur.count())) await page.locator('.bouton-editer-chambre').click();
  await editeur.locator(`[data-accroche="${accroche}"]`).dispatchEvent('click');
  if (sens !== 'arrivee') await editeur.locator(`[data-bascule="sens"][data-valeur="${sens}"]`).click();
  for (const [champ, valeur] of Object.entries(champs)) {
    const c = editeur.locator(`.panneau-editeur [data-champ="${champ}"]`).first();
    // 0.536.0 (n° 201 R36) : le Ø est une liste.
    if (await c.evaluate((e) => e.tagName === 'SELECT')) await c.selectOption(valeur);
    else await c.fill(valeur);
  }
  await editeur.locator('[data-action="enreg"]').click();
  await editeur.locator('[data-action="lever"]').waitFor();
  if (fermer) await editeur.locator('[data-action="fermer"]').click();
}

/** 0.538.0 (n° 201 R43) : après le 1er point, le plan montre 20 m : « Tout voir » remet tout le levé à l'écran. */
export async function toutVoir(page) {
  await page.locator('#plan [data-action="tout-voir"]').first().click();
  await page.locator('#plan [data-action="zoom-moins"]').first().click(); // marge : rien sous les boutons du plan
  await page.waitForTimeout(150);
}

/**
 * 0.539.0 (n° 203) : passage MN95 → écran du plan (nord en haut), lu dans la case des coordonnées en survolant deux
 * endroits du plan. Rend une fonction (est, nord) → { x, y } (pixels de la page).
 */
export async function versEcranPlan(page) {
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  const lire = async (x, y) => {
    await page.mouse.move(x, y);
    const t = await page.locator('#plan .plan-coordonnees').textContent();
    const m = /E (\d+\.\d+) · N (\d+\.\d+)/.exec(t);
    return { est: Number(m[1]), nord: Number(m[2]) };
  };
  const [xa, ya] = [cadre.x + cadre.width * 0.3, cadre.y + cadre.height * 0.3];
  const [xb, yb] = [cadre.x + cadre.width * 0.6, cadre.y + cadre.height * 0.6];
  const a = await lire(xa, ya);
  const b = await lire(xb, yb);
  return (est, nord) => ({ x: xa + ((est - a.est) / (b.est - a.est)) * (xb - xa), y: ya + ((nord - a.nord) / (b.nord - a.nord)) * (yb - ya) });
}

/** 0.539.0 : centre à l'écran du point nommé « nom » sur le plan (la forme la plus proche de son nom), ou null. */
export async function centrePoint(page, nom) {
  return page.evaluate((nom) => {
    const t = [...document.querySelectorAll('#plan svg text')].find((e) => e.textContent.trim() === nom);
    if (!t) return null;
    const r = t.getBoundingClientRect();
    const formes = [...document.querySelectorAll('#plan svg circle, #plan svg rect, #plan svg path.ouvrage-reseau, #plan svg use')]
      .map((e) => e.getBoundingClientRect()).filter((b) => b.width > 3 && b.width < 60);
    let meilleur = null, d = 1e9;
    for (const b of formes) { const cx = b.x + b.width / 2, cy = b.y + b.height / 2; const dd = Math.hypot(cx - r.x, cy - (r.y + r.height)); if (dd < d) { d = dd; meilleur = { x: cx, y: cy }; } }
    return meilleur;
  }, nom);
}

/** 0.541.0 (n° 204) : range le clavier de Topo s'il est ouvert (✕ : garde ce qui est tapé). */
export async function rangerClavier(page) {
  await page.waitForTimeout(150);
  const fermer = page.locator('.clavier-topo-fermer');
  if (await fermer.isVisible()) await fermer.click();
}
