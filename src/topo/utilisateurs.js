// Utilisateurs (0.377.0, demande du 30.11, décision : « simple, sans mot de passe ») : une liste de personnes, rangée dans
// les listes partagées (Drive, partie « utilisateurs ») et modifiée dans Matériel (Expert). À l'ouverture de l'appli, on
// choisit « continuer comme X » ou une autre personne (noté sur l'appareil : topo-appareil.utilisateur). L'Expert coche les
// dossiers de projets que chaque utilisateur voit : moins de dossiers, moins de fausses manips. Ce n'est PAS une sécurité
// (le mode Expert voit tout ; seul Drive peut vraiment bloquer un accès).
// Forme : [{ id, nom, dossiers: null (= tous) ou [id de dossier…] }].

/** Liste propre : noms non vides, sans doublon (majuscules ignorées) ; dossiers = null ou une liste d'ids. */
export function nettoyerUtilisateurs(liste) {
  const res = [];
  const noms = new Set();
  for (const u of Array.isArray(liste) ? liste : []) {
    const nom = String(u?.nom ?? '').trim().slice(0, 40);
    const id = String(u?.id ?? '').trim();
    if (!nom || !id || noms.has(nom.toLowerCase())) continue;
    noms.add(nom.toLowerCase());
    res.push({ id, nom, dossiers: Array.isArray(u.dossiers) ? [...new Set(u.dossiers.map(String))] : null });
  }
  return res;
}

/** L'utilisateur qui porte ce nom (majuscules ignorées), ou null. */
export function utilisateurNomme(liste, nom) {
  const n = String(nom ?? '').trim().toLowerCase();
  return n ? (liste ?? []).find((u) => u.nom.toLowerCase() === n) ?? null : null;
}

/**
 * Groupes de projets (regrouperParDossier) que voit cet utilisateur : tous si pas d'utilisateur, si ses dossiers ne sont
 * pas limités, ou si toutVoir (mode Expert). « Sans dossier » reste visible.
 */
export function groupesVisibles(groupes, utilisateur, toutVoir = false) {
  if (toutVoir || !utilisateur || !Array.isArray(utilisateur.dossiers)) return groupes;
  const permis = new Set(utilisateur.dossiers);
  return groupes.filter((g) => !g.id || permis.has(g.id));
}
