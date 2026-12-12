// Réseaux levés dans Lever, montrés tels quels dans l'appli Réseaux (Voir, Implanter), la fenêtre Coupe et la 3D
// (0.543.0, demande n° 202, réponse du 12.12 : « montrés tels quels, on modifie dans Lever »). Rien n'est copié :
// les réseaux sont refaits à chaque fois à partir du levé, donc une correction dans Lever se voit partout.
// Un réseau = un tuyau qui a un fil d'eau (FE, bas extérieur du tuyau) :
//  - tuyau relié entre deux chambres (ou deux points levés) : FE des deux bouts et des pièces levées en chemin ;
//  - ligne levée d'un type « tuyau » (levé sur le dessus ou au FE : tuyau, fourreau…) : FE de chaque point.
// Un FE qui manque au milieu est pris sur la pente régulière (fesInterpoles) ; sans FE à un bout : pas de réseau.
// Coordonnées MN95 Est, Nord, altitude (m) ; Ø en mm dans le levé, en m dans les réseaux.
import { feDuBout, feDeLaChambre } from './chambres.js';
import { fesInterpoles } from './reseau.js';
import { tamponDeLOuvrage } from './raccords-chambre.js';
import { RAYON_TAMPON_ROND } from './chantier.js';

/** Ø (m) d'affichage quand le levé n'en a pas : les tubes et les coupes ont besoin d'une taille. */
export const DIAMETRE_INCONNU = 0.1;

/** Ø extérieur (m) d'un point levé (Ø du tuyau ou Ø extérieur de la gaine, en mm dans le levé), ou null. */
const diametreDuPoint = (p) => (Number.isFinite(p?.chantier?.diametre) && p.chantier.diametre > 0 ? p.chantier.diametre / 1000 : null);

/** Sommets { est, nord, fe, nom } avec les FE manquants pris sur la pente ; null si un bout n'a pas de FE. */
function sommetsAvecFe(points, fes) {
  const sommets = points.map((p, k) => ({ est: p.est, nord: p.nord, fe: fes[k], nom: p.nom }));
  const calcules = fesInterpoles(sommets);
  if (calcules.some((c) => c.fe == null)) return null;
  return sommets.map((s, k) => ({ ...s, fe: calcules[k].fe }));
}

/**
 * Réseaux et chambres d'un levé chantier.
 * chantier : { id, nom, tuyaux: [{ id, de, a, par }], lignes: [{ noms, libelle, nature }] } (levé « Autres ») ;
 * points : points du levé ; estTuyau(abréviation) : vrai pour un type levé sur le dessus ou au FE (tuyau, fourreau…) ;
 * estOuvrage(abréviation) : vrai pour une chambre (type à entrées / sorties) ; couleurDe(abréviation, nature).
 * Renvoie { reseaux: [{ id, nom, type (nature), couleur, diametre (m), diametreInconnu, sommets: [{ est, nord, fe, nom }],
 *   tranchee: null, surfaceId: null, source: 'leve', leve: { id, nom } }],
 *   chambres: [{ nom, est, nord, tampon, fond, rayon (m : Ø calculé de la chambre levée par 2 ou 3 points, sinon le cercle de 60 cm du plan), couleur }] }.
 */
export function reseauxDuLeve(chantier, points, { estTuyau, estOuvrage, couleurDe = () => '#64748b' }) {
  const parNom = new Map(points.map((p) => [p.nom, p]));
  const leve = { id: chantier.id, nom: chantier.nom ?? '' };
  const reseaux = [];
  const fabriquer = (id, nom, lesPoints, fes) => {
    const sommets = lesPoints.length >= 2 ? sommetsAvecFe(lesPoints, fes) : null;
    if (!sommets) return;
    const premier = lesPoints[0].chantier ?? {};
    const diametre = lesPoints.map(diametreDuPoint).find((d) => d != null) ?? null;
    reseaux.push({
      id, nom, type: premier.nature || premier.libelle || '', couleur: couleurDe(premier.libelle, premier.nature),
      diametre: diametre ?? DIAMETRE_INCONNU, diametreInconnu: diametre == null, sommets, tranchee: null, surfaceId: null, source: 'leve', leve,
    });
  };
  // Tuyaux reliés : un départ (fourreaux, tuyau simple) n'a pas de FE : pas de réseau.
  for (const t of chantier.tuyaux ?? []) {
    const lesPoints = [t.de, ...(t.par ?? []), t.a].map((nom) => parNom.get(nom));
    if (lesPoints.some((p) => !p) || lesPoints.some((p) => p.chantier?.raccord?.sens === 'depart')) continue;
    // Nom : les chambres des deux bouts (« P-EU-CH-1 → P-EU-CH-2 »), sinon les points.
    const bout = (p) => p.chantier?.raccord?.ouvrage ?? p.nom;
    // Comme dans Lever (n° 201 R38) : la pente se compte entre les centres des chambres. Un bout posé sur le bord d'une
    // chambre (entrée / sortie) est donc mis au centre de sa chambre, avec le FE de l'entrée / la sortie.
    const auCentre = (p) => {
      const c = p.chantier?.raccord ? parNom.get(p.chantier.raccord.ouvrage) : null;
      return c ? { ...p, est: c.est, nord: c.nord } : p;
    };
    const fes = lesPoints.map(feDuBout);
    const places = lesPoints.map((p, k) => (k === 0 || k === lesPoints.length - 1 ? auCentre(p) : p));
    fabriquer(`leve:${chantier.id}:${t.id}`, `${bout(lesPoints[0])} → ${bout(lesPoints.at(-1))}`, places, fes);
  }
  // Lignes levées d'un type tuyau (FE de chaque point : levé au FE, ou dessus − Ø).
  (chantier.lignes ?? []).forEach((ligne, k) => {
    const lesPoints = (ligne.noms ?? []).map((nom) => parNom.get(nom)).filter(Boolean);
    const libelle = lesPoints[0]?.chantier?.libelle ?? ligne.libelle;
    if (!estTuyau(libelle)) return;
    const nom = String(lesPoints[0]?.nom ?? '').replace(/-\d+$/, '');
    fabriquer(`leve:${chantier.id}:ligne-${k}`, nom || `Ligne ${k + 1}`, lesPoints, lesPoints.map(feDuBout));
  });
  // Chambres : un cylindre du fond (FE ou radier) au tampon.
  const chambres = [];
  for (const p of points) {
    const c = p.chantier;
    if (!c || c.raccord || !estOuvrage(c.libelle)) continue;
    const tampon = tamponDeLOuvrage(p), fond = feDeLaChambre(p);
    if (!Number.isFinite(tampon) || !Number.isFinite(fond) || tampon <= fond) continue;
    const rayon = Number.isFinite(c.diametreCalcule) && c.diametreCalcule > 0 ? c.diametreCalcule / 2 : RAYON_TAMPON_ROND;
    chambres.push({ nom: p.nom, est: p.est, nord: p.nord, tampon, fond, rayon, couleur: couleurDe(c.libelle, c.nature) });
  }
  return { reseaux, chambres };
}

/** Vrai si ce réseau vient d'un levé (on ne le modifie que dans Lever). */
export const estReseauLeve = (r) => r?.source === 'leve';
