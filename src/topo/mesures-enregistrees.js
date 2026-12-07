// Mesures rapides enregistrées (0.416.0, demande n° 77) : une mesure de l'appli Mesure rapide gardée dans le projet sous
// « Mesure 1 », « Mesure 2 »… (nom et couleur modifiables). Visible seulement dans Mesure rapide et dans Exporter.
// Forme : projet.mesuresRapides = [{ id, nom, couleur, fermee, points: [{ nom, est, nord, altitude }] }] (m, MN95).

// Couleurs données à tour de rôle (la 1re = le violet de la Mesure rapide).
export const COULEURS_MESURES = ['#7c3aed', '#0891b2', '#16a34a', '#ea580c', '#db2777', '#4f46e5'];

/** Prochain nom libre : « Mesure N » avec N = le plus grand numéro déjà pris + 1 (« Mesure 1 » s'il n'y en a pas). */
export function prochainNomMesure(liste) {
  let max = 0;
  for (const m of liste ?? []) {
    const n = /^Mesure (\d+)$/.exec(String(m.nom ?? '').trim());
    if (n) max = Math.max(max, Number(n[1]));
  }
  return `Mesure ${max + 1}`;
}

/** Couleur donnée à la prochaine nouvelle mesure (à tour de rôle). */
export function couleurProchaineMesure(liste) {
  return COULEURS_MESURES[(liste ?? []).length % COULEURS_MESURES.length];
}

/**
 * Enregistre la mesure en cours : une nouvelle (id absent ou inconnu : nom et couleur suivants) ou celle qu'on modifie
 * (même id : nom et couleur gardés). Renvoie { liste (nouvelle liste), mesure } ou { erreur } (moins de 2 points).
 */
export function enregistrerMesure(liste, { id = null, points, fermee = true, nom = null, couleur = null }, nouvelId = () => `mr-${Date.now().toString(36)}`) {
  if (!Array.isArray(points) || points.length < 2) return { erreur: 'il faut au moins 2 points' };
  // 0.429.0 (n° 99) : l'arc d'un côté (point de passage) est gardé.
  const copie = points.map((p) => ({ nom: p.nom ?? '', est: p.est, nord: p.nord, altitude: p.altitude ?? null, ...(p.arc ? { arc: { est: p.arc.est, nord: p.arc.nord } } : {}) }));
  const avant = (liste ?? []).find((m) => m.id === id);
  if (avant) {
    const mesure = { ...avant, points: copie, fermee: Boolean(fermee) };
    return { liste: liste.map((m) => (m.id === id ? mesure : m)), mesure };
  }
  // 0.435.0 (n° 103) : nom et couleur choisis dans la fenêtre d'enregistrement (sinon les suivants).
  const mesure = { id: nouvelId(), nom: String(nom ?? '').trim() || prochainNomMesure(liste), couleur: /^#[0-9a-f]{6}$/i.test(String(couleur ?? '')) ? couleur : couleurProchaineMesure(liste), fermee: Boolean(fermee), points: copie };
  return { liste: [...(liste ?? []), mesure], mesure };
}
