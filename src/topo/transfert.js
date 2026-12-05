// Transfert de données vers un autre projet (0.430.0, demande n° 98, Expert) : depuis Exporter › Transférer, les éléments
// cochés (levés, plans, surfaces, volumes, mesures, dessins, coupes, réseaux, mesures rapides, plans de chantier…) sont
// COPIÉS dans un autre projet (existant ou nouveau). Le projet ouvert ne change pas.
// Les éléments gardent leur identifiant : les liens entre eux restent justes (surface → son levé, volume → ses
// surfaces, mesure → son levé, réseau → sa surface de référence). Ce qui est nécessaire vient avec (« avec ») : une
// surface faite de points emmène son levé, un volume ses surfaces… Un élément déjà dans le projet d'arrivée (même
// identifiant, ex. transféré une 1re fois) n'est pas copié une 2e fois : il est compté « déjà là ».

/** Tableaux du projet où l'on cherche un élément par son id (dans cet ordre). */
const TABLEAUX = ['leves', 'plansDxf', 'surfaces', 'calculs', 'mesures', 'dessins', 'coupes', 'canalisations', 'mesuresRapides', 'plansChantier'];

/** Ids spéciaux de la liste d'Exporter : tout un tableau du projet. */
const ENSEMBLES = { 'controle:points': 'pointsControle', controles: 'controles', implantations: 'implantations' };

/** Ids dont un élément a besoin dans le même projet (levé de ses points, surfaces d'un volume…). */
function dependances(element, tableau) {
  if (tableau === 'surfaces' || tableau === 'mesures') return [element.leveId];
  if (tableau === 'calculs') return [element.surface1Id, element.surface2Id, element.zone?.type === 'surface' ? element.zone.surfaceId : null];
  if (tableau === 'canalisations') return [element.surfaceId];
  return [];
}

/** Où est l'élément de cet id dans le projet : { tableau, element } ou null. */
function trouver(projet, id) {
  for (const tableau of TABLEAUX) {
    const element = (projet[tableau] ?? []).find((x) => x.id === id);
    if (element) return { tableau, element };
  }
  return null;
}

/**
 * Ce qui partira : ids cochés (Set ou tableau) → { elements: [{ tableau, element, avec }], ensembles: [cle du tableau] },
 * avec = vrai pour ce qui vient seulement parce qu'un autre élément en a besoin. Les ids inconnus (fond swisstopo…) sont ignorés.
 */
export function contenuDuTransfert(source, ids) {
  const choisis = new Set(ids);
  const vus = new Map();
  const ensembles = [];
  const ajouter = (id, avec) => {
    if (!id || vus.has(id)) return;
    const trouve = trouver(source, id);
    if (!trouve) return;
    vus.set(id, { ...trouve, avec });
    for (const dep of dependances(trouve.element, trouve.tableau)) ajouter(dep, !choisis.has(dep));
  };
  for (const id of choisis) {
    if (ENSEMBLES[id]) ensembles.push(ENSEMBLES[id]);
    else ajouter(id, false);
  }
  return { elements: [...vus.values()], ensembles };
}

/**
 * Copie dans "cible" (modifiée) les éléments cochés de "source" (pas modifiée). Renvoie
 * { copies (nombre d'éléments copiés), avec (copiés parce que nécessaires), dejaLa (déjà dans la cible), noms }.
 * Avec un levé viennent aussi ses levés « Autres » et sa couleur ; avec un plan de chantier, les symboles importés.
 */
export function transfererVersProjet(source, cible, ids) {
  const { elements, ensembles } = contenuDuTransfert(source, ids);
  const bilan = { copies: 0, avec: 0, dejaLa: 0, noms: [] };
  const copier = (tableau, element) => {
    cible[tableau] ??= [];
    if (cible[tableau].some((x) => x.id === element.id)) return false;
    cible[tableau].push(structuredClone(element));
    return true;
  };
  for (const { tableau, element, avec } of elements) {
    if (!copier(tableau, element)) {
      bilan.dejaLa += 1;
      continue;
    }
    bilan.copies += 1;
    if (avec) bilan.avec += 1;
    bilan.noms.push(element.nom || element.id);
    if (tableau === 'leves') {
      for (const autre of (source.autres ?? []).filter((a) => a.leveId === element.id)) copier('autres', autre);
      if (source.couleursListes?.[element.id]) cible.couleursListes = { ...cible.couleursListes, [element.id]: source.couleursListes[element.id] };
      cible.leveActifId ??= element.id;
    }
    if (tableau === 'plansChantier') for (const symbole of source.symboles ?? []) copier('symboles', symbole);
  }
  for (const tableau of ensembles) {
    let nouveaux = 0;
    for (const ligne of source[tableau] ?? []) if (copier(tableau, ligne)) nouveaux += 1;
    if (nouveaux) {
      bilan.copies += 1;
      bilan.noms.push(NOMS_ENSEMBLES[tableau]);
    } else bilan.dejaLa += 1;
  }
  if (bilan.copies) cible.modifieLe = new Date().toISOString();
  return bilan;
}

const NOMS_ENSEMBLES = { pointsControle: 'Points de contrôle', controles: 'Contrôles', implantations: 'Implantations' };

/** Phrase du bilan : « 3 éléments copiés dans « Projet B » (dont 1 nécessaire) · 1 déjà là ». */
export function phraseDuTransfert(bilan, titre) {
  const s = (n) => (n > 1 ? 's' : '');
  if (!bilan.copies) return bilan.dejaLa ? `Rien de nouveau : tout est déjà dans « ${titre} ».` : 'Rien à transférer.';
  let texte = `${bilan.copies} élément${s(bilan.copies)} copié${s(bilan.copies)} dans « ${titre} »`;
  if (bilan.avec) texte += ` (dont ${bilan.avec} nécessaire${s(bilan.avec)} : levé ou surface utilisés)`;
  if (bilan.dejaLa) texte += ` · ${bilan.dejaLa} déjà là`;
  return `${texte}.`;
}
