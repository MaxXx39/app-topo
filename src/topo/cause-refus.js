// 0.408.0 (demande n° 50) : la vraie cause d'un point GNSS refusé, en mots de chantier, au lieu de toujours
// « il faut le RTK fixe et l'inclinaison prête ». Règle de prise de point inchangée : FIXE (qualité 4) et inclinaison prête.

/**
 * Cause du refus d'après l'état du récepteur ({ connecte, recu, position, qualite, inclinaisonPrete }).
 * Renvoie un texte court (« récepteur pas en FIXE », « inclinaison pas prête », les deux) ou null si le point serait pris.
 */
export function causeRefusGnss(etat) {
  if (!etat?.connecte) return 'récepteur non connecté';
  if (!etat.recu || !etat.position) return 'en attente de la position du récepteur';
  const causes = [];
  if (etat.qualite !== 4) causes.push('récepteur pas en FIXE');
  if (!etat.inclinaisonPrete) causes.push('inclinaison pas prête');
  return causes.length ? causes.join(' et ') : null;
}

/** Texte court sous un bouton grisé : « pas en FIXE », « incl. pas prête » ou « pas en FIXE + incl. ». */
export function causeCourteRefusGnss(etat) {
  if (!etat?.connecte || !etat.recu || !etat.position) return 'pas de position';
  const fixe = etat.qualite === 4, incl = Boolean(etat.inclinaisonPrete);
  if (!fixe && !incl) return 'pas en FIXE + incl.';
  if (!fixe) return 'pas en FIXE';
  return incl ? '' : 'incl. pas prête';
}
