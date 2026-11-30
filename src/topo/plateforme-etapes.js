// Étapes des plateformes (0.374.0, demande du 30.11) : l'utilisateur crée des étapes (ex. « Terrassement général »,
// « Fond de fouille ») et range ses plateformes dedans ; il en règle l'ordre. Rangement seulement : l'ordre de calcul
// des talus reste celui de « posée sur » (topo/plateforme.js, ordreDesEtapes).
// Rangé dans le projet : projet.etapesPlateformes [{ id, nom }] (dans l'ordre) ; plateforme.etapeId.

/** Ajoute une étape à la fin et la renvoie. id : identifiant neuf (donné par l'appelant). */
export function ajouterEtape(projet, id, nom) {
  projet.etapesPlateformes ??= [];
  const etape = { id, nom: String(nom ?? '').trim() || `Étape ${projet.etapesPlateformes.length + 1}` };
  projet.etapesPlateformes.push(etape);
  return etape;
}

/** Monte (sens = −1) ou descend (sens = +1) une étape d'un cran. Vrai si elle a bougé. */
export function deplacerEtape(projet, id, sens) {
  const liste = projet.etapesPlateformes ?? [];
  const i = liste.findIndex((e) => e.id === id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= liste.length) return false;
  [liste[i], liste[j]] = [liste[j], liste[i]];
  return true;
}

/** Retire une étape ; ses plateformes n'ont plus d'étape (elles ne sont pas effacées). */
export function retirerEtape(projet, id) {
  projet.etapesPlateformes = (projet.etapesPlateformes ?? []).filter((e) => e.id !== id);
  for (const p of projet.plateformes ?? []) if (p.etapeId === id) delete p.etapeId;
}

/** Étape d'une plateforme (ou null si elle n'en a pas, ou si son étape a été retirée). */
export function etapeDe(projet, plateforme) {
  return (projet.etapesPlateformes ?? []).find((e) => e.id === plateforme?.etapeId) ?? null;
}

/** Étape d'une unité (plateforme seule ou groupe) : celle du premier membre qui en a une. */
export function etapeDeUnite(projet, unite) {
  for (const p of unite?.membres ?? []) {
    const e = etapeDe(projet, p);
    if (e) return e;
  }
  return null;
}

/**
 * Plateformes rangées : [{ etape (ou null = « Sans étape »), plateformes }] dans l'ordre des étapes, « Sans étape » à
 * la fin ; une étape vide est gardée (on la voit pour y ranger des plateformes).
 */
export function plateformesParEtape(projet) {
  const plateformes = projet.plateformes ?? [];
  const res = (projet.etapesPlateformes ?? []).map((etape) => ({ etape, plateformes: plateformes.filter((p) => p.etapeId === etape.id) }));
  const sans = plateformes.filter((p) => !etapeDe(projet, p));
  if (sans.length) res.push({ etape: null, plateformes: sans });
  return res;
}
