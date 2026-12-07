// Plans de chantier, style d'une cote (0.454.0, demande n° 129, maquette A) : deux questions simples, « où va la valeur ? »
// et « quel cadre ? », traduites dans les réglages déjà rangés dans les cotes (rien ne change dans les fichiers) :
//  - cotePos : 'dessus' | 'dessous' (valeur collée à la ligne, d'un côté ou de l'autre) ;
//  - styleCote : 'dessus' (sans cadre), 'dessus-cadre', 'sur' (sur la ligne), 'coupee' (ligne coupée sous le texte) ;
//  - nu : vrai = valeur sans cadre ni fond (utilisé avec 'sur') ; arrondi : 'carre' | 'peu' | 'normal' (coins du cadre).

/** Places de la valeur, dans l'ordre des tuiles. */
export const PLACES_COTE = [['dessus', 'Au-dessus'], ['dessous', 'En dessous'], ['sur', 'Sur la ligne'], ['coupee', 'Ligne coupée']];
/** Cadres de la valeur, dans l'ordre des tuiles. */
export const CADRES_COTE = [['aucun', 'Aucun'], ['carre', 'Carré'], ['arrondi', 'Arrondi']];

/** Lit { place, cadre } d'une cote { cotePos, styleCote, nu, arrondi } (valeurs absentes = celles de départ). */
export function lireStyleCote(c = {}) {
  const style = c.styleCote ?? 'dessus';
  const place = style === 'sur' || style === 'coupee' ? style : c.cotePos === 'dessous' ? 'dessous' : 'dessus';
  let cadre;
  if (place === 'coupee') cadre = 'aucun'; // la ligne est coupée : fond blanc sans bord, pas de cadre
  else if (place === 'sur' ? c.nu : style === 'dessus') cadre = 'aucun';
  else cadre = c.arrondi === 'carre' ? 'carre' : 'arrondi';
  return { place, cadre };
}

/**
 * Nouveaux réglages { cotePos, styleCote, nu, arrondi } d'une cote c quand on choisit une place et / ou un cadre
 * (choix = { place?, cadre? } ; ce qui n'est pas donné reste comme avant).
 */
export function reglerStyleCote(c = {}, choix = {}) {
  const avant = lireStyleCote(c);
  const place = choix.place ?? avant.place;
  const cadre = choix.cadre ?? (avant.place === 'coupee' && place !== 'coupee' ? 'arrondi' : avant.cadre);
  const arrondiAvant = c.arrondi ?? 'peu';
  const arrondi = cadre === 'carre' ? 'carre' : cadre === 'arrondi' ? (arrondiAvant === 'carre' ? 'peu' : arrondiAvant) : arrondiAvant;
  if (place === 'coupee') return { cotePos: c.cotePos ?? 'dessus', styleCote: 'coupee', nu: false, arrondi };
  if (place === 'sur') return { cotePos: c.cotePos ?? 'dessus', styleCote: 'sur', nu: cadre === 'aucun', arrondi };
  return { cotePos: place, styleCote: cadre === 'aucun' ? 'dessus' : 'dessus-cadre', nu: false, arrondi };
}
