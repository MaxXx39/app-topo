// Utilisateurs (0.377.0, demande du 30.11, décision : « simple, sans mot de passe ») : une liste de personnes, rangée dans
// les listes partagées (Drive, partie « utilisateurs ») et modifiée dans Matériel (Expert). À l'ouverture de l'appli, on
// choisit « continuer comme X » ou une autre personne (noté sur l'appareil : topo-appareil.utilisateur). L'Expert coche les
// dossiers de projets que chaque utilisateur voit : moins de dossiers, moins de fausses manips. Ce n'est PAS une sécurité
// (le mode Expert voit tout ; seul Drive peut vraiment bloquer un accès).
// Forme : [{ id, nom, dossiers: null (= tous) ou [id de dossier…] }].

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

/** Abréviation par défaut (demande du 01.12) : 2 premières lettres du nom + 1re lettre du prénom, en majuscules (GAUSSET Quentin = GAQ). */
export function abreviationPour(nom, prenom) {
  return (lettres(nom).slice(0, 2) + lettres(prenom).slice(0, 1)).slice(0, 5);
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
    const nom = String(u?.nom ?? '').trim().slice(0, 40);
    const prenom = String(u?.prenom ?? '').trim().slice(0, 40);
    const id = String(u?.id ?? '').trim();
    const cle = `${nom} ${prenom}`.trim().toLowerCase();
    if (!nom || !id || noms.has(cle)) continue;
    noms.add(cle);
    res.push({
      id, nom, prenom,
      abreviation: lettres(u?.abreviation).slice(0, 5),
      dossiers: Array.isArray(u.dossiers) ? [...new Set(u.dossiers.map(String))] : null,
      projets: Array.isArray(u.projets) ? [...new Set(u.projets.map(String))] : [],
    });
  }
  return res;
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
    if (!g.id || permis.has(g.id)) { res.push(g); continue; }
    const gardes = (g.projets ?? []).filter((p) => projets.has(p.id) || projets.has(p.cleDossier));
    if (gardes.length) res.push({ ...g, projets: gardes });
  }
  return res;
}
