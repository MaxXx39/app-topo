// Application Réseaux (0.235.0, Expert, test) : l'état, les actions de l'écran (clics, champs), les touchers du plan et
// les données envoyées au plan. main.js lui donne ce dont elle a besoin (projet, surfaces, touchers…) : voir creerReseaux.
import { htmlReseaux } from './ecran.js';
import { svgCoupeEnTravers, svgCoupeAxe } from './coupe-svg.js';
import { nouveauReseau, erreurReseau, coupeEnTravers, croisementsSurAxe, longueurReseau, ligneAImplanterDuReseau, TYPES_RESEAU, fesDuTrace, entreesAvecProfondeur, nomProposeReseau, lireNomCalque, tronconsDeLignes, typesDuProjet, coupeAuToucher, abscissesDesSommets } from '../topo/reseau.js';
import { tableauPoints } from './ecran.js';
import { profilSurface } from '../topo/coupe.js';
import { champsDuReseau, nettoyerTypesReseau, trancheeCommuneDe, formeTrancheeCommune, volumeTrancheeCommune, erreurTrancheeCommune, contourTrancheeCommune, ligneAImplanterCommune } from '../topo/reseau.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';
import { demanderCode } from '../outils/code.js';

const nombreTape = (texte) => {
  const t = String(texte ?? '').trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};
const mm = (v) => Math.round(v * 1000) / 1000;
// « Par calque » : au-delà, le calque touché n'est pas un calque de tuyaux (0.266.0).
const TRONCONS_MAX = 50;
// 0.266.0 : accroche du mode « Point par point » (Sommet au départ) ; troncons : mode « Par calque » ([{ sommets }], un réseau chacun).
const brouillonVide = () => ({
  // nomTouche (0.267.0) : le nom a été tapé (sinon il suit le type : EU-1, EU-2…).
  mode: 'dxf', type: TYPES_RESEAU[1].cle, nom: '', nomTouche: false, diametre: '', sommets: [], troncons: [], calque: '', accroche: 'sommet', surfaceId: '', surfaceTouchee: false, message: '',
  tranchee: { actif: false, hauteur: '', largeur: '', talus: '', droit: false },
});

/**
 * deps : {
 *   conteneur (élément), projet() → le projet, modifie(), majPlan() (redessine le plan), message(texte, ms), vibrer(),
 *   surfaces() → [{ id, nom }] (avec triangles), trianglesDe(id), altitudeDe(id) → (est, nord) → z ou null,
 *   ligneSousLeDoigt(position, tolerance) → [{ est, nord, altitude }] ou null, pointSousLeDoigt(position, tolerance) → { est, nord } ou null,
 *   accrocherSous(accroche, position, tolerance) → { est, nord, altitude } ou null (0.266.0, barre d'accroches),
 *   lignesDuCalqueSous(position, tolerance) → { calque (nom), lignes: [[{ est, nord, altitude }]] } ou null (0.266.0, « Par calque »),
 *   ifcSurCoupe(debut, fin), ifcLeLong(sommets) → objets des maquettes IFC coupés (0.262.0, facultatifs),
 * }
 */
