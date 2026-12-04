// Utilisateurs (0.377.0, demande du 30.11, décision : « simple, sans mot de passe ») : une liste de personnes, rangée dans
// les listes partagées (Drive, partie « utilisateurs ») et modifiée dans Matériel (Expert). À l'ouverture de l'appli, on
// choisit « continuer comme X » ou une autre personne (noté sur l'appareil : topo-appareil.utilisateur). L'Expert coche les
// dossiers de projets que chaque utilisateur voit : moins de dossiers, moins de fausses manips. Ce n'est PAS une sécurité
// (le mode Expert voit tout ; seul Drive peut vraiment bloquer un accès).
// Forme : [{ id, nom, dossiers: null (= tous) ou [id de dossier…] }].

// 0.385.0 (demande du 02.12) : un utilisateur « Invité » toujours là dès qu'il y a une liste : 1er de la liste (sous le
// dernier choisi), en italique et discret. Ses projets visibles se règlent dans Matériel comme les autres (au départ :
// tous) ; il ne se renomme pas et ne se retire pas.
export const ID_INVITE = 'invite';
export const NOM_INVITE = 'Invité';
/** Vrai pour l'utilisateur « Invité ». */
export const estInvite = (u) => u?.id === ID_INVITE;

/** Sans accents ni espaces, en majuscules (pour fabriquer une abréviation). */
function lettres(texte) {
  return String(texte ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z]/g, '').toUpperCase();
}

/** Sépare « BORGES CORREIA Manuel Mario » en { nom: 'BORGES CORREIA', prenom: 'Manuel Mario' } : le nom = les mots tout en majuscules du début. */
export function separerNomPrenom(texte) {
  const mots = String(texte ?? '').trim().split(/\s+/).filter(Boolean);
  let i = 0;
  while (i < mots.length - 1 && mots[i] === mots[i].toUpperCase() && /[A-ZÀ-Ý]/.test(mots[i])) i++;
  if (i === 0) i = Math.min(1, mots.length); // aucun mot en majuscules : le 1er mot est le nom
  return { nom: mots.slice(0, i).join(' '), prenom: mots.slice(i).join(' ') };
}

/**
 * Abréviation par défaut (0.407.0, demandes n° 37 et 43, réponse du 03.12 : « c'est bien MGO ») : 1re lettre du prénom +
 * 2 premières lettres du nom, en majuscules (GOYARD Maxime = MGO). Sans prénom : les 3 premières lettres du nom.
 */
export function abreviationPour(nom, prenom) {
  const p = lettres(prenom).slice(0, 1);
  return (p ? p + lettres(nom).slice(0, 2) : lettres(nom).slice(0, 3)).slice(0, 5);
}

/** Ancienne règle (0.378.0 → 0.406.0) : 2 lettres du nom + 1 du prénom (GOYARD Maxime = GOM). Sert à mettre la liste à jour. */
export function ancienneAbreviation(nom, prenom) {
  return (lettres(nom).slice(0, 2) + lettres(prenom).slice(0, 1)).slice(0, 5);
}

/**
 * Liste mise à la nouvelle règle (0.407.0) : une abréviation vide ou faite avec l'ancienne règle devient MGO ; celles tapées
 * à la main (autres) ne changent pas, l'Invité garde INV. Renvoie { liste, changes } (nombre d'abréviations changées).
 */
export function abreviationsALaNouvelleRegle(liste) {
  let changes = 0;
  const res = (liste ?? []).map((u) => {
    if (!u || estInvite(u)) return u;
    const nouvelle = abreviationPour(u.nom, u.prenom);
    const actuelle = lettres(u.abreviation);
    if (actuelle === nouvelle || (actuelle && actuelle !== ancienneAbreviation(u.nom, u.prenom))) return u;
    changes++;
    return { ...u, abreviation: nouvelle };
  });
  return { liste: res, changes };
}

/** « NOM Prénom » d'un utilisateur (l'ancien format n'a que `nom`). */
export function nomComplet(u) {
  return [u?.nom, u?.prenom].filter(Boolean).join(' ');
}

