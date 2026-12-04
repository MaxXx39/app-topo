// Démolir un bâtiment swisstopo importé (0.421.0, demande n° 79, Expert) : on fait des travaux sur une parcelle dont le
// bâtiment sera démoli : il ne doit plus gêner (ni en 2D, ni en 3D) pour dessiner le terrassement à sa place.
// Le plan 2D « Bâtiments » a pour chaque bâtiment une emprise (trait fermé, calque BATIMENTS) et un texte « Bat-3 · bas … »
// (calque BATIMENTS_HAUTEURS) ; la maquette « Bâtiments (3D) » a un objet par bâtiment (n = « Bat-3 »).
// Un bâtiment démoli est retiré des deux plans et gardé à part (plan.demolis) : « Remettre » le fait revenir.
// Sa clé reste dans clesBatiments : une nouvelle zone téléchargée ne le rajoute pas.

import { dansPolygone } from './batiment-sous-point.js';
import { bornesMaquette } from './ifc.js';

/** Nom du bâtiment d'un texte « Bat-3 · bas 369.7 · … » → « Bat-3 ». */
const nomDuTexte = (texte) => String(texte?.t ?? '').split('·')[0].trim();

/**
 * Bâtiment du plan 2D sous le point (est, nord, MN95 m) : { nom, emprise (trait), texte } ou null.
 * Le texte gardé est celui qui est dans l'emprise.
 */
export function batimentADemolir(plan2d, est, nord) {
  const contenu = plan2d?.contenu;
  if (!contenu?.traits?.length) return null;
  const x = est - (plan2d.origine?.est ?? 0);
  const y = nord - (plan2d.origine?.nord ?? 0);
  // Plus petite emprise qui contient le point (un bâtiment dans la cour d'un autre).
  const emprises = contenu.traits.filter((t) => t.p?.length >= 6 && dansPolygone(x, y, t.p));
  if (!emprises.length) return null;
  const aire = (p) => {
    let s = 0;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += p[j] * p[i + 1] - p[i] * p[j + 1];
    return Math.abs(s / 2);
  };
  const emprise = emprises.reduce((a, b) => (aire(b.p) < aire(a.p) ? b : a));
  const texte = (contenu.textes ?? []).find((t) => dansPolygone(t.x, t.y, emprise.p) && nomDuTexte(t));
  if (!texte) return null;
  return { nom: nomDuTexte(texte), emprise, texte };
}

/**
 * Démolit le bâtiment { nom, emprise, texte } : renvoie { plan2d, plan3d } modifiés (nouveaux objets, à poser avec
 * Object.assign sur les plans du projet). plan3d peut manquer (null).
 */
export function demolirBatiment(plan2d, plan3d, { nom, emprise, texte }) {
  const contenu = plan2d.contenu;
  const nouveau2d = {
    contenu: { ...contenu, traits: contenu.traits.filter((t) => t !== emprise), textes: (contenu.textes ?? []).filter((t) => t !== texte) },
    demolis: [...(plan2d.demolis ?? []), { nom, traits: [emprise], textes: [texte] }],
    revision: (plan2d.revision ?? 0) + 1,
  };
  let nouveau3d = null;
  const maquette = plan3d?.contenu?.maquette;
  if (maquette) {
    const retires = maquette.objets.filter((o) => o.n === nom);
    const restants = maquette.objets.filter((o) => o.n !== nom);
    const nouvelle = { ...maquette, objets: restants };
    nouveau3d = {
      contenu: { ...plan3d.contenu, maquette: nouvelle },
      bornes: bornesMaquette(nouvelle) ?? plan3d.bornes,
      compte: { ...plan3d.compte, objets: restants.length },
      demolis: [...(plan3d.demolis ?? []), ...retires],
      revision: (plan3d.revision ?? 0) + 1,
    };
  }
  return { plan2d: nouveau2d, plan3d: nouveau3d };
}

/** Remet tous les bâtiments démolis : renvoie { plan2d, plan3d } modifiés (plan3d null s'il manque). */
export function remettreBatiments(plan2d, plan3d) {
  const demolis = plan2d.demolis ?? [];
  const contenu = plan2d.contenu;
  const nouveau2d = {
    contenu: {
      ...contenu,
      traits: [...contenu.traits, ...demolis.flatMap((d) => d.traits)],
      textes: [...(contenu.textes ?? []), ...demolis.flatMap((d) => d.textes)],
    },
    demolis: [],
    revision: (plan2d.revision ?? 0) + 1,
  };
  let nouveau3d = null;
  const maquette = plan3d?.contenu?.maquette;
  if (maquette) {
    const nouvelle = { ...maquette, objets: [...maquette.objets, ...(plan3d.demolis ?? [])] };
    nouveau3d = {
      contenu: { ...plan3d.contenu, maquette: nouvelle },
      bornes: bornesMaquette(nouvelle) ?? plan3d.bornes,
      compte: { ...plan3d.compte, objets: nouvelle.objets.length },
      demolis: [],
      revision: (plan3d.revision ?? 0) + 1,
    };
  }
  return { plan2d: nouveau2d, plan3d: nouveau3d };
}
