// Mise à jour de l'APK (0.119.0 ; 0.119.3 : plus de fenêtre au démarrage, un bouton dans les réglages ⚙,
// sous la version de l'appli) : on lit sur GitHub la version du dernier APK publié (release
// « apk-derniere-version », dont le titre contient le numéro : « APK Android - dernière version
// (0.119.0, n° 412, main) »). Plus récente : un lien télécharge Topo.apk (dans le navigateur de la
// tablette), puis on touche « Installer » (Android le demande toujours).

export const ADRESSE_APK = 'https://github.com/MaxXx39/app-topo/releases/download/apk-derniere-version/Topo.apk';
// Appli Windows « Topo Tablette » (0.237.0 ; renommée en 0.277.0) : même principe, release « windows-derniere-version »,
// fichiers TopoTablette.exe et TopoTablette-<version>.exe (Topo.exe / Topo-<version>.exe y restent aussi, pour les
// tablettes qui ont encore l'ancienne appli : elles cherchent ces noms-là pour se mettre à jour).
export const ADRESSE_EXE = 'https://github.com/MaxXx39/app-topo/releases/download/windows-derniere-version/TopoTablette.exe';
// Appli Windows « Topo Bureau » (0.277.0, PC du bureau) : release « bureau-derniere-version », TopoBureau(-<version>).exe.
export const ADRESSE_EXE_BUREAU = 'https://github.com/MaxXx39/app-topo/releases/download/bureau-derniere-version/TopoBureau.exe';

// Versions de test (0.387.0, décision du 02.12) : chaque envoi sur la branche de travail fabrique « Topo Android Test »
// (release « apk-test », TopoTest.apk) et « Topo Tablette Windows Test » / « Topo Bureau Test » (release « windows-test »,
// TopoTabletteTest.exe, TopoBureauTest.exe). Elles s'installent à côté des vraies (données séparées) et cherchent
// leurs mises à jour dans ces releases-là. Les vraies (Topo.apk, TopoTablette.exe, TopoBureau.exe) ne suivent que main.
const RELEASES = 'https://api.github.com/repos/MaxXx39/app-topo/releases/tags/';
const TELECHARGEMENTS = 'https://github.com/MaxXx39/app-topo/releases/download/';
/** Vrai dans une version de test (fabriquée avec TOPO_TEST=1). */
export const EDITION_TEST = typeof __EDITION_TEST__ !== 'undefined' && __EDITION_TEST__ === true;
/** Numéro de fabrication GitHub de cette appli (0 en local) : départage deux versions de test au même numéro. */
export const NUMERO_FABRICATION = typeof __NUMERO_FABRICATION__ !== 'undefined' ? Number(__NUMERO_FABRICATION__) || 0 : 0;

/** Où chercher la mise à jour : release, nom du fichier (sans « -<version> » ni extension), lien fixe. */
export function sourceMiseAJour(programme, test = EDITION_TEST) {
  const sources = test
    ? { apk: ['apk-test', 'TopoTest', 'apk'], tablette: ['windows-test', 'TopoTabletteTest', 'exe'], bureau: ['windows-test', 'TopoBureauTest', 'exe'] }
    : { apk: ['apk-derniere-version', 'Topo', 'apk'], tablette: ['windows-derniere-version', 'TopoTablette', 'exe'], bureau: ['bureau-derniere-version', 'TopoBureau', 'exe'] };
  const [tag, prefixe, extension] = sources[programme];
  return { release: RELEASES + tag, prefixe, extension, fixe: `${TELECHARGEMENTS}${tag}/${prefixe}.${extension}` };
}

/** Numéro de fabrication « n° 412 » lu dans le titre de la release, ou null. */
export function fabricationDuTitre(titre) {
  const n = String(titre ?? '').match(/n°\s*(\d+)/)?.[1];
  return n ? Number(n) : null;
}

/**
 * Faut-il proposer la mise à jour ? Version plus récente ; dans une version de test, aussi la même version
 * fabriquée plus tard (plusieurs essais au même numéro).
 */
export function miseAJourDisponible(publie, version = (typeof __VERSION_APPLI__ !== 'undefined' ? __VERSION_APPLI__ : ''), numero = NUMERO_FABRICATION, test = EDITION_TEST) {
  if (!publie) return false;
  if (estPlusRecente(publie.version, version)) return true;
  return test && publie.version === version && publie.fabrication != null && numero > 0 && publie.fabrication > numero;
}

/** Numéro de version « 0.119.0 » trouvé dans le titre de la release, ou null. */
export function versionDuTitre(titre) {
  return String(titre ?? '').match(/\((\d+\.\d+(?:\.\d+)?)\s*[,)]/)?.[1] ?? null;
}

/** Vrai si la version "a" (« 0.119.0 ») est plus récente que "b" (chiffre par chiffre). */
export function estPlusRecente(a, b) {
  const pa = String(a ?? '').split('.').map(Number);
  const pb = String(b ?? '').split('.').map(Number);
  if (pa.some(Number.isNaN) || pb.some(Number.isNaN)) return false;
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const ecart = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (ecart !== 0) return ecart > 0;
  }
  return false;
}

/**
 * Version du dernier APK publié sur GitHub (« 0.119.0 »), ou null (pas de réseau, réponse
 * illisible : on ne dérange pas l'utilisateur pour ça). lire : fonction comme fetch (pour les tests).
 */
export async function versionPubliee(lire = fetch) {
  return (await apkPublie(lire))?.version ?? null;
}

/**
 * Dernier APK publié : { version, adresse } ou null. L'adresse est celle du fichier qui porte le numéro
 * (« Topo-0.174.1.apk », demande du 09.11), sinon le lien fixe « Topo.apk ».
 */
export async function apkPublie(lire = fetch, test = EDITION_TEST) {
  return publieSelon(lire, sourceMiseAJour('apk', test));
}

/** Dernier Topo Tablette publié : { version, adresse } ou null (« TopoTablette-0.277.0.exe », sinon le lien fixe « TopoTablette.exe »). */
export async function exePublie(lire = fetch, test = EDITION_TEST) {
  return publieSelon(lire, sourceMiseAJour('tablette', test));
}

/** Dernier Topo Bureau publié : { version, adresse } ou null (« TopoBureau-0.277.0.exe », sinon le lien fixe « TopoBureau.exe »). */
export async function exeBureauPublie(lire = fetch, test = EDITION_TEST) {
  return publieSelon(lire, sourceMiseAJour('bureau', test));
}

function publieSelon(lire, source) {
  return programmePublie(lire, source.release, source.prefixe, source.extension, source.fixe);
}

async function programmePublie(lire, adresseRelease, prefixe, extension, adresseFixe) {
  try {
    const controle = new AbortController();
    const minuterie = setTimeout(() => controle.abort(), 15000);
    const reponse = await lire(adresseRelease, { headers: { Accept: 'application/vnd.github+json' }, signal: controle.signal });
    clearTimeout(minuterie);
    if (!reponse.ok) return null;
    const release = await reponse.json();
    const version = versionDuTitre(release?.name);
    if (!version) return null;
    const nom = `${prefixe}-${version}.${extension}`;
    const fichier = (release?.assets ?? []).find((a) => a?.name === nom);
    return { version, fabrication: fabricationDuTitre(release?.name), adresse: fichier?.browser_download_url ?? adresseFixe };
  } catch {
    return null;
  }
}
