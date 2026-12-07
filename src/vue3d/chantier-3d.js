// Plans de chantier dans la fenêtre 3D commune (0.383.0, demande du 01.12, Intermédiaire comme Plans de chantier) :
// les éléments dessinés d'un plan de chantier (phase montrée) deviennent des « poses » 3D, rangées par groupe
// (engins, grues, installations, sécurité, arbres, lignes, zones). Chaque groupe est un élément de la 3D (case, transparence).
// Ici, aucun three.js : seulement les positions (MN95), altitudes au sol et réglages. La scène est faite par chantier-scene.js.
// Altitude au sol : la surface de référence (règle du Z, altitude-reference.js), sinon l'altitude la plus basse de la scène.
import { symboleDeLObjetPose, grueDeLObjet } from '../topo/grue-mobile.js';
import { echelleDeLObjet } from '../topo/symboles.js';
import { styleLigne, couleurObjet, categorieZone } from '../topo/plan-chantier.js';
import { reglagesGrue } from '../topo/grue-fiche.js';
import { niveauxBatiment } from '../topo/niveaux-batiment.js';
import { nappeDrapee } from '../topo/nappe-drapee.js';
import { entreesBibliotheque } from '../plans-chantier/bibliotheque.js';

/** Groupes de la 3D : [clé, titre]. */
export const GROUPES_CHANTIER = [
  ['engins', 'Engins et véhicules'],
  ['grues', 'Grues'],
  ['installations', 'Installations et base vie'],
  ['securite', 'Sécurité et signalisation'],
  ['arbres', 'Arbres'],
  ['lignes', 'Lignes'],
  ['zones', 'Zones et tas'],
];

/** Groupe d'un bloc d'après sa catégorie de bibliothèque. */
export function groupeDeCategorie(categorie) {
  if (categorie === 'Engins' || categorie === 'Véhicules') return 'engins';
  if (categorie === 'Grues') return 'grues';
  if (categorie === 'Sécurité' || categorie === 'Signalisation') return 'securite';
  if (categorie === 'Arbres') return 'arbres';
  return 'installations';
}

/** Clé du modèle 3D d'une grue posée (voir MODELES_3D de modeles/engins.js). */
export function cleGrue3d(o) {
  if (o.modele === 'fiche') return `grue:fiche:${o.modeleGrue}`;
  return `grue:${o.modele ?? 'tour'}`;
}

/** Hauteur d'une grue (m) : HSC de la fiche, sinon celle de l'objet, sinon rien (le modèle choisit). */
/** Crochet d'une grue en 3D (0.386.0) : { visible (case « Crochet » du bandeau), rayon (m depuis le mât) ou null }. */
export function crochetGrue(o) {
  let rayon = Number(o.rayonCrochet);
  if (o.modele === 'fiche') {
    try { rayon = reglagesGrue(o).r; } catch { /* modèle inconnu : rayon de l'objet */ }
  }
  return { visible: o.afficherCrochet !== false, rayon: Number.isFinite(rayon) && rayon > 0 ? rayon : null };
}

function hauteurGrue(o) {
  if (o.modele === 'fiche') {
    try {
      return reglagesGrue(o).hauteur?.h ?? null;
    } catch {
      return null;
    }
  }
  return Number(o.hauteur) || null;
}

const moyenne = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

/**
 * Éléments 3D des plans de chantier. chantiers : [{ id, pc, objets }] (objets de la phase montrée) ; bib : symboles
 * (livrés + du projet) ; sol(est, nord) : altitude au sol (m) ou null ; altDefaut : altitude si sol ne sait pas.
 * solDeZone(idSurface ou null) (0.421.0, demande n° 83) : altitude(est, nord) de la surface où poser une zone
 * (null = Swisstopo s'il y en a une), ou null (alors sol).
 * Renvoie [{ id, nom, sorte: 'chantier', groupe, couleur, poses, sommets }].
 */