/** Abréviations utilisées par plusieurs personnes : { DES: ['DE MATOS Stephan', …] } (pour avertir). */
export function abreviationsEnDouble(liste) {
  const parAbrev = new Map();
  for (const u of liste ?? []) {
    if (!u.abreviation) continue;
    parAbrev.set(u.abreviation, [...(parAbrev.get(u.abreviation) ?? []), nomComplet(u)]);
  }
  return Object.fromEntries([...parAbrev].filter(([, noms]) => noms.length > 1));
}

/**
 * Liste propre : noms non vides, sans doublon (majuscules ignorées), `prenom`, `abreviation` en majuscules, dossiers =
 * null (tous) ou une liste d'ids, projets = ids de projets visibles en plus des dossiers.
 */
export function nettoyerUtilisateurs(liste) {
  const res = [];
  const noms = new Set();
  for (const u of Array.isArray(liste) ? liste : []) {
    const id = String(u?.id ?? '').trim();
    const invite = id === ID_INVITE;
    const nom = invite ? NOM_INVITE : String(u?.nom ?? '').trim().slice(0, 40);
    const prenom = invite ? '' : String(u?.prenom ?? '').trim().slice(0, 40);
    const cle = `${nom} ${prenom}`.trim().toLowerCase();
    if (!nom || !id || noms.has(cle)) continue;
    noms.add(cle);
    res.push({
      id, nom, prenom,
      abreviation: invite ? 'INV' : lettres(u?.abreviation).slice(0, 5),
      dossiers: Array.isArray(u.dossiers) ? [...new Set(u.dossiers.map(String))] : null,
      projets: Array.isArray(u.projets) ? [...new Set(u.projets.map(String))] : [],
      // 0.384.0 : « Sans dossier » visible ou non (les anciennes listes n'ont pas ce champ : visible, comme avant).
      sansDossier: u?.sansDossier !== false,
    });
  }
  // L'invité n'existe qu'avec une vraie liste ; il est ajouté (voit tout) s'il manque.
  if (!res.some((u) => !estInvite(u))) return [];
  if (!res.some(estInvite)) res.push({ id: ID_INVITE, nom: NOM_INVITE, prenom: '', abreviation: 'INV', dossiers: null, projets: [], sansDossier: true });
  return res;
}

/**
 * Ajoute une personne (0.415.0, demande n° 73 : tuile « Nouvel utilisateur » avec nom et prénom, dans Matériel et dans
 * « Qui utilise Topo ? », Expert). Renvoie { liste, utilisateur } ou { erreur } (nom vide, déjà dans la liste).
 * L'abréviation suit la règle du 03.12 (GOYARD Maxime = MGO).
 */
export function ajouterUtilisateur(liste, nom, prenom, id = `util-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`) {
  const n = String(nom ?? '').trim().toUpperCase().slice(0, 40);
  const p = String(prenom ?? '').trim().slice(0, 40);
  if (!n) return { erreur: 'Tapez au moins le nom.' };
  const complet = nomComplet({ nom: n, prenom: p });
  if ((liste ?? []).some((x) => nomComplet(x).toLowerCase() === complet.toLowerCase())) return { erreur: `« ${complet} » existe déjà.` };
  const utilisateur = { id, nom: n, prenom: p, abreviation: abreviationPour(n, p), dossiers: null, projets: [] };
  return { liste: [...(liste ?? []), utilisateur], utilisateur };
}

/** L'utilisateur qui porte ce nom (majuscules ignorées), ou null. */
export function utilisateurNomme(liste, nom) {
  const n = String(nom ?? '').trim().toLowerCase();
  return n ? (liste ?? []).find((u) => nomComplet(u).toLowerCase() === n || u.nom.toLowerCase() === n) ?? null : null;
}

/**
 * Groupes de projets (regrouperParDossier) que voit cet utilisateur : tous si pas d'utilisateur, si ses dossiers ne sont
 * pas limités, ou si toutVoir (mode Expert). « Sans dossier » reste visible. Un projet coché à part (`projets`) reste
 * visible même si son dossier ne l'est pas : le dossier ne montre alors que ces projets.
 */
