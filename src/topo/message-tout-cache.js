// 0.408.0 (demande n° 53) : après un appui long sur Points, Plan, Fond ou Surface, un message dit ce qui s'est passé
// (avant, seul le bouton pâlissait : on croyait ses points perdus).

const NOMS = { points: 'Tous les points', plan: 'Tous les plans', fond: 'Tout le fond', surfaces: 'Toutes les surfaces' };
const BOUTONS = { points: 'Points', plan: 'Plan', fond: 'Fond', surfaces: 'Surface' };

/** Texte du message : « Tous les points sont cachés · appui long sur Points pour les remontrer », ou « … remontrés ». */
export function messageToutCache(cle, montre) {
  const nom = NOMS[cle] ?? 'Tout';
  const bouton = BOUTONS[cle] ?? cle;
  const pluriel = nom !== 'Tout' && nom !== 'Tout le fond';
  const feminin = cle === 'surfaces';
  const accord = (m) => `${m}${feminin ? 'e' : ''}${pluriel ? 's' : ''}`;
  if (montre) return `${nom} ${pluriel ? 'sont' : 'est'} ${accord('remontré')}`;
  return `${nom} ${pluriel ? 'sont' : 'est'} ${accord('caché')} · appui long sur ${bouton} pour ${pluriel ? 'les' : 'le'} remontrer`;
}
