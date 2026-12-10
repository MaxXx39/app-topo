// Jours fériés de Genève et de Vaud (0.496.0, n° 170), pour le calendrier du Planning chantier.
// Listes validées par l'utilisateur (« Genève et Vaud, au choix », 10.12) :
//  - Genève : Nouvel An, Vendredi saint, Lundi de Pâques, Ascension, Lundi de Pentecôte, 1er août,
//    Jeûne genevois (jeudi qui suit le 1er dimanche de septembre), Noël, Restauration de la République (31.12).
//  - Vaud : Nouvel An, 2 janvier, Vendredi saint, Lundi de Pâques, Ascension, Lundi de Pentecôte, 1er août,
//    Lundi du Jeûne fédéral (lundi qui suit le 3e dimanche de septembre), Noël.
// Les dates sont des textes 'AAAA-MM-JJ'.

export const CANTONS_FERIES = { ge: 'Genève', vd: 'Vaud' };

const iso = (d) => d.toISOString().slice(0, 10);
const jour = (annee, mois, j) => new Date(Date.UTC(annee, mois - 1, j));
const plus = (d, n) => new Date(d.getTime() + n * 86400000);

/** Dimanche de Pâques de l'année (calendrier grégorien, calcul de Meeus / Butcher). */
export function paques(annee) {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31);
  const j = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(jour(annee, mois, j));
}

/** Le n-ième dimanche de septembre de l'année (objet Date). */
function dimancheDeSeptembre(annee, n) {
  const premier = jour(annee, 9, 1);
  const jusquAuDimanche = (7 - premier.getUTCDay()) % 7;
  return plus(premier, jusquAuDimanche + 7 * (n - 1));
}

/** Jours fériés d'un canton ('ge' ou 'vd') pour une année : [{ date, nom }], dans l'ordre. Canton inconnu : []. */
export function joursFeries(canton, annee) {
  if (!CANTONS_FERIES[canton]) return [];
  const p = new Date(`${paques(annee)}T00:00:00Z`);
  const liste = [
    { date: iso(jour(annee, 1, 1)), nom: 'Nouvel An' },
    { date: iso(plus(p, -2)), nom: 'Vendredi saint' },
    { date: iso(plus(p, 1)), nom: 'Lundi de Pâques' },
    { date: iso(plus(p, 39)), nom: 'Ascension' },
    { date: iso(plus(p, 50)), nom: 'Lundi de Pentecôte' },
    { date: iso(jour(annee, 8, 1)), nom: 'Fête nationale' },
    { date: iso(jour(annee, 12, 25)), nom: 'Noël' },
  ];
  if (canton === 'ge') {
    liste.push({ date: iso(plus(dimancheDeSeptembre(annee, 1), 4)), nom: 'Jeûne genevois' });
    liste.push({ date: iso(jour(annee, 12, 31)), nom: 'Restauration de la République' });
  } else {
    liste.push({ date: iso(jour(annee, 1, 2)), nom: '2 janvier' });
    liste.push({ date: iso(plus(dimancheDeSeptembre(annee, 3), 1)), nom: 'Lundi du Jeûne fédéral' });
  }
  return liste.sort((a, b) => (a.date < b.date ? -1 : 1));
}

/**
 * Ajoute à "feries" ([{ date, nom }]) les jours fériés du canton pour les années de "de" à "a" (comprises), sans doublon
 * de date. Renvoie le nombre de jours ajoutés.
 */
export function ajouterFeries(feries, canton, de, a) {
  let ajoutes = 0;
  for (let annee = de; annee <= a; annee += 1) {
    for (const f of joursFeries(canton, annee)) {
      if (feries.some((x) => x.date === f.date)) continue;
      feries.push(f);
      ajoutes += 1;
    }
  }
  return ajoutes;
}