export function groupesVisibles(groupes, utilisateur, toutVoir = false) {
  if (toutVoir || !utilisateur || !Array.isArray(utilisateur.dossiers)) return groupes;
  const permis = new Set(utilisateur.dossiers);
  const projets = new Set(utilisateur.projets ?? []);
  const res = [];
  for (const g of groupes) {
    if (g.id ? permis.has(g.id) : utilisateur.sansDossier !== false) { res.push(g); continue; }
    const gardes = (g.projets ?? []).filter((p) => projets.has(p.id) || projets.has(p.cleDossier));
    if (gardes.length) res.push({ ...g, projets: gardes });
  }
  return res;
}

/** Utilisateurs rangés par ordre alphabétique : nom de famille, puis prénom (demande du 01.12). */
export function utilisateursTries(liste) {
  const cmp = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), 'fr', { sensitivity: 'base', numeric: true });
  // 0.385.0 : l'invité toujours en premier, puis l'ordre alphabétique.
  return [...(liste ?? [])].sort((a, b) => Number(estInvite(b)) - Number(estInvite(a)) || cmp(a.nom, b.nom) || cmp(a.prenom, b.prenom));
}

// --- Fenêtre de démarrage (0.402.0, demande n° 40 du 02.12) : les 3 derniers utilisateurs de l'appareil en haut (le dernier
// en jaune), une recherche par 1 à 3 lettres (nom, prénom ou abréviation), puis l'Invité et l'ordre alphabétique.

/** Liste des derniers noms choisis sur l'appareil (le plus récent d'abord, sans doublon, 3 au plus) après le choix de nom. */
export function ajouterRecent(recents, nom, max = 3) {
  const n = String(nom ?? '').trim();
  const autres = (recents ?? []).filter((r) => String(r).trim().toLowerCase() !== n.toLowerCase());
  return (n ? [n, ...autres] : autres).slice(0, max);
}

/**
 * Ordre de la fenêtre : { derniers: [u…] (3 au plus, le 1er = le dernier utilisé), autres: [u…] (Invité puis ordre
 * alphabétique, sans ceux déjà en haut) }. recents : noms (le plus récent d'abord) ; actuel : l'utilisateur de l'appareil,
 * toujours en tête s'il est dans la liste. L'Invité n'est jamais dans les « derniers ».
 */
export function ordreDemarrage(liste, recents, actuel = null) {
  const derniers = [];
  const ajouter = (u) => { if (u && !estInvite(u) && !derniers.includes(u) && derniers.length < 3) derniers.push(u); };
  ajouter(actuel);
  for (const nom of recents ?? []) ajouter(utilisateurNomme(liste, nom));
  return { derniers, autres: utilisateursTries((liste ?? []).filter((u) => !derniers.includes(u))) };
}

/** Sans accents, en minuscules (pour chercher). */
const simple = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Utilisateurs dont le nom, le prénom ou l'abréviation contient les lettres tapées (majuscules et accents ignorés ;
 * « ga » trouve GAUSSET et GARCIA). Rangés : ceux dont un mot commence par les lettres d'abord, puis l'ordre
 * alphabétique. Texte vide : toute la liste triée.
 */
export function chercherUtilisateurs(liste, texte) {
  const t = simple(texte).trim();
  const tries = utilisateursTries(liste);
  if (!t) return tries;
  const mots = (u) => simple(`${u.nom} ${u.prenom ?? ''} ${u.abreviation ?? ''}`);
  const debut = (u) => mots(u).split(/[\s-]+/).some((m) => m.startsWith(t)) || simple(nomComplet(u)).startsWith(t);
  const trouves = tries.filter((u) => mots(u).includes(t));
  return [...trouves.filter(debut), ...trouves.filter((u) => !debut(u))];
}

// --- Fenêtre « Projets visibles » (0.384.0, demande du 01.12) ---
// On coche tout, rien, un dossier entier ou des projets un par un. groupes = [{ id (dossier, '' = Sans dossier), nom,
// projets: [{ id, nom }] }]. Un dossier coché en entier = ses projets d'aujourd'hui ET de demain ; décocher un de ses
// projets le rend « en partie » (ses autres projets restent cochés un par un, les futurs ne sont plus ajoutés).

/** Le dossier (id, '' = Sans dossier) est-il coché en entier pour cet utilisateur ? */
function dossierEntier(u, id) {
  if (!Array.isArray(u.dossiers)) return true;
  return id ? u.dossiers.includes(id) : u.sansDossier !== false;
}