export function creerReseaux(deps) {
  const { conteneur } = deps;
  // nouveauType (0.414.0, n° 66) : formulaire « ＋ Type » ouvert ({ nom, couleur }) ou null.
  const etat = { vue: 'creer', nouveauType: null, brouillon: brouillonVide(), selectionId: null, abscisse: 0, coupe: 'perp', cible: 'axe', altitude: 'fe', afficher: { tranchees: true, bords: false } };
  const liste = () => {
    const projet = deps.projet();
    projet.canalisations ??= [];
    return projet.canalisations;
  };
  // 0.543.0 (n° 202) : les réseaux des levés chantier, montrés tels quels (Voir, Implanter) ; on les modifie dans Lever.
  const tous = () => [...liste(), ...(deps.reseauxLeves?.() ?? [])];
  const choisi = () => tous().find((r) => r.id === etat.selectionId) ?? tous()[0] ?? null;
  // 0.427.0 (n° 76) : tranchées communes en escalier (plusieurs réseaux dans la même fouille).
  const communes = () => {
    const projet = deps.projet();
    projet.trancheesCommunes ??= [];
    return projet.trancheesCommunes;
  };

  /** Ce que la page « Voir » montre de la tranchée commune du réseau choisi : { commune, noms, volume | erreur } ou null. */
  function infoCommune(r) {
    const c = r ? trancheeCommuneDe(communes(), r.id) : null;
    if (!c) return null;
    const axe = liste().find((x) => x.id === c.reseaux[0]);
    const v = volumeTrancheeCommune(liste(), c, axe?.surfaceId ? deps.altitudeDe(axe.surfaceId) : null);
    return { commune: c, noms: c.reseaux.map((id) => liste().find((x) => x.id === id)?.nom ?? '?'), ...v };
  }

  /** 0.434.0 : tranchée commune du réseau choisi (page « Implanter ») : { nom, axe (nom du 1er réseau), commune } ou null. */
  function communeAImplanter() {
    const r = choisi();
    const c = r ? trancheeCommuneDe(communes(), r.id) : null;
    if (!c) return null;
    return { nom: c.nom, axe: liste().find((x) => x.id === c.reseaux[0])?.nom ?? '?', commune: c };
  }

  /** « Enreg. » du formulaire de tranchée commune. */
  function enregistrerCommune() {
    const r = choisi();
    const f = etat.commune;
    if (!r || !f) return;
    const nomsPris = new Set(communes().map((c) => c.nom));
    let n = 1;
    while (nomsPris.has(`TC-${n}`)) n++;
    const talus = nombreTape(f.talus);
    const commune = { id: globalThis.crypto?.randomUUID?.() ?? `tc-${Date.now()}`, nom: `TC-${n}`, reseaux: [r.id, ...f.autres], marge: nombreTape(f.marge), lit: nombreTape(f.lit), talus: talus ?? 0 };
    const erreur = erreurTrancheeCommune(commune);
    if (erreur) {
      deps.message(erreur, 4000);
      return;
    }
    communes().push(commune);
    etat.commune = null;
    deps.modifie();
    deps.message(`Tranchée commune « ${commune.nom} » enregistrée`, 2500);
    afficher();
  }
  /** Types proposés : ceux de départ + ceux créés dans ce projet (projet.typesReseau, 0.414.0). */
  // 0.423.0 (n° 13) : + ceux partagés par Drive (listes partagées, partie « typesReseau »), pour tous les projets.
  const types = () => typesDuProjet(deps.projet().typesReseau ?? [], lireListesPartagees().typesReseau ?? []);

  /** Profil du terrain le long d'une droite debut → fin : [{ x, z }] (morceaux mis bout à bout). */
  function profilTerrain(surfaceId, debut, fin) {
    if (!surfaceId) return [];
    return profilSurface(deps.trianglesDe(surfaceId), debut, fin).flat().map((p) => ({ x: p.distance, z: p.altitude }));
  }

  /** Coupe de la page « Voir » : { coupeSvg, exageration, ligne (pour le plan) }. */
  function construireCoupe() {
    const r = choisi();
    if (!r) return { coupeSvg: '', exageration: 1, ligne: null };
    const L = longueurReseau(r);
    if (etat.coupe === 'axe') {
      // Terrain le long du réseau : chaque segment à la suite (distance cumulée).
      const morceaux = [];
      let cumul = 0;
      for (let i = 0; i + 1 < r.sommets.length; i++) {
        const [a, b] = [r.sommets[i], r.sommets[i + 1]];
        if (r.surfaceId) for (const m of profilSurface(deps.trianglesDe(r.surfaceId), a, b)) morceaux.push(m.map((p) => ({ d: cumul + p.distance, z: p.altitude })));
        cumul += Math.hypot(b.est - a.est, b.nord - a.nord);
      }
      const { svg, exageration } = svgCoupeAxe({ reseau: r, terrain: morceaux, croisements: croisementsSurAxe(tous(), r.id), ifc: deps.ifcLeLong?.(r.sommets) ?? [] });
      return { coupeSvg: svg, exageration, ligne: null };
    }
    const abscisse = Math.min(Math.max(etat.abscisse, 0), L);
    const coupe = coupeEnTravers(tous(), r.id, abscisse, 4);
    if (!coupe) return { coupeSvg: '', exageration: 1, ligne: null };
    const terrainEn = r.surfaceId ? ((x) => {
      const t = x / (2 * coupe.demiLargeur);
      return deps.altitudeDe(r.surfaceId)?.(coupe.debut.est + (coupe.fin.est - coupe.debut.est) * t, coupe.debut.nord + (coupe.fin.nord - coupe.debut.nord) * t) ?? null;
    }) : null;
    // 0.427.0 (n° 76) : fouille en escalier des réseaux de la tranchée commune.
    const tc = trancheeCommuneDe(communes(), r.id);
    const dedans = tc ? coupe.tuyaux.filter((t) => tc.reseaux.includes(t.reseau.id)) : [];
    const commune = tc ? { ids: tc.reseaux, forme: formeTrancheeCommune(dedans.map((t) => ({ x: t.x, fe: t.fe, diametre: t.diametre ?? t.reseau.diametre })), tc, terrainEn) } : null;
    return {
      coupeSvg: svgCoupeEnTravers({ coupe, terrain: profilTerrain(r.surfaceId, coupe.debut, coupe.fin), terrainEn, ifc: deps.ifcSurCoupe?.(coupe.debut, coupe.fin) ?? [], commune }),
      exageration: 1,
      ligne: { debut: coupe.debut, fin: coupe.fin },
    };
  }

  /** Redessine l'écran et le plan. */
  function afficher() {
    // 0.434.0 : un bord de tranchée commune choisi, mais plus de tranchée commune pour ce réseau : retour à l'axe.
    if (String(etat.cible).startsWith('commune') && !communeAImplanter()) etat.cible = 'axe';
    proposerNom();
    proposerSurface();
    const { coupeSvg, exageration } = etat.vue === 'voir' ? construireCoupe() : { coupeSvg: '', exageration: 1 };
    conteneur.innerHTML = htmlReseaux({
      vue: etat.vue, brouillon: etat.brouillon, surfaces: deps.surfaces(), types: types(), nouveauType: etat.nouveauType, reseaux: tous(), selectionId: choisi()?.id ?? null,
      abscisse: etat.abscisse, coupe: etat.coupe, cible: etat.cible, altitude: etat.altitude, afficher: etat.afficher, coupeSvg, exageration,
      commune: etat.vue === 'voir' ? infoCommune(choisi()) : null, formCommune: etat.commune,
      communeImplanter: etat.vue === 'implanter' ? communeAImplanter() : null,
      terrainEn: etat.vue === 'creer' ? terrainDuBrouillon() : null,
      barre: deps.barreSouris?.()?.html() ?? '', // 0.484.0 (n° 156) : accroches et Ortho de Plans de chantier, à la souris
      libres: choisi()?.source === 'leve' ? [] : liste().filter((x) => x.id !== choisi()?.id && !trancheeCommuneDe(communes(), x.id)),
    });
    deps.majPlan();
    deps.apresAffichage?.(); // 0.242.0 : la bande du bas (« Enregistrer le réseau ») suit la page
  }

  /** Ce que le plan dessine : voir plan/reseaux.js. */
  // 0.433.0 (n° 76) : contour de chaque tranchée commune sur le plan, recalculé seulement si elle ou ses réseaux changent.
  const contours = new Map();
  function contoursCommunes() {
    return communes().map((c) => {
      const groupe = c.reseaux.map((id) => liste().find((x) => x.id === id));
      const cle = JSON.stringify([c, groupe.map((r) => r && [r.sommets, r.diametre, r.surfaceId])]);
      if (contours.get(c.id)?.cle !== cle) {
        const axe = groupe[0];
        contours.set(c.id, { cle, contour: contourTrancheeCommune(liste(), c, axe?.surfaceId ? deps.altitudeDe(axe.surfaceId) : null) });
      }
      return { nom: c.nom, ids: c.reseaux, contour: contours.get(c.id).contour };
    });
  }

  function donneesPlan() {
    const voir = etat.vue === 'voir';
    return {
      reseaux: tous(),
      communes: contoursCommunes(),
      selectionId: etat.vue !== 'creer' ? choisi()?.id ?? null : null,
      afficher: etat.afficher,
      coupe: voir && etat.coupe === 'perp' ? construireCoupe().ligne : null,
      brouillon: etat.vue === 'creer' ? (etat.brouillon.mode === 'calque' ? etat.brouillon.troncons.flatMap((t) => t.sommets) : etat.brouillon.sommets) : null,
    };
  }

  // --- Toucher du plan (page « Créer ») ---
  function toucher(position, tolerance) {
    // 0.414.0 (n° 66) : page « Voir » : la coupe en travers se met à l'endroit touché (réseau sous le doigt, sinon le choisi).
    if (etat.vue === 'voir') {
      const c = coupeAuToucher(tous(), choisi()?.id, position, tolerance);
      if (!c) return;
      etat.selectionId = c.reseauId;
      etat.abscisse = c.abscisse;
      etat.coupe = 'perp';
      afficher();
      return;
    }
    if (etat.vue !== 'creer') return;
    const b = etat.brouillon;
    if (b.mode === 'dxf') {
      const sommets = deps.ligneSousLeDoigt(position, tolerance);
      if (!sommets) {
        deps.message('Aucune polyligne sous le doigt', 3000);
        return;
      }
      const manque = (s) => s.altitude == null || Math.abs(s.altitude) < 1e-9;
      b.sommets = sommets.map((s) => ({ est: mm(s.est), nord: mm(s.nord), fe: manque(s) ? '' : mm(s.altitude).toFixed(3), pente: '' }));
      const nbManque = sommets.filter(manque).length;
      b.message = nbManque === 0
        ? `✓ Polyligne : ${sommets.length} sommets, fil d'eau = Z de la polyligne`
        : `La polyligne n'a pas toutes ses altitudes (Z à 0) : tape le fil d'eau des ${nbManque} point${nbManque > 1 ? 's' : ''} vides`;
      if (nbManque > 0) deps.vibrer(60);
    } else if (b.mode === 'calque') {
      // 0.266.0 : toutes les lignes du calque touché ; un réseau par tronçon ; diamètre et type lus dans le nom du calque ;
      // FE = Z du DXF 3D (sinon à taper, interpolé entre deux FE).
      const trouve = deps.lignesDuCalqueSous?.(position, tolerance);
      if (!trouve || trouve.lignes.length === 0) {
        deps.message('Aucune ligne sous le doigt', 3000);
        return;
      }
      const troncons = tronconsDeLignes(trouve.lignes);
      // Calque de dessin (hachures, détails…) touché par erreur : des milliers de morceaux, pas des réseaux.
      if (troncons.length > TRONCONS_MAX) {
        deps.message(`Calque « ${trouve.calque} » : ${troncons.length} tronçons, trop pour des réseaux (${TRONCONS_MAX} au plus) : touche une ligne du calque des tuyaux`, 6000);
        return;
      }
      b.calque = trouve.calque;
      b.troncons = troncons.map((points) => ({
        sommets: points.map((q) => ({ est: mm(q.est), nord: mm(q.nord), fe: q.altitude == null ? '' : mm(q.altitude).toFixed(3), pente: '' })),
      }));
      const lu = lireNomCalque(trouve.calque);
      if (lu.diametre != null) b.diametre = String(lu.diametre);
      if (lu.type) b.type = lu.type;
      const sansZ = b.troncons.reduce((n, t) => n + t.sommets.filter((q) => q.fe === '').length, 0);
      b.message = `✓ Calque « ${trouve.calque} » : ${b.troncons.length} tronçon${b.troncons.length > 1 ? 's' : ''}${lu.diametre != null ? `, Ø ${lu.diametre}` : ''}${lu.type ? `, ${lu.type}` : ''}${sansZ > 0 ? ` — ${sansZ} point${sansZ > 1 ? 's' : ''} sans Z : FE à taper (interpolé entre deux FE)` : ', FE = Z du DXF'}`;
    } else {
      // 0.266.0 : barre d'accroches (Point, Sommet, Milieu, Sur ligne, Croisement, Centre) comme dans Implanter.
      const barre = deps.barreSouris?.();
      if (barre?.attendRepere()) { // 0.484.0 (n° 156) : « Repère » de l'Ortho : la ligne touchée donne l'angle
        barre.choisirRepere(position, tolerance);
        return;
      }
      const point = deps.accrocherSous ? deps.accrocherSous(b.accroche, position, tolerance, b.sommets.at(-1) ?? null) : deps.pointSousLeDoigt(position, tolerance);
      if (!point) {
        deps.message('Rien à accrocher sous le doigt', 3000);
        return;
      }
      const dernier = b.sommets.at(-1);
      if (dernier && Math.hypot(dernier.est - point.est, dernier.nord - point.nord) < 0.001) {
        deps.message('Même point que le précédent : pas ajouté', 2500);
        return;
      }
      // 0.248.0 : le FE est pré-rempli avec l'altitude du point s'il en a une (0 = pas d'altitude).
      const aAltitude = typeof point.altitude === 'number' && Number.isFinite(point.altitude) && Math.abs(point.altitude) > 1e-9;
      b.sommets.push({ est: mm(point.est), nord: mm(point.nord), fe: aAltitude ? mm(point.altitude).toFixed(3) : '', pente: '' });
      b.message = aAltitude ? '✓ FE pré-rempli avec l\'altitude du point (modifiable)' : '';
    }
    afficher();
  }

  /**
   * 0.455.0 (n° 128) : visée à la souris (PC) avant le clic, comme Plans de chantier : ce que le clic prendrait.
   * Renvoie { est, nord, texte, traits } (traits = lignes montrées en orange), null (rien sous la souris) ou undefined
   * (pas de visée : Réseaux n'est pas sur la page « Créer »).
   */
  let calqueVise = null; // { cle, lignes } : les lignes du dernier calque visé (pour ne pas les relire à chaque mouvement)
  function viser(position, tolerance) {
    if (etat.vue !== 'creer') return undefined;
    const b = etat.brouillon;
    if (b.mode === 'dxf') {
      const sommets = deps.ligneSousLeDoigt(position, tolerance);
      return sommets ? { est: position.est, nord: position.nord, texte: `Polyligne · ${sommets.length} sommets`, traits: [sommets] } : null;
    }
    if (b.mode === 'calque') {
      const trouve = deps.calqueSous?.(position, tolerance);
      if (!trouve) return null;
      const cle = `${trouve.planId}:${trouve.calque}`;
      if (calqueVise?.cle !== cle) calqueVise = { cle, lignes: deps.lignesDe(trouve.planId, trouve.calque) };
      return { est: position.est, nord: position.nord, texte: `Calque « ${trouve.calqueNom || 'sans nom'} »`, traits: calqueVise.lignes };
    }
    const point = deps.accrocherSous ? deps.accrocherSous(b.accroche, position, tolerance, b.sommets.at(-1) ?? null) : deps.pointSousLeDoigt(position, tolerance);
    if (!point) return null;
    const dernier = b.sommets.at(-1);
    return { est: point.est, nord: point.nord, texte: point.nom || '', traits: dernier ? [[dernier, point]] : [] };
  }

  /** Sommets avec leur FE : tapé, calculé par la pente tapée (0.267.0), sinon interpolé entre deux FE (0.266.0, marqué « interpole »). */
  /** Z de la surface de référence du brouillon (0.428.0, n° 102 : profondeur seule), ou null sans surface. */
  function terrainDuBrouillon() {
    return etat.brouillon.surfaceId ? deps.altitudeDe(etat.brouillon.surfaceId) ?? null : null;
  }

  function sommetsAvecFe(sommets) {
    const terrainEn = terrainDuBrouillon();
    const calcules = fesDuTrace(entreesAvecProfondeur(sommets.map((s) => ({ est: s.est, nord: s.nord, fe: nombreTape(s.fe), pente: nombreTape(s.pente), prof: terrainEn ? nombreTape(s.prof) : null })), terrainEn));
    return sommets.map((s, k) => {
      const d = k > 0 ? nombreTape(s.diametre) : null; // 0.414.0 (n° 66) : Ø du tronçon tapé en mm
      return { est: s.est, nord: s.nord, fe: calcules[k].fe, ...(calcules[k].source === 'interpole' ? { interpole: true } : {}), ...(d != null ? { diametre: d / 1000 } : {}) };
    });
  }

  /** Surface de référence proposée (0.414.0, n° 66) : le terrain Swisstopo du projet s'il y en a un, tant qu'on n'a rien choisi. */
  function proposerSurface() {
    const b = etat.brouillon;
    if (b.surfaceTouchee || b.surfaceId) return;
    const swisstopo = deps.surfaces().find((s) => s.type === 'swisstopo');
    if (swisstopo) b.surfaceId = swisstopo.id;
  }

  /** Nom proposé (0.267.0) tant que le nom n'a pas été tapé : « type-n », premier numéro libre. */
  function proposerNom() {
    const b = etat.brouillon;
    if (!b.nomTouche) b.nom = nomProposeReseau(b.type, liste().map((r) => r.nom));
  }

  function lireBrouillon(sommets = etat.brouillon.sommets, nom = etat.brouillon.nom.trim()) {
    const b = etat.brouillon;
    const t = b.tranchee;
    const typeCree = types().find((t) => t.cle === b.type && t.ajoute);
    const reseau = nouveauReseau({
      type: b.type,
      nom,
      diametre: nombreTape(b.diametre) == null ? null : nombreTape(b.diametre) / 1000,
      sommets: sommetsAvecFe(sommets),
      tranchee: t.actif ? { hauteur: nombreTape(t.hauteur), largeur: nombreTape(t.largeur), talus: t.droit ? 0 : nombreTape(t.talus) } : null,
      surfaceId: b.surfaceId || null,
      source: b.mode,
    });
    if (typeCree) reseau.couleur = typeCree.couleur; // type créé par l'utilisateur : sa couleur suit le réseau
    return reseau;
  }

  /** 0.423.0 (n° 13) : « Enregistrer les changements » d'un réseau modifié : il garde sa place, son id et ses dossiers. */
  function enregistrerModification() {
    const b = etat.brouillon;
    const ancien = liste().find((r) => r.id === b.modifieId);
    if (!ancien) {
      deps.message('Ce réseau n\'existe plus (supprimé ?) : enregistré comme nouveau réseau', 4000);
      delete b.modifieId;
      enregistrer();
      return;
    }
    const neuf = lireBrouillon(b.sommets, b.nom.trim());
    const erreur = erreurReseau(neuf);
    if (erreur) {
      alert(`Changements non enregistrés : ${erreur}`);
      return;
    }
    if (liste().some((r) => r !== ancien && r.nom === neuf.nom)) {
      alert(`Changements non enregistrés : le nom « ${neuf.nom} » existe déjà.`);
      return;
    }
    // Ce que l'écran ne montre pas (dossiers, couleur d'un type d'un autre projet…) est gardé ; le reste est remplacé.
    const remplace = { ...ancien, ...neuf, id: ancien.id, source: ancien.source };
    if (!neuf.couleur && ancien.type === neuf.type && ancien.couleur) remplace.couleur = ancien.couleur;
    if (!neuf.couleur && ancien.type !== neuf.type) delete remplace.couleur;
    remplace.sommets = neuf.sommets.map((s, k) => ({ ...s, ...(b.sommets[k]?.nom != null ? { nom: b.sommets[k].nom } : {}) }));
    liste().splice(liste().indexOf(ancien), 1, remplace);
    etat.selectionId = remplace.id;
    etat.abscisse = Math.min(etat.abscisse, longueurReseau(remplace));
    etat.brouillon = { ...brouillonVide(), type: remplace.type, accroche: b.accroche };
    etat.vue = 'voir';
    deps.modifie();
    deps.message(`Réseau « ${remplace.nom} » modifié`, 2500);
    afficher();
  }

  function enregistrer() {
    const b = etat.brouillon;
    if (b.modifieId) {
      enregistrerModification();
      return;
    }
    // « Par calque » (0.266.0) : un réseau par tronçon, nommés « nom-1 », « nom-2 »… s'il y en a plusieurs.
    const listes = b.mode === 'calque' ? b.troncons.map((t) => t.sommets) : [b.sommets];
    if (listes.length === 0) {
      alert('Réseau non enregistré : touche d\'abord une ligne du calque.');
      return;
    }
    const base = b.nom.trim();
    // Plusieurs tronçons : nom tapé → « nom-1 », « nom-2 »… ; nom proposé → numéros libres à la suite (EU-3, EU-4…).
    const nomsPris = liste().map((r) => r.nom);
    const nomDe = (k) => (listes.length === 1 ? base : b.nomTouche ? `${base}-${k + 1}` : nomProposeReseau(b.type, nomsPris, k));
    const reseaux = listes.map((sommets, k) => lireBrouillon(sommets, nomDe(k)));
    for (const [k, reseau] of reseaux.entries()) {
      const erreur = erreurReseau(reseau);
      if (erreur) {
        alert(`Réseau non enregistré${listes.length > 1 ? ` (tronçon ${k + 1})` : ''} : ${erreur}`);
        return;
      }
      if (liste().some((r) => r.nom === reseau.nom)) {
        alert(`Réseau non enregistré : le nom « ${reseau.nom} » existe déjà.`);
        return;
      }
    }
    liste().push(...reseaux);
    const reseau = reseaux[0];
    etat.selectionId = reseau.id;
    etat.abscisse = longueurReseau(reseau) / 2;
    etat.brouillon = { ...brouillonVide(), type: etat.brouillon.type, mode: etat.brouillon.mode, accroche: etat.brouillon.accroche };
    etat.vue = 'voir';
    deps.modifie();
    deps.message(reseaux.length > 1 ? `${reseaux.length} réseaux enregistrés (${reseaux[0].nom} … ${reseaux.at(-1).nom})` : `Réseau « ${reseau.nom} » enregistré`, 2500);
    afficher();
  }

  /**
   * « Ajouter » du formulaire « ＋ Type » : dans le projet, ou (case « Pour tous les projets », 0.423.0, n° 13) dans les
   * listes partagées par Drive, avec le code de sécurité. Un type du projet ajouté « pour tous les projets » y passe.
   */
  async function ajouterType() {
    const nt = etat.nouveauType;
    const nom = nt?.nom.trim() ?? '';
    if (!nom) {
      deps.message('Tape d\'abord le nom du type', 3000);
      return;
    }
    const meme = (t) => t.cle.toLowerCase() === nom.toLowerCase();
    const projet = deps.projet();
    const existant = types().find(meme);
    const duProjet = existant?.ajoute && !existant.partage;
    if (existant && !(nt.partage && duProjet)) {
      deps.message(`Le type « ${existant.cle} » existe déjà${existant.partage ? ' (pour tous les projets)' : ''}`, 3000);
      return;
    }
    if (nt.partage) {
      if (!(await demanderCode('Type de réseau pour tous les projets'))) return;
      const listes = lireListesPartagees();
      ecrireListesPartagees({ ...listes, typesReseau: nettoyerTypesReseau([...(listes.typesReseau ?? []), { cle: duProjet ? existant.cle : nom, couleur: nt.couleur }]) });
      if (duProjet) projet.typesReseau = (projet.typesReseau ?? []).filter((t) => !meme(t));
    } else projet.typesReseau = [...(projet.typesReseau ?? []), { cle: nom, couleur: nt.couleur }];
    etat.brouillon.type = duProjet ? existant.cle : nom;
    etat.nouveauType = null;
    deps.modifie();
    deps.message(nt.partage ? `Type « ${nom} » ajouté pour tous les projets (Drive)` : `Type « ${nom} » ajouté au projet`, 3000);
    afficher();
  }

  /** ✕ d'un type ajouté (0.423.0, n° 13) : retiré du projet, ou des listes partagées (code de sécurité). Les réseaux déjà faits gardent leur couleur. */
  async function retirerType(cle) {
    const t = types().find((x) => x.ajoute && x.cle === cle);
    if (!t) return;
    const projet = deps.projet();
    const utilises = liste().filter((r) => r.type === cle).length;
    if (!confirm(`Retirer le type « ${cle} »${t.partage ? ' pour tous les projets' : ' de ce projet'} ?${utilises ? ` Les ${utilises} réseau${utilises > 1 ? 'x' : ''} de ce type le gardent.` : ''}`)) return;
    if (t.partage) {
      if (!(await demanderCode('Type de réseau pour tous les projets'))) return;
      const listes = lireListesPartagees();
      ecrireListesPartagees({ ...listes, typesReseau: (listes.typesReseau ?? []).filter((x) => x.cle !== cle) });
    } else {
      projet.typesReseau = (projet.typesReseau ?? []).filter((x) => x.cle !== cle);
      deps.modifie();
    }
    // Les réseaux de ce type gardent leur couleur (elle n'est plus dans la liste des types).
    for (const r of liste()) if (r.type === cle && !r.couleur) { r.couleur = t.couleur; deps.modifie(); }
    if (etat.brouillon.type === cle) etat.brouillon.type = TYPES_RESEAU[1].cle;
    afficher();
  }

  // --- Clics et champs de l'écran ---
  conteneur.addEventListener('click', (evenement) => {
    const bb = evenement.target.closest('.barre-dessin-mesure button'); // 0.484.0 (n° 156)
    if (bb && deps.barreSouris?.()?.clic(bb)) return;
    const bouton = evenement.target.closest('[data-action]');
    if (!bouton) return;
    const { action, valeur, id } = bouton.dataset;
    const b = etat.brouillon;
    switch (action) {
      case 'vue-reseaux': etat.vue = valeur; break;
      case 'mode-reseau': b.mode = valeur; b.sommets = []; b.troncons = []; b.message = ''; break;
      case 'accroche-reseau': b.accroche = valeur; break;
      case 'meme-pente': {
        // 0.267.0 : la même pente que le segment d'avant (tapée ou calculée).
        const t = bouton.dataset.troncon;
        const sommets = t != null ? b.troncons[Number(t)].sommets : b.sommets;
        const k = Number(bouton.dataset.index);
        const terrainEn = terrainDuBrouillon();
        const calcules = fesDuTrace(entreesAvecProfondeur(sommets.map((q) => ({ est: q.est, nord: q.nord, fe: nombreTape(q.fe), pente: nombreTape(q.pente), prof: terrainEn ? nombreTape(q.prof) : null })), terrainEn));
        const avant = calcules[k - 1]?.pente;
        if (avant == null) {
          deps.message('Pas de pente connue sur le segment d\'avant', 2500);
          return;
        }
        sommets[k].pente = String(avant);
        sommets[k].fe = '';
        sommets[k].prof = '';
        break;
      }
      case 'type-reseau': b.type = valeur; break;
      case 'nouveau-type-reseau': etat.nouveauType = { nom: '', couleur: '#9333ea', partage: false }; break;
      case 'type-partage-reseau': if (etat.nouveauType) etat.nouveauType.partage = !etat.nouveauType.partage; break;
      case 'retirer-type-reseau': retirerType(valeur); return;
      case 'modifier-reseau': {
        // 0.423.0 (n° 13) : le réseau est remis dans « Créer » (points, FE, Ø, tranchée…) ; on peut ajouter des points au bout.
        const r = liste().find((x) => x.id === id);
        if (!r) return;
        etat.brouillon = { ...brouillonVide(), ...champsDuReseau(r), mode: 'points', accroche: b.accroche, nomTouche: true, surfaceTouchee: true, modifieId: r.id, nomAvant: r.nom, message: 'Touche le plan pour ajouter un point au bout' };
        etat.nouveauType = null;
        etat.vue = 'creer';
        break;
      }
      case 'abandonner-modif-reseau':
        etat.brouillon = { ...brouillonVide(), type: b.type, accroche: b.accroche };
        etat.vue = 'voir';
        break;
      case 'annuler-type-reseau': etat.nouveauType = null; break;
      case 'ajouter-type-reseau': ajouterType(); return;
      case 'coupe-sommet-reseau': {
        const r = choisi();
        if (!r) return;
        etat.abscisse = abscissesDesSommets(r)[Number(valeur)] ?? 0;
        break;
      }
      case 'tranchee-reseau': b.tranchee.actif = !b.tranchee.actif; break;
      case 'bords-droits-reseau': b.tranchee.droit = !b.tranchee.droit; break;
      case 'enlever-point-reseau': b.sommets.pop(); break;
      case 'recommencer-reseau': b.sommets = []; b.troncons = []; b.message = ''; break;
      case 'enregistrer-reseau': enregistrer(); return;
      case 'choisir-reseau': etat.selectionId = id; etat.commune = null; etat.abscisse = longueurReseau(tous().find((r) => r.id === id)) / 2; break;
      case 'coupe-reseau': etat.coupe = valeur; break;
      case 'afficher-reseau': etat.afficher[valeur] = !etat.afficher[valeur]; break;
      case 'cible-reseau':
        etat.cible = valeur;
        if (valeur !== 'axe' && !valeur.startsWith('commune') && etat.altitude === 'fe') etat.altitude = 'fond'; // un bord de fond de tranchée : par défaut l'altitude du fond
        break;
      case 'altitude-reseau': etat.altitude = valeur; break;
      case 'implanter-reseau': {
        const r = choisi();
        // 0.434.0 (n° 76) : bord du fond ou haut du talus de la tranchée commune.
        const tc = String(etat.cible).startsWith('commune') ? communeAImplanter() : null;
        if (tc) {
          const axe = liste().find((x) => x.id === tc.commune.reseaux[0]);
          const ligne = ligneAImplanterCommune(liste(), tc.commune, etat.cible, axe?.surfaceId ? deps.altitudeDe(axe.surfaceId) : null);
          if (!ligne) {
            deps.message('Il manque un réseau de la tranchée commune', 3500);
            return;
          }
          deps.implanter({ ...ligne, reseauId: axe.id });
          return;
        }
        const ligne = r ? ligneAImplanterDuReseau(r, etat.cible, etat.altitude) : null;
        if (!ligne) {
          deps.message('Ce choix demande une tranchée', 3500);
          return;
        }
        deps.implanter({ ...ligne, reseauId: r.id });
        return;
      }
      case 'abscisse-reseau': etat.abscisse = Math.max(0, etat.abscisse + Number(valeur)); break;
      // 0.427.0 (n° 76) : tranchée commune en escalier.
      case 'nouvelle-commune': etat.commune = { autres: [], marge: '', lit: '', talus: '' }; break;
      case 'annuler-commune': etat.commune = null; break;
      case 'commune-reseau': {
        if (!etat.commune) return;
        const a = etat.commune.autres;
        if (a.includes(id)) a.splice(a.indexOf(id), 1);
        else a.push(id);
        break;
      }
      case 'enregistrer-commune': enregistrerCommune(); return;
      case 'supprimer-commune': {
        const c = communes().find((x) => x.id === id);
        if (!c || !confirm(`Supprimer la tranchée commune « ${c.nom} » ? Les réseaux restent.`)) return;
        communes().splice(communes().indexOf(c), 1);
        deps.modifie();
        break;
      }
      case 'supprimer-reseau': {
        const r = liste().find((x) => x.id === id);
        if (!r || !confirm(`Supprimer le réseau « ${r.nom} » ?`)) return;
        liste().splice(liste().indexOf(r), 1);
        // Tranchée commune : le réseau en sort ; avec un seul réseau, elle n'a plus de sens.
        for (const c of [...communes()]) {
          c.reseaux = c.reseaux.filter((x) => x !== r.id);
          if (c.reseaux.length < 2) communes().splice(communes().indexOf(c), 1);
        }
        etat.selectionId = null;
        deps.modifie();
        break;
      }
      default: return;
    }
    afficher();
  });

  /**
   * FE interpolés mis à jour sur place pendant la frappe (0.266.0) : sans redessiner l'écran (le clavier reste ouvert).
   * Le FE interpolé est écrit en gris italique dans le champ vide (texte d'exemple) avec « interpolé » à côté.
   */
  function majInterpoles(sommets, troncon) {
    // Les textes d'exemple (FE et pentes calculés) du tableau refait, recopiés dans les champs en place (le champ tapé garde la main).
    const modele = document.createElement('div');
    modele.innerHTML = tableauPoints(sommets, troncon, '', terrainDuBrouillon());
    const filtre = troncon != null ? `[data-troncon="${troncon}"]` : ':not([data-troncon])';
    for (const champ of conteneur.querySelectorAll(`:is([data-champ="fe-point-reseau"], [data-champ="pente-point-reseau"], [data-champ="prof-point-reseau"])${filtre}`)) {
      const neuf = modele.querySelector(`[data-champ="${champ.dataset.champ}"][data-index="${champ.dataset.index}"]`);
      if (!neuf) continue;
      champ.placeholder = neuf.placeholder;
      champ.className = neuf.className;
      const note = champ.parentElement.querySelector('.note-interpole');
      const noteNeuve = neuf.parentElement.querySelector('.note-interpole');
      if (note && noteNeuve) {
        note.hidden = noteNeuve.hidden;
        note.textContent = noteNeuve.textContent;
      }
    }
  }

  // Champs : on retient ce qui est tapé sans redessiner (le clavier reste ouvert).
  conteneur.addEventListener('input', (evenement) => {
    const champ = evenement.target.dataset?.champ;
    const b = etat.brouillon;
    const v = evenement.target.value;
    if (champ === 'nom-reseau') {
      b.nom = v;
      b.nomTouche = v.trim() !== ''; // effacé : le nom proposé revient au prochain affichage
    } else if (champ === 'diametre-reseau') b.diametre = v;
    else if (champ === 'nom-type-reseau' && etat.nouveauType) etat.nouveauType.nom = v;
    else if (champ === 'couleur-type-reseau' && etat.nouveauType) etat.nouveauType.couleur = v;
    else if (champ === 'diametre-point-reseau') {
      const t = evenement.target.dataset.troncon;
      const sommets = t != null ? b.troncons[Number(t)].sommets : b.sommets;
      sommets[Number(evenement.target.dataset.index)].diametre = v;
    }
    else if (champ === 'hauteur-tranchee') b.tranchee.hauteur = v;
    else if (champ === 'largeur-tranchee') b.tranchee.largeur = v;
    else if (champ === 'talus-tranchee') b.tranchee.talus = v;
    else if (['marge-commune', 'lit-commune', 'talus-commune'].includes(champ) && etat.commune) etat.commune[champ.replace('-commune', '')] = v;
    else if (champ === 'fe-point-reseau' || champ === 'pente-point-reseau' || champ === 'prof-point-reseau') {
      // 0.267.0 : FE OU pente pour un point : taper l'un vide l'autre ; 0.428.0 (n° 102) : OU la profondeur.
      const t = evenement.target.dataset.troncon;
      const k = Number(evenement.target.dataset.index);
      const sommets = t != null ? b.troncons[Number(t)].sommets : b.sommets;
      const cle = champ.replace('-point-reseau', '');
      sommets[k][cle] = v;
      if (v.trim() !== '') {
        for (const autre of ['fe', 'pente', 'prof'].filter((x) => x !== cle)) {
          sommets[k][autre] = '';
          const champAutre = evenement.target.closest('tr')?.querySelector(`[data-champ="${autre}-point-reseau"]`);
          if (champAutre) champAutre.value = '';
        }
      }
      majInterpoles(sommets, t);
    }
    else if (champ === 'abscisse-reseau') {
      etat.abscisse = Number(v);
      const { coupeSvg } = construireCoupe();
      const zone = conteneur.querySelector('.svg-coupe-reseau')?.parentElement;
      if (zone) zone.innerHTML = coupeSvg;
      deps.majPlan();
    }
  });
  conteneur.addEventListener('change', (evenement) => {
    if (deps.barreSouris?.()?.changer(evenement.target)) return; // 0.484.0 : angle tapé de l'Ortho
    const champ = evenement.target.dataset?.champ;
    if (champ === 'surface-reseau') {
      etat.brouillon.surfaceId = evenement.target.value;
      etat.brouillon.surfaceTouchee = true;
      afficher(); // 0.428.0 (n° 102) : la colonne « Prof. » suit la surface de référence
    }
    else if (champ === 'diametre-troncon-reseau') {
      // 0.414.0 (n° 66) : Ø d'un tronçon d'un réseau déjà enregistré (vide = celui du réseau).
      const r = choisi();
      const s = r?.source === 'leve' ? null : r?.sommets[Number(evenement.target.dataset.index)];
      if (!s) return;
      const d = nombreTape(evenement.target.value);
      if (d != null && d <= 0) {
        deps.message('Le diamètre doit être plus grand que 0', 3000);
        afficher();
        return;
      }
      if (d == null) delete s.diametre;
      else s.diametre = d / 1000;
      deps.modifie();
      afficher();
    }
    else if (champ === 'diametre-liste-reseau' && evenement.target.value) {
      // 0.267.0 : diamètre choisi dans la liste (celle du Levé chantier) ; on peut toujours le taper.
      etat.brouillon.diametre = evenement.target.value;
      afficher();
    }
    else if (champ === 'reseau-implanter') {
      etat.selectionId = evenement.target.value;
      if (!choisi()?.tranchee && !etat.cible.startsWith('commune')) { etat.cible = 'axe'; if (etat.altitude === 'fond') etat.altitude = 'fe'; }
      if (etat.cible.startsWith('commune') && !trancheeCommuneDe(communes(), choisi()?.id)) etat.cible = 'axe';
      afficher();
    }
    else if (champ === 'abscisse-reseau') afficher(); // le curseur est lâché : le texte à côté se met à jour
  });

  return { afficher, toucher, viser, donneesPlan };
}