export function elementsChantier(chantiers, bib, sol, altDefaut = 0, solDeZone = null) {
  const z = (est, nord) => {
    const a = sol?.(est, nord);
    return Number.isFinite(a) ? a : altDefaut;
  };
  const categories = new Map();
  try {
    for (const e of entreesBibliotheque(bib ?? [])) categories.set(e.cle, e.categorie);
  } catch {
    // bibliothèque incomplète : les blocs vont dans « Installations »
  }
  const res = [];
  for (const { pc, objets } of chantiers ?? []) {
    const parGroupe = new Map();
    const ajouter = (groupe, pose, sommets) => {
      if (!parGroupe.has(groupe)) parGroupe.set(groupe, { poses: [], sommets: [] });
      const g = parGroupe.get(groupe);
      g.poses.push(pose);
      g.sommets.push(...sommets);
    };
    for (const o of objets ?? []) {
      if (o.type === 'grue' && o.point) {
        const g = grueDeLObjet(bib, o);
        const [est, nord] = o.point;
        const altitude = z(est, nord);
        const fleche = Number(g?.fleche) || Number(o.fleche) || null;
        // 0.443.0 (n° 121) : « Rotation flèche » (o.rotationFleche, dans la pose) ne tourne que le haut de la grue (modèles 3D), plus toute la grue.
        ajouter('grues', { genre: 'grue', cle: cleGrue3d(o), pose: { ...o, fleche, hauteur: hauteurGrue(o), crochet: crochetGrue(o) }, est, nord, altitude, rotation: Number(o.rotation) || 0, couleur: o.couleurBase ?? null },
          // la vue de départ englobe la flèche et la hauteur de la grue
          [{ est, nord, altitude }, { est: est - (fleche ?? 0), nord: nord - (fleche ?? 0), altitude: altitude + (hauteurGrue(o) ?? 30) }, { est: est + (fleche ?? 0), nord: nord + (fleche ?? 0), altitude }]);
      } else if (o.type === 'symbole' && o.point) {
        const s = symboleDeLObjetPose(bib, o);
        if (!s && !o.etage) continue;
        const [est, nord] = o.point;
        const altitude = z(est, nord);
        const categorie = s?.categorie ?? categories.get(o.cle) ?? (o.etage ? 'Base-vie' : 'Installations');
        const entree = { cle: o.etage ? 'etage' : o.cle, nom: s?.nom ?? '', categorie, symbole: s, pose: o };
        ajouter(groupeDeCategorie(categorie), { genre: 'bloc', entree, est, nord, altitude, rotation: Number(o.rotation) || 0, echelle: echelleDeLObjet(o), couleur: o.couleurBase ?? null }, [{ est, nord, altitude }]);
      } else if (o.type === 'ligne' && (o.points?.length ?? 0) >= 2) {
        const style = styleLigne(o.style);
        const pts = o.points.map(([est, nord]) => ({ est, nord, altitude: z(est, nord) }));
        const segments = [];
        for (let i = 0; i + 1 < pts.length; i++) if (Math.hypot(pts[i + 1].est - pts[i].est, pts[i + 1].nord - pts[i].nord) > 0.01) segments.push([pts[i], pts[i + 1]]);
        if (segments.length) ajouter('lignes', { genre: 'ligne', style, objet: o, segments }, pts);
      } else if (o.type === 'zone' && (o.points?.length ?? 0) >= 3) {
        const couleur = couleurObjet(pc, o);
        if (o.tasH) {
          const [ce, cn] = moyenne(o.points);
          const altitude = z(ce, cn);
          ajouter('zones', { genre: 'tas', objet: { ...o, points: o.points.map(([e, n]) => [e - ce, n - cn]) }, couleur, est: ce, nord: cn, altitude }, o.points.map(([est, nord]) => ({ est, nord, altitude })));
        } else {
          // 0.421.0 (demande n° 83) : la zone colle à sa surface (Swisstopo par défaut, ou celle choisie dans l'onglet 3D).
          const solZone = solDeZone?.(o.surface3d || null) ?? null;
          const zz = (est, nord) => {
            const a = solZone?.(est, nord);
            return Number.isFinite(a) ? a : z(est, nord);
          };
          const pts = o.points.map(([est, nord]) => ({ est, nord, altitude: zz(est, nord) }));
          // Zone « Bâtiment » avec Z bas et Z haut : un volume ; les autres zones : une nappe posée au sol.
          // 0.386.0 : Z bas / Z haut tapés, ou posé sur la surface de référence + hauteur (niveauxBatiment)
          const nv = niveauxBatiment(o, z); // sans surface : altitude la plus basse de la scène
          const volume = Boolean(nv);
          const { zBas, zHaut } = nv ?? {};
          const opacite = Math.min(0.85, Math.max(0.3, (Number(o.opacite ?? 20) || 20) / 100 + 0.25));
          const nappe = volume ? null : nappeDrapee(o.points, zz, { altDefaut });
          ajouter('zones', { genre: 'zone', points: pts, materiau: o.materiau || null, couleur: couleur ?? categorieZone(o.categorie).couleur, opacite, ...(volume ? { zBas, zHaut } : { nappe, solZone: zz }) }, volume ? [...pts.map((p) => ({ ...p, altitude: zBas })), ...pts.map((p) => ({ ...p, altitude: zHaut }))] : pts);
        }
      }
    }
    for (const [cle, titre] of GROUPES_CHANTIER) {
      const g = parGroupe.get(cle);
      if (!g) continue;
      res.push({ id: `c:${pc.id}:${cle}`, nom: `${titre} (${g.poses.length})`, plan: pc.nom ?? 'Plan de chantier', sorte: 'chantier', groupe: cle, couleur: '#ea580c', poses: g.poses, sommets: g.sommets });
    }
  }
  return res;
}