/**
 * État des cases : { tout: bool, dossiers: { [id]: 'tout' | 'partiel' | 'rien' }, projets: Set des ids de projets cochés }.
 */
export function etatProjetsVisibles(u, groupes) {
  const dossiers = {};
  const projets = new Set();
  const seuls = new Set(u?.projets ?? []);
  for (const g of groupes ?? []) {
    const entier = dossierEntier(u ?? {}, g.id);
    const coches = (g.projets ?? []).filter((p) => entier || seuls.has(p.id));
    for (const p of coches) projets.add(p.id);
    dossiers[g.id] = entier ? 'tout' : coches.length ? 'partiel' : 'rien';
  }
  return { tout: !Array.isArray(u?.dossiers), dossiers, projets };
}

/** Passe un utilisateur « Tous » (dossiers null) en liste explicite : tous les dossiers cochés. */
function explicite(u, groupes) {
  if (Array.isArray(u.dossiers)) return { ...u, projets: [...(u.projets ?? [])] };
  return { ...u, dossiers: (groupes ?? []).map((g) => g.id).filter(Boolean), sansDossier: true, projets: [...(u.projets ?? [])] };
}

/** Case « Tout » : tout voir (null) ou rien. Renvoie l'utilisateur modifié. */
export function cocherTout(u, coche) {
  return coche ? { ...u, dossiers: null, projets: [], sansDossier: true } : { ...u, dossiers: [], projets: [], sansDossier: false };
}

/** Case d'un dossier entier (id '' = Sans dossier). Renvoie l'utilisateur modifié. */
export function cocherDossier(u, groupes, id, coche) {
  const v = explicite(u, groupes);
  const g = (groupes ?? []).find((x) => x.id === id);
  const ids = new Set((g?.projets ?? []).map((p) => p.id));
  v.projets = v.projets.filter((p) => !ids.has(p)); // le dossier entier remplace les cases une par une
  if (id) v.dossiers = coche ? [...new Set([...v.dossiers, id])] : v.dossiers.filter((d) => d !== id);
  else v.sansDossier = coche;
  return v;
}

/** Case d'un projet (dans le dossier `idDossier`). Tous les projets du dossier cochés = le dossier entier. */
export function cocherProjet(u, groupes, idDossier, idProjet, coche) {
  const g = (groupes ?? []).find((x) => x.id === idDossier);
  const ids = (g?.projets ?? []).map((p) => p.id);
  let v = explicite(u, groupes);
  if (dossierEntier(v, idDossier)) { // dossier entier défait : ses projets passent un par un
    v = cocherDossier(v, groupes, idDossier, false);
    v.projets = [...new Set([...v.projets, ...ids])];
  }
  v.projets = coche ? [...new Set([...v.projets, idProjet])] : v.projets.filter((p) => p !== idProjet);
  if (ids.length && ids.every((p) => v.projets.includes(p))) v = cocherDossier(v, groupes, idDossier, true);
  return v;
}

/** Résumé court pour le tableau : « Tous », « Aucun », « 2 dossiers · 3 projets ». */
export function resumeProjetsVisibles(u) {
  if (!Array.isArray(u?.dossiers)) return 'Tous';
  const d = u.dossiers.length + (u.sansDossier !== false ? 1 : 0);
  const p = (u.projets ?? []).length;
  if (!d && !p) return 'Aucun';
  return [d ? `${d} dossier${d > 1 ? 's' : ''}` : '', p ? `${p} projet${p > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
}

/**
 * 0.419.0 (demande n° 94) : vrai si l'appareil qui a la main (verrou { utilisateur }) est utilisé par la même personne
 * que cet appareil (nom de « Qui utilise Topo ? », majuscules ignorées). Jamais pour l'Invité ni sans nom.
 * Elle peut alors prendre la main sans code et sans mode Expert (l'autre appareil passe en lecture seule).
 */
export function memeUtilisateur(verrou, utilisateur) {
  const net = (t) => String(t ?? '').trim().toLowerCase();
  const a = net(verrou?.utilisateur), b = net(utilisateur);
  return a !== '' && a === b && a !== net(NOM_INVITE);
}
