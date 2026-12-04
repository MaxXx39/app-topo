// Gabarits de mise en page des PDF (0.378.0, demande du 01.12) : les réglages de la fenêtre « Mise en page » (cartouche,
// logos, Nord, barre d'échelle, titre, étiquettes) rangés sous un nom pour les remettre en un clic. Deux endroits :
// ce projet (`projet.gabaritsMiseEnPage`) ou tous les projets (listes partagées Drive, partie `gabaritsMiseEnPage`).
// Un gabarit : { id, nom, reglages }. Pour tous les projets, les logos ajoutés à la main (images) ne sont pas gardés
// (trop lourds pour Drive) ; les logos du fichier entreprise (ids : perrin, natalini…) oui.

const copie = (x) => JSON.parse(JSON.stringify(x ?? {}));

/** Gabarits de ce projet. */
export const gabaritsMiseEnPageDe = (projet) => (Array.isArray(projet?.gabaritsMiseEnPage) ? projet.gabaritsMiseEnPage : []);

/** Nouveau gabarit { id, nom, reglages } d'après les réglages donnés ; sansImages : retire les logos « image » (partage Drive). */
export function creerGabaritMiseEnPage(reglages, nom, { sansImages = false } = {}) {
  const r = copie(reglages);
  if (sansImages && Array.isArray(r.logos)) r.logos = r.logos.filter((l) => !String(l).startsWith('data:'));
  const propre = String(nom ?? '').trim().slice(0, 60) || 'Gabarit';
  return { id: `gmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, nom: propre, reglages: r };
}

/** Liste avec ce gabarit ajouté ; un gabarit du même nom (majuscules ignorées) est remplacé. */
export function ajouterGabaritMiseEnPage(liste, gabarit) {
  const n = gabarit.nom.toLowerCase();
  return [...(liste ?? []).filter((g) => g.nom.toLowerCase() !== n), gabarit];
}

/** Liste sans le gabarit d'id donné. */
export const retirerGabaritMiseEnPage = (liste, id) => (liste ?? []).filter((g) => g.id !== id);

/** Liste propre pour les listes partagées : seulement { id, nom, reglages (objet) }. */
export function nettoyerGabaritsMiseEnPage(liste) {
  return (Array.isArray(liste) ? liste : []).filter((g) => g && typeof g === 'object' && g.id && g.nom && g.reglages && typeof g.reglages === 'object')
    .map((g) => ({ id: String(g.id), nom: String(g.nom).slice(0, 60), reglages: g.reglages }));
}

/** Remplace la mise en page du projet par celle du gabarit (copie : le gabarit n'est jamais modifié ensuite). */
export function appliquerGabaritMiseEnPage(projet, gabarit) {
  projet.miseEnPage = copie(gabarit.reglages);
  return projet;
}
