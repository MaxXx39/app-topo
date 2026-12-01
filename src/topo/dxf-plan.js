// Lecture d'un plan DXF (AutoCAD, Mensura) pour l'afficher en fond de plan : lignes, polylignes,
// arcs, cercles, courbes, textes, aplats, points, avec leurs calques et leurs couleurs.
// (Les surfaces en faces 3D d'un DXF se lisent ailleurs : voir dxf-lecture.js.)
//
// Le DXF est une suite de paires de lignes : un code (nombre) puis une valeur.
// Coordonnées : X = Est, Y = Nord, Z = altitude (m), sans aucune conversion : le plan doit être en
// MN95 (préparé au bureau). Les arcs et les courbes sont découpés en petits segments.
// Pour garder des nombres courts (et précis à l'écran), les coordonnées sont rangées par rapport
// à une origine (le coin sud-ouest du plan, arrondi au mètre), au millimètre.
//
// Résultat (rangé tel quel dans le projet) :
// { nom, origine: { est, nord }, bornes: { estMin, nordMin, estMax, nordMax },
//   calques: [{ nom, couleur ('#rrggbb'), visible }],
//   contenu: {
//     traits:  [{ c (n° du calque), k (couleur, ou null = celle du calque), p: [x, y, x, y…], f (fermé), z: [z…] (si 3D) }],
//     pleins:  [{ c, k, p, h }],                               (aplats : SOLID, TRACE ; hachures HATCH
//              depuis 0.107.3 : h = nombre de points de chaque contour, dessinées en aplat transparent)
//     cercles: [{ c, k, x, y, r }],
//     textes:  [{ c, k, x, y, h (hauteur), a (angle °), t (texte), ah (0 gauche, 1 centre, 2 droite), av (0 ligne de base, 1 bas, 2 milieu, 3 haut) }],
//     points:  [{ c, k, x, y, z }],
//   },
//   compte: { objets, ignores: { TYPE: nombre } } }

// Pas maximal entre deux points d'un arc découpé (degrés).
const PAS_ARC = 10;
// Profondeur maximale des blocs dans les blocs.
const PROFONDEUR_BLOCS = 6;

/**
 * Texte d'un fichier DXF à partir de ses octets : les DXF récents (AutoCAD 2007 et après) sont
 * en UTF-8, les plus anciens dans le jeu de caractères de Windows (accents).
 */
export function texteDuDxf(octets) {
  const debut = new TextDecoder('latin1').decode(octets.subarray(0, 4000));
  const version = /\$ACADVER\s*\r?\n\s*1\s*\r?\n\s*AC(\d+)/.exec(debut)?.[1];
  const ancien = version && Number(version) < 1021;
  return new TextDecoder(ancien ? 'windows-1252' : 'utf-8').decode(octets);
}

/**
 * Vrai si les bornes du plan sont en Suisse en MN95 (Est 2 480 000 à 2 840 000 m,
 * Nord 1 070 000 à 1 300 000 m). Sinon, le plan est sans doute en coordonnées locales.
 */
export function estEnMn95(bornes) {
  return Boolean(bornes) && bornes.estMin >= 2480000 && bornes.estMax <= 2840000 && bornes.nordMin >= 1070000 && bornes.nordMax <= 1300000;
}

/**
 * Lit un plan DXF. Renvoie { plan } ou { erreur } (message compréhensible).
 * xrefs (0.280.0, calage de plans) : Map(nom du fichier en minuscules, sans dossier ni extension → texte DXF) ; un xref
 * VIDE du plan (bloc « référence externe ») est rempli avec ce fichier, ses calques nommés « xref|calque » comme dans
 * AutoCAD. plan.compte.xrefs = [{ nom, chemin, etat ('present' | 'lu' | 'introuvable'), objets }].
 * annotations (0.281.0, calage de plans seulement) : cotations (DIMENSION, dessinées par leur bloc) et lignes de repère
 * (LEADER) sont lues, marquées s = 'DIMENSION' / 'LEADER' pour que le nettoyage puisse les retirer. Ailleurs dans
 * Topo, elles restent ignorées comme avant.
 */
export function lirePlanDxf(texte, nom = 'plan.dxf', { xrefs = new Map(), annotations = false, precision = 1000 } = {}) {
  if (texte.startsWith('AutoCAD Binary DXF')) return { erreur: 'DXF binaire : enregistre le fichier en DXF « texte » (ASCII)' };
  const paires = lirePaires(texte);
  if (paires.length === 0) return { erreur: 'fichier vide ou illisible' };
  const sections = lireSections(paires);
  if (!sections.ENTITIES) return { erreur: 'pas de section ENTITIES : ce n\'est pas un dessin DXF' };

  const calquesLus = lireCalques(sections.TABLES ?? []);
  const blocs = lireBlocs(sections.BLOCKS ?? []);
  const infosXrefs = remplirXrefs(blocs, calquesLus, xrefs);
  const lecteur = creerLecteur(calquesLus, { annotations, precision });
  for (const entite of decouperEntites(sections.ENTITIES)) lecteur.ajouter(entite, blocs, identite(), 0);
  const plan = lecteur.terminer(nom);
  if (infosXrefs.length) plan.compte.xrefs = infosXrefs;
  return { plan };
}

/** Nom d'un fichier sans dossier (chemins Windows ou non) ni extension, en minuscules : « ..\\Archi\\Murs.dwg » → « murs ». */
export function nomXref(chemin) {
  return String(chemin ?? '').split(/[\\/]/).pop().replace(/\.[^.]*$/, '').trim().toLowerCase();
}

/**
 * Xrefs du plan : un bloc « référence externe » (drapeau 4) vide est rempli avec le fichier fourni (entités, blocs et
 * calques de ce fichier ; calques préfixés « nom du xref| »). Renvoie la liste des xrefs et leur état.
 */
function remplirXrefs(blocs, calquesLus, xrefs) {
  const infos = [];
  for (const [nomBloc, bloc] of blocs) {
    if (!bloc.xref) continue;
    const info = { nom: nomBloc, chemin: bloc.xref, etat: 'present', objets: bloc.entites.length };
    if (bloc.entites.length === 0) {
      const texte = xrefs.get(nomXref(bloc.xref)) ?? xrefs.get(nomBloc.toLowerCase());
      if (texte === undefined) info.etat = 'introuvable';
      else {
        const sections = lireSections(lirePaires(texte));
        const prefixe = `${nomBloc}|`;
        for (const [nomCalque, calque] of lireCalques(sections.TABLES ?? [])) {
          if (nomCalque !== '0') calquesLus.set(prefixe + nomCalque, calque);
        }
        bloc.entites = decouperEntites(sections.ENTITIES ?? []);
        bloc.blocs = lireBlocs(sections.BLOCKS ?? []); // blocs propres au fichier du xref
        bloc.prefixe = prefixe;
        info.etat = 'lu';
        info.objets = bloc.entites.length;
      }
    }
    infos.push(info);
  }
  return infos;
}

// ---------------------------------------------------------------------------------------------
// Découpage du fichier

/** Paires { code (nombre), valeur (texte) }. */
export function lirePaires(texte) {
  const lignes = texte.split(/\r?\n/);
  const paires = [];
  for (let i = 0; i + 1 < lignes.length; i += 2) {
    const code = Number(lignes[i].trim());
    if (!Number.isInteger(code)) continue;
    paires.push({ code, valeur: lignes[i + 1].replace(/\s+$/, '') });
  }
  return paires;
}

/** Paires de chaque section, par nom (HEADER, TABLES, BLOCKS, ENTITIES…). */
export function lireSections(paires) {
  const sections = {};
  let nom = null;
  let debut = 0;
  for (let i = 0; i < paires.length; i++) {
    const { code, valeur } = paires[i];
    if (code === 0 && valeur.trim() === 'SECTION' && paires[i + 1]?.code === 2) {
      nom = paires[i + 1].valeur.trim();
      debut = i + 2;
    } else if (code === 0 && valeur.trim() === 'ENDSEC' && nom) {
      sections[nom] = paires.slice(debut, i);
      nom = null;
    }
  }
  return sections;
}

/** Entités d'une liste de paires : { type, paires } (paires dans l'ordre, sans le code 0). */
export function decouperEntites(paires) {
  const entites = [];
  let courante = null;
  for (const paire of paires) {
    if (paire.code === 0) {
      courante = { type: paire.valeur.trim(), paires: [] };
      entites.push(courante);
    } else if (courante) {
      courante.paires.push(paire);
    }
  }
  // Polylignes à l'ancienne (POLYLINE) : on range les VERTEX qui suivent dans la polyligne.
  const regroupees = [];
  for (let i = 0; i < entites.length; i++) {
    const entite = entites[i];
    if (entite.type === 'POLYLINE') {
      entite.sommets = [];
      while (entites[i + 1] && entites[i + 1].type === 'VERTEX') entite.sommets.push(entites[++i]);
      if (entites[i + 1]?.type === 'SEQEND') i++;
    }
    regroupees.push(entite);
  }
  return regroupees;
}

/** Première valeur d'un code (texte), ou "parDefaut". */
function valeur(entite, code, parDefaut = undefined) {
  const paire = entite.paires.find((p) => p.code === code);
  return paire ? paire.valeur.trim() : parDefaut;
}

/** Première valeur d'un code (nombre), ou "parDefaut". */
function nombre(entite, code, parDefaut = 0) {
  const lu = Number(valeur(entite, code));
  return Number.isFinite(lu) ? lu : parDefaut;
}

/** Toutes les valeurs d'un code, dans l'ordre (nombres). */
function nombres(entite, code) {
  return entite.paires.filter((p) => p.code === code).map((p) => Number(p.valeur));
}

/** Calques de la table LAYER : Map(nom -> { couleur, visible }). */
export function lireCalques(paires) {
  const calques = new Map();
  for (const entite of decouperEntites(paires)) {
    if (entite.type !== 'LAYER') continue;
    const nom = valeur(entite, 2);
    if (!nom) continue;
    const aci = nombre(entite, 62, 7);
    const vraie = valeur(entite, 420);
    // Couleur négative : calque éteint ; drapeau 1 : calque gelé.
    const visible = aci >= 0 && (nombre(entite, 70) & 1) === 0;
    calques.set(nom, { couleur: vraie ? couleurVraie(Number(vraie)) : couleurAci(Math.abs(aci)), visible });
  }
  return calques;
}

/** Blocs : Map(nom -> { base: { x, y }, entites }). */
export function lireBlocs(paires) {
  const blocs = new Map();
  let bloc = null;
  for (const entite of decouperEntites(paires)) {
    if (entite.type === 'BLOCK') {
      bloc = { base: { x: nombre(entite, 10), y: nombre(entite, 20) }, entites: [] };
      // Référence externe (xref, drapeau 4 du code 70) : chemin du fichier en code 1 (0.280.0).
      if (nombre(entite, 70) & 4) bloc.xref = valeur(entite, 1, '') || valeur(entite, 2, '');
      blocs.set(valeur(entite, 2, ''), bloc);
    } else if (entite.type === 'ENDBLK') {
      bloc = null;
    } else if (bloc) {
      bloc.entites.push(entite);
    }
  }
  return blocs;
}

// ---------------------------------------------------------------------------------------------
// Transformations (blocs insérés) : x' = a·x + b·y + e ; y' = c·x + d·y + f

const identite = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

function composer(t, u) {
  return {
    a: t.a * u.a + t.b * u.c,
    b: t.a * u.b + t.b * u.d,
    c: t.c * u.a + t.d * u.c,
    d: t.c * u.b + t.d * u.d,
    e: t.a * u.e + t.b * u.f + t.e,
    f: t.c * u.e + t.d * u.f + t.f,
  };
}

const appliquer = (t, x, y) => [t.a * x + t.b * y + t.e, t.c * x + t.d * y + t.f];
const echelleDe = (t) => Math.sqrt(Math.abs(t.a * t.d - t.b * t.c));
const angleDe = (t) => (Math.atan2(t.c, t.a) * 180) / Math.PI;

// ---------------------------------------------------------------------------------------------
// Géométrie

/** Points d'un arc de cercle (centre, rayon, angles en degrés, sens trigonométrique). */
function pointsArc(cx, cy, r, debutDeg, finDeg) {
  let balayage = finDeg - debutDeg;
  while (balayage <= 0) balayage += 360;
  const n = Math.max(2, Math.ceil(balayage / PAS_ARC));
  const points = [];
  for (let i = 0; i <= n; i++) {
    const angle = ((debutDeg + (balayage * i) / n) * Math.PI) / 180;
    points.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  return points;
}

/**
 * Réglages d'une hachure (0.378.0, demande du 01.12 : retrouver les hachures à l'export DXF) :
 * { nom ('SOLID', 'ANSI31'…), plein (aplat), angle (°), echelle, motif: [{ a (°), bx, by, ox, oy, t: [tirets] }] }.
 * Le motif est celui écrit dans le DXF (pour un motif connu d'AutoCAD, il est aussi redéfini là-bas par son nom).
 * Les paires suivent le DXF : 2 (nom), 70 (1 = aplat), puis après les contours 76 (type), 52 (angle), 41 (échelle),
 * 78 (nombre de lignes du motif) et pour chaque ligne 53, 43, 44, 45, 46, 79 et ses tirets (49).
 */
export function reglagesHachure(paires) {
  const trouver = (code, depuis = 0) => paires.findIndex((p, i) => i >= depuis && p.code === code);
  const iNom = trouver(2);
  const nom = iNom >= 0 ? String(paires[iNom].valeur).trim().toUpperCase() || 'SOLID' : 'SOLID';
  const i70 = trouver(70);
  const plein = i70 >= 0 ? Number(paires[i70].valeur) === 1 : nom === 'SOLID';
  const reglages = { nom, plein, angle: 0, echelle: 1, motif: [] };
  const i91 = trouver(91);
  const i75 = i91 >= 0 ? trouver(75, i91) : -1;
  if (i75 < 0 || plein) return reglages;
  const nombre = (code, depuis, defaut) => {
    const i = trouver(code, depuis);
    return i >= 0 ? Number(paires[i].valeur) || defaut : defaut;
  };
  reglages.angle = nombre(52, i75, 0);
  reglages.echelle = nombre(41, i75, 1);
  const i78 = trouver(78, i75);
  if (i78 < 0) return reglages;
  let i = i78 + 1;
  const total = Number(paires[i78].valeur) || 0;
  for (let n = 0; n < total && i < paires.length; n++) {
    const ligne = { a: 0, bx: 0, by: 0, ox: 0, oy: 0, t: [] };
    const lire = (code, cle) => { if (paires[i]?.code === code) ligne[cle] = Number(paires[i++].valeur) || 0; };
    lire(53, 'a'); lire(43, 'bx'); lire(44, 'by'); lire(45, 'ox'); lire(46, 'oy');
    const tirets = paires[i]?.code === 79 ? Number(paires[i++].valeur) || 0 : 0;
    for (let k = 0; k < tirets && paires[i]?.code === 49; k++) ligne.t.push(Number(paires[i++].valeur) || 0);
    reglages.motif.push(ligne);
  }
  return reglages;
}

/**
 * Contours d'une hachure (HATCH) : [[[x, y]…], …] dans le repère de l'entité. Les paires suivent
 * l'ordre du DXF : 91 (nombre de contours), puis pour chaque contour 92 (type : 2 = polyligne,
 * sinon des arêtes : 1 ligne, 2 arc, 3 ellipse, 4 courbe), ses sommets ou ses arêtes, 97 et les
 * liens vers les objets d'origine (330). Le motif (traits du motif) n'est pas lu.
 */
export function contoursHachure(paires) {
  let i = paires.findIndex((p) => p.code === 91);
  if (i < 0) return [];
  const nombreContours = Number(paires[i].valeur) || 0;
  i++;
  const code = () => paires[i]?.code;
  const lire = () => Number(paires[i++]?.valeur) || 0;
  /** Avance jusqu'au prochain code "voulu" (sans dépasser les codes "arret"), vrai si trouvé. */
  const allerA = (voulu, arret = []) => {
    while (i < paires.length && code() !== voulu) {
      if (arret.includes(code())) return false;
      i++;
    }
    return i < paires.length;
  };
  const contours = [];
  for (let n = 0; n < nombreContours; n++) {
    if (!allerA(92)) break;
    const type = lire();
    const points = [];
    if (type & 2) {
      // Polyligne : 72 (renflements ?), 73 (fermée), 93 (nombre de sommets), puis 10 / 20 (/ 42).
      let avecRenflements = false;
      let nombreSommets = 0;
      while (i < paires.length && code() !== 10) {
        if (code() === 72) avecRenflements = lire() !== 0;
        else if (code() === 93) nombreSommets = lire();
        else i++;
      }
      const sommets = [];
      for (let k = 0; k < nombreSommets && code() === 10; k++) {
        const x = lire();
        const y = code() === 20 ? lire() : 0;
        const renflement = avecRenflements && code() === 42 ? lire() : 0;
        sommets.push({ x, y, renflement });
      }
      sommets.forEach((sommet, k) => {
        const suivant = sommets[(k + 1) % sommets.length];
        points.push(...pointsRenflement([sommet.x, sommet.y], [suivant.x, suivant.y], sommet.renflement));
      });
    } else {
      if (!allerA(93, [92])) break;
      const nombreAretes = lire();
      for (let a = 0; a < nombreAretes; a++) {
        if (!allerA(72, [92, 97])) break;
        const sorte = lire();
        const champs = {};
        const prendre = (codes) => {
          for (const c of codes) {
            if (code() === c) champs[c] = lire();
          }
        };
        if (sorte === 1) {
          prendre([10, 20, 11, 21]);
          points.push([champs[10] ?? 0, champs[20] ?? 0]);
        } else if (sorte === 2) {
          prendre([10, 20, 40, 50, 51, 73]);
          const [cx, cy, r, a0, a1] = [champs[10] ?? 0, champs[20] ?? 0, champs[40] ?? 0, champs[50] ?? 0, champs[51] ?? 0];
          // Sens horaire (73 = 0) : angles comptés à l'envers.
          const arc = champs[73] === 0 ? pointsArc(cx, cy, r, -a1, -a0).reverse() : pointsArc(cx, cy, r, a0, a1);
          points.push(...arc.slice(0, -1));
        } else if (sorte === 3) {
          prendre([10, 20, 11, 21, 40, 50, 51, 73]);
          const [cx, cy, ax, ay, rapport] = [champs[10] ?? 0, champs[20] ?? 0, champs[11] ?? 0, champs[21] ?? 0, champs[40] ?? 1];
          let debut = ((champs[50] ?? 0) * Math.PI) / 180;
          let fin = ((champs[51] ?? 360) * Math.PI) / 180;
          if (champs[73] === 0) [debut, fin] = [-fin, -debut];
          if (fin <= debut) fin += 2 * Math.PI;
          const nb = Math.max(8, Math.ceil(((fin - debut) * 180) / Math.PI / PAS_ARC));
          const morceau = [];
          for (let j = 0; j < nb; j++) {
            const t = debut + ((fin - debut) * j) / nb;
            morceau.push([cx + ax * Math.cos(t) - ay * rapport * Math.sin(t), cy + ay * Math.cos(t) + ax * rapport * Math.sin(t)]);
          }
          if (champs[73] === 0) morceau.reverse();
          points.push(...morceau);
        } else if (sorte === 4) {
          // Courbe : 94 (degré), 73, 74, 95 (nœuds), 96 (points de contrôle), 40…, 10 / 20…, puis
          // 97 (points d'ajustement) 11 / 21… et parfois 12 / 22, 13 / 23 (tangentes).
          let degre = 3;
          let nombreNoeuds = 0;
          let nombreControle = 0;
          while (i < paires.length && ![40, 10].includes(code())) {
            if (code() === 94) degre = lire();
            else if (code() === 95) nombreNoeuds = lire();
            else if (code() === 96) nombreControle = lire();
            else i++;
          }
          const noeuds = [];
          for (let k = 0; k < nombreNoeuds && code() === 40; k++) noeuds.push(lire());
          const controle = [];
          for (let k = 0; k < nombreControle && code() === 10; k++) {
            const x = lire();
            const y = code() === 20 ? lire() : 0;
            if (code() === 42) lire();
            controle.push([x, y]);
          }
          if (code() === 97) {
            const nombreAjustement = lire();
            for (let k = 0; k < nombreAjustement && code() === 11; k++) {
              lire();
              if (code() === 21) lire();
            }
          }
          for (const c of [12, 22, 13, 23]) if (code() === c) lire();
          points.push(...pointsSpline(degre, controle, noeuds));
        }
      }
    }
    // Points en double à la suite (bout d'une arête = début de la suivante) : on les enlève.
    const nettoyes = points.filter(([x, y], k) => k === 0 || Math.hypot(x - points[k - 1][0], y - points[k - 1][1]) > 1e-9);
    contours.push(nettoyes);
  }
  return contours;
}

/**
 * Points entre deux sommets d'une polyligne avec un « renflement » (bulge) : arc dont l'angle
 * vaut 4 × arctan(renflement), positif dans le sens trigonométrique. Sans le dernier point.
 * Le centre est sur la médiatrice de la corde, à la distance demi-corde × (1 − b²) / (2b),
 * côté gauche de la corde (côté droit si cette distance est négative).
 */
export function pointsRenflement([x1, y1], [x2, y2], renflement) {
  if (Math.abs(renflement) < 1e-9) return [[x1, y1]];
  const corde = Math.hypot(x2 - x1, y2 - y1);
  if (corde < 1e-12) return [[x1, y1]];
  const demi = corde / 2;
  const angle = 4 * Math.atan(renflement);
  const rayon = (demi * (1 + renflement * renflement)) / (2 * Math.abs(renflement));
  const distance = (demi * (1 - renflement * renflement)) / (2 * renflement);
  // Normale à gauche de la corde (sens P1 → P2), de longueur 1.
  const gx = -(y2 - y1) / corde;
  const gy = (x2 - x1) / corde;
  const cx = (x1 + x2) / 2 + gx * distance;
  const cy = (y1 + y2) / 2 + gy * distance;
  const depart = Math.atan2(y1 - cy, x1 - cx);
  const n = Math.max(2, Math.ceil(Math.abs((angle * 180) / Math.PI) / PAS_ARC));
  const points = [[x1, y1]];
  for (let i = 1; i < n; i++) {
    const a = depart + (angle * i) / n;
    points.push([cx + rayon * Math.cos(a), cy + rayon * Math.sin(a)]);
  }
  return points;
}

/** Points d'une courbe B-spline (degré, points de contrôle, nœuds), calculés par l'algorithme de De Boor. */
export function pointsSpline(degre, controle, noeuds) {
  if (controle.length < 2) return controle;
  if (noeuds.length !== controle.length + degre + 1 || degre < 1) return controle; // courbe mal décrite : on relie les points
  const debut = noeuds[degre];
  const fin = noeuds[controle.length];
  // Nombre de points : 8 par morceau de courbe, mais pas plus d'un tous les 2 cm (petites courbes).
  let longueur = 0;
  for (let i = 1; i < controle.length; i++) longueur += Math.hypot(controle[i][0] - controle[i - 1][0], controle[i][1] - controle[i - 1][1]);
  const n = Math.max(2, Math.min((controle.length - degre) * 8, Math.ceil(longueur / 0.02)));
  const points = [];
  for (let i = 0; i <= n; i++) {
    const u = Math.min(debut + ((fin - debut) * i) / n, fin - 1e-12 * Math.max(1, Math.abs(fin)));
    let k = degre;
    while (k < controle.length - 1 && u >= noeuds[k + 1]) k++;
    const d = [];
    for (let j = 0; j <= degre; j++) d.push([...controle[k - degre + j]]);
    for (let r = 1; r <= degre; r++) {
      for (let j = degre; j >= r; j--) {
        const gauche = noeuds[k - degre + j];
        const droite = noeuds[k + 1 + j - r];
        const alpha = droite - gauche === 0 ? 0 : (u - gauche) / (droite - gauche);
        d[j] = [(1 - alpha) * d[j - 1][0] + alpha * d[j][0], (1 - alpha) * d[j - 1][1] + alpha * d[j][1]];
      }
    }
    points.push(d[degre]);
  }
  return points;
}

// ---------------------------------------------------------------------------------------------
// Couleurs AutoCAD

const ACI_DE_BASE = { 1: '#ff0000', 2: '#ffff00', 3: '#00ff00', 4: '#00ffff', 5: '#0000ff', 6: '#ff00ff', 7: '#000000', 8: '#808080', 9: '#c0c0c0' };

/**
 * Couleur d'un numéro de couleur AutoCAD (1 à 255). La couleur 7 (blanc sur fond noir dans
 * AutoCAD) est dessinée en noir, le plan de l'appli ayant un fond clair. Les couleurs 10 à 249
 * sont approchées (teinte tous les 15°, 5 luminosités, pleine ou pâle).
 */
export function couleurAci(numero) {
  if (ACI_DE_BASE[numero]) return ACI_DE_BASE[numero];
  if (numero >= 250 && numero <= 255) {
    const gris = Math.round(51 + ((numero - 250) * (255 - 51)) / 5);
    return `#${gris.toString(16).padStart(2, '0').repeat(3)}`;
  }
  if (numero < 10 || numero > 249) return '#000000';
  const teinte = Math.floor((numero - 10) / 10) * 15;
  const rang = (numero - 10) % 10;
  const luminosite = [1, 1, 0.8, 0.8, 0.6, 0.6, 0.5, 0.5, 0.3, 0.3][rang];
  const pale = rang % 2 === 1;
  return hsvVersHex(teinte, pale ? 0.5 : 1, luminosite);
}

function hsvVersHex(teinte, saturation, valeurMax) {
  const f = (n) => {
    const k = (n + teinte / 60) % 6;
    return valeurMax - valeurMax * saturation * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return `#${[f(5), f(3), f(1)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
}

/** Couleur « vraie » (code 420, rouge × 65536 + vert × 256 + bleu). */
export function couleurVraie(rvb) {
  return `#${(rvb & 0xffffff).toString(16).padStart(6, '0')}`;
}

// ---------------------------------------------------------------------------------------------
// Lecture des entités

/** Symboles AutoCAD d'un texte : %%c → Ø, %%d → °, %%p → ±. */
export function symbolesTexte(texte) {
  return texte.replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').trim();
}

/** Texte d'un MTEXT sans ses codes de mise en forme ({\fArial;…}, \P = retour à la ligne…). */
export function texteSansMiseEnForme(texte) {
  return symbolesTexte(
    texte
      .replace(/\\P/g, ' ')
      .replace(/\\[ACcFfHhQTWp][^;]*;/g, '')
      .replace(/\\[LlOoKk]/g, '')
      .replace(/\\S([^;]*);/g, '$1')
      .replace(/[{}]/g, ''),
  );
}

/** Crée le lecteur qui accumule les objets du plan (coordonnées absolues). */
function creerLecteur(calquesLus, { annotations = false, precision = 1000 } = {}) {
  let sourceCourante = null; // 'DIMENSION' pendant la lecture du bloc d'une cotation (0.281.0)
  const calques = []; // [{ nom, couleur, visible }]
  const indexCalque = new Map();
  const brut = { traits: [], pleins: [], cercles: [], textes: [], points: [] };
  const ignores = {};
  let estMin = Infinity;
  let nordMin = Infinity;
  let estMax = -Infinity;
  let nordMax = -Infinity;
  const etendre = (x, y) => {
    estMin = Math.min(estMin, x);
    nordMin = Math.min(nordMin, y);
    estMax = Math.max(estMax, x);
    nordMax = Math.max(nordMax, y);
  };

  function numeroCalque(nom) {
    if (!indexCalque.has(nom)) {
      const lu = calquesLus.get(nom) ?? { couleur: '#000000', visible: true };
      indexCalque.set(nom, calques.length);
      calques.push({ nom, couleur: lu.couleur, visible: lu.visible });
    }
    return indexCalque.get(nom);
  }

  /** Couleur propre de l'entité, ou null (celle du calque). "couleurBloc" : pour la couleur DUBLOC. */
  function couleurPropre(entite, couleurBloc) {
    const vraie = valeur(entite, 420);
    if (vraie) return couleurVraie(Number(vraie));
    const aci = nombre(entite, 62, 256);
    if (aci === 256) return null;
    if (aci === 0) return couleurBloc ?? null;
    return couleurAci(Math.abs(aci));
  }

  // s (0.279.0) : type d'origine de l'objet quand le nettoyage du calage de plans peut le retirer à part
  // ('SPLINE', 'HATCH' = contour d'une hachure, 'SOLID', 'ATTRIB') ; absent pour le reste.
  function trait(c, k, points, ferme, z = null, s = null) {
    if (points.length < 2) return;
    for (const [x, y] of points) etendre(x, y);
    brut.traits.push({ c, k, points, f: ferme, z, s: s ?? sourceCourante });
  }

  /**
   * Ajoute une entité (et, pour un bloc, son contenu) avec la transformation "t" (blocs insérés).
   * "calqueBloc", "couleurBloc" : calque et couleur de l'insertion, pour les entités du bloc sur le calque 0.
   */
  // prefixe (0.280.0) : « xref| » devant les calques des objets lus dans le fichier d'un xref (sauf le calque 0).
  function ajouter(entite, blocs, t, profondeur, calqueBloc = null, couleurBloc = null, prefixe = '') {
    let nomCalque = valeur(entite, 8, '0');
    if (prefixe && nomCalque !== '0') nomCalque = prefixe + nomCalque;
    if (calqueBloc && nomCalque === '0') nomCalque = calqueBloc;
    const c = numeroCalque(nomCalque);
    const k = couleurPropre(entite, couleurBloc);
    const point = (x, y) => appliquer(t, x, y);
    const echelle = echelleDe(t);

    switch (entite.type) {
      case 'LINE': {
        const z1 = nombre(entite, 30);
        const z2 = nombre(entite, 31);
        trait(c, k, [point(nombre(entite, 10), nombre(entite, 20)), point(nombre(entite, 11), nombre(entite, 21))], false, z1 || z2 ? [z1, z2] : null);
        break;
      }
      case 'LWPOLYLINE': {
        const xs = nombres(entite, 10);
        const ys = nombres(entite, 20);
        // Renflements : chaque code 42 suit le sommet auquel il appartient.
        const renflements = new Array(xs.length).fill(0);
        let sommet = -1;
        for (const paire of entite.paires) {
          if (paire.code === 10) sommet++;
          else if (paire.code === 42 && sommet >= 0) renflements[sommet] = Number(paire.valeur) || 0;
        }
        const ferme = (nombre(entite, 70) & 1) === 1;
        const points = [];
        const n = xs.length;
        for (let i = 0; i < n; i++) {
          const suivant = (i + 1) % n;
          if (i === n - 1 && !ferme) {
            points.push([xs[i], ys[i]]);
            break;
          }
          points.push(...pointsRenflement([xs[i], ys[i]], [xs[suivant], ys[suivant]], renflements[i]));
        }
        const altitude = nombre(entite, 38);
        trait(c, k, points.map(([x, y]) => point(x, y)), ferme, altitude ? points.map(() => altitude) : null);
        break;
      }
      case 'POLYLINE': {
        const drapeau = nombre(entite, 70);
        if (drapeau & (16 | 64)) {
          ignores.MAILLAGE = (ignores.MAILLAGE ?? 0) + 1; // maillages : surfaces (voir dxf-lecture.js)
          break;
        }
        const sommets = (entite.sommets ?? []).map((v) => ({ x: nombre(v, 10), y: nombre(v, 20), z: nombre(v, 30), renflement: nombre(v, 42) }));
        const ferme = (drapeau & 1) === 1;
        const points = [];
        const zs = [];
        for (let i = 0; i < sommets.length; i++) {
          const s = sommets[i];
          const suivant = sommets[(i + 1) % sommets.length];
          const morceau = i === sommets.length - 1 && !ferme ? [[s.x, s.y]] : pointsRenflement([s.x, s.y], [suivant.x, suivant.y], s.renflement);
          points.push(...morceau);
          for (let j = 0; j < morceau.length; j++) zs.push(s.z);
        }
        trait(c, k, points.map(([x, y]) => point(x, y)), ferme, zs.some((z) => z) ? zs : null);
        break;
      }
      case 'ARC':
        trait(c, k, pointsArc(nombre(entite, 10), nombre(entite, 20), nombre(entite, 40), nombre(entite, 50), nombre(entite, 51)).map(([x, y]) => point(x, y)), false);
        break;
      case 'CIRCLE': {
        const [x, y] = point(nombre(entite, 10), nombre(entite, 20));
        const r = nombre(entite, 40) * echelle;
        etendre(x - r, y - r);
        etendre(x + r, y + r);
        brut.cercles.push({ c, k, x, y, r });
        break;
      }
      case 'ELLIPSE': {
        const cx = nombre(entite, 10);
        const cy = nombre(entite, 20);
        const ax = nombre(entite, 11);
        const ay = nombre(entite, 21);
        const rapport = nombre(entite, 40, 1);
        const debut = nombre(entite, 41, 0);
        let fin = nombre(entite, 42, 2 * Math.PI);
        if (fin <= debut) fin += 2 * Math.PI;
        const n = Math.max(8, Math.ceil(((fin - debut) * 180) / Math.PI / PAS_ARC));
        const points = [];
        for (let i = 0; i <= n; i++) {
          const a = debut + ((fin - debut) * i) / n;
          points.push(point(cx + ax * Math.cos(a) - ay * rapport * Math.sin(a), cy + ay * Math.cos(a) + ax * rapport * Math.sin(a)));
        }
        trait(c, k, points, false);
        break;
      }
      case 'SPLINE': {
        const controle = nombres(entite, 10).map((x, i) => [x, nombres(entite, 20)[i]]);
        const ajustement = nombres(entite, 11).map((x, i) => [x, nombres(entite, 21)[i]]);
        const points = controle.length >= 2 ? pointsSpline(nombre(entite, 71, 3), controle, nombres(entite, 40)) : ajustement;
        trait(c, k, points.map(([x, y]) => point(x, y)), (nombre(entite, 70) & 1) === 1, null, 'SPLINE');
        break;
      }
      case 'SOLID':
      case 'TRACE': {
        // Les sommets 3 et 4 sont dans l'ordre « en Z » : on remet le contour dans l'ordre.
        const sommets = [0, 1, 3, 2].map((i) => point(nombre(entite, 10 + i), nombre(entite, 20 + i)));
        for (const [x, y] of sommets) etendre(x, y);
        brut.pleins.push({ c, k, points: sommets, s: sourceCourante ?? 'SOLID' });
        break;
      }
      case 'HATCH': {
        // Hachure (0.107.3) : ses contours, en aplat transparent (trous compris) et en trait.
        const contours = contoursHachure(entite.paires)
          .map((contour) => contour.map(([x, y]) => point(x, y)))
          .filter((contour) => contour.length >= 3);
        if (contours.length === 0) {
          ignores.HATCH = (ignores.HATCH ?? 0) + 1;
          break;
        }
        for (const contour of contours) trait(c, k, contour, true, null, 'HATCH');
        brut.pleins.push({ c, k, points: contours.flat(), h: contours.map((contour) => contour.length), hach: reglagesHachure(entite.paires), ...(sourceCourante ? { s: sourceCourante } : {}) });
        break;
      }
      case 'POINT': {
        if (sourceCourante === 'DIMENSION') break; // points de définition d'une cote : invisibles
        const [x, y] = point(nombre(entite, 10), nombre(entite, 20));
        etendre(x, y);
        brut.points.push({ c, k, x, y, z: nombre(entite, 30) });
        break;
      }
      case 'TEXT':
      case 'ATTRIB': // 0.263.0 (demande du 17.11) : attributs des blocs (numéro, cote d'un regard…) écrits comme des textes
      case 'MTEXT': {
        if (entite.type === 'ATTRIB' && (nombre(entite, 70) & 1)) break; // attribut invisible : pas écrit
        const brutTexte = entite.type === 'MTEXT'
          ? entite.paires.filter((p) => p.code === 3 || p.code === 1).map((p) => p.valeur).join('')
          : valeur(entite, 1, '');
        const lu = entite.type === 'MTEXT' ? texteSansMiseEnForme(brutTexte) : symbolesTexte(brutTexte);
        if (!lu) break;
        let ah = 0;
        let av = 0;
        let x = nombre(entite, 10);
        let y = nombre(entite, 20);
        let angle = nombre(entite, 50);
        if (entite.type !== 'MTEXT') {
          ah = Math.min(nombre(entite, 72), 2);
          av = nombre(entite, entite.type === 'ATTRIB' ? 74 : 73); // ATTRIB : alignement vertical en code 74
          if (ah !== 0 || av !== 0) {
            x = nombre(entite, 11, x);
            y = nombre(entite, 21, y);
          }
        } else {
          // MTEXT : point d'attache 1 à 9 (haut gauche … bas droite) ; direction en code 11/21.
          const attache = nombre(entite, 71, 1);
          ah = (attache - 1) % 3;
          av = [3, 2, 1][Math.floor((attache - 1) / 3)];
          if (valeur(entite, 11) !== undefined) angle = (Math.atan2(nombre(entite, 21), nombre(entite, 11)) * 180) / Math.PI;
        }
        const [xp, yp] = point(x, y);
        etendre(xp, yp);
        // 0.307.0 : MTEXT de plusieurs lignes : les lignes gardées à part (« Exploser les textes » du calage).
        const lignes = entite.type === 'MTEXT' && /\\P/.test(brutTexte) ? brutTexte.split('\\P').map((x) => texteSansMiseEnForme(x)).filter(Boolean) : null;
        brut.textes.push({ c, k, x: xp, y: yp, h: nombre(entite, 40, 1) * echelle, a: angle + angleDe(t), t: lu, ah, av, ...(lignes?.length > 1 ? { lignes } : {}), ...(sourceCourante ? { s: sourceCourante } : entite.type === 'ATTRIB' ? { s: 'ATTRIB' } : {}) });
        break;
      }
      case 'INSERT': {
        const bloc = blocs.get(valeur(entite, 2, ''));
        if (!bloc || profondeur >= PROFONDEUR_BLOCS) break;
        const sx = nombre(entite, 41, 1);
        const sy = nombre(entite, 42, 1);
        const rotation = (nombre(entite, 50) * Math.PI) / 180;
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        // Insertion : déplacer la base du bloc à l'origine, agrandir, tourner, poser au point d'insertion.
        const local = { a: cos * sx, b: -sin * sy, c: sin * sx, d: cos * sy, e: 0, f: 0 };
        const [bx, by] = appliquer(local, bloc.base.x, bloc.base.y);
        local.e = nombre(entite, 10) - bx;
        local.f = nombre(entite, 20) - by;
        const total = composer(t, local);
        for (const contenu of bloc.entites) ajouter(contenu, bloc.blocs ?? blocs, total, profondeur + 1, nomCalque, k, bloc.prefixe ?? prefixe);
        break;
      }
      case 'DIMENSION': {
        // Cotation (0.281.0, calage seulement) : AutoCAD range son dessin (traits, flèches, texte) dans un bloc
        // anonyme « *D… » déjà à sa place.
        const bloc = annotations ? blocs.get(valeur(entite, 2, '')) : null;
        if (!bloc || profondeur >= PROFONDEUR_BLOCS) {
          ignores.DIMENSION = (ignores.DIMENSION ?? 0) + 1;
          break;
        }
        const avant = sourceCourante;
        sourceCourante = 'DIMENSION';
        for (const contenu of bloc.entites) ajouter(contenu, blocs, t, profondeur + 1, nomCalque, k, prefixe);
        sourceCourante = avant;
        break;
      }
      case 'LEADER': {
        // Ligne de repère (0.281.0, calage seulement) : ses sommets en codes 10 / 20.
        if (!annotations) {
          ignores.LEADER = (ignores.LEADER ?? 0) + 1;
          break;
        }
        const xs = nombres(entite, 10);
        const ys = nombres(entite, 20);
        trait(c, k, xs.map((x, i) => point(x, ys[i] ?? 0)), false, null, 'LEADER');
        break;
      }
      case 'ATTDEF':
      case 'VIEWPORT':
      case 'SEQEND':
      case 'VERTEX':
        break;
      default:
        ignores[entite.type] = (ignores[entite.type] ?? 0) + 1;
    }
  }

  /** Range tout par rapport à l'origine (coin sud-ouest arrondi au mètre), au millimètre. */
  function terminer(nom) {
    const vide = !Number.isFinite(estMin);
    const origine = vide ? { est: 0, nord: 0 } : { est: Math.floor(estMin), nord: Math.floor(nordMin) };
    // précision : 1000 = au millimètre (plans MN95) ; un plan PDF sans échelle (feuille de 0,3 m) demande bien plus (0.326.0).
    const mm = (v) => Math.round(v * precision) / precision;
    const local = ([x, y]) => [mm(x - origine.est), mm(y - origine.nord)];
    const contenu = {
      traits: brut.traits.map(({ c, k, points, f, z, s }) => ({ c, k, p: points.flatMap(local), f, ...(z ? { z: z.map(mm) } : {}), ...(s ? { s } : {}) })),
      pleins: brut.pleins.map(({ c, k, points, h, s, hach }) => ({ c, k, p: points.flatMap(local), ...(h ? { h } : {}), ...(hach ? { hach } : {}), ...(s ? { s } : {}) })),
      cercles: brut.cercles.map(({ c, k, x, y, r }) => ({ c, k, x: mm(x - origine.est), y: mm(y - origine.nord), r: mm(r) })),
      textes: brut.textes.map((texte) => ({ ...texte, x: mm(texte.x - origine.est), y: mm(texte.y - origine.nord), h: mm(texte.h), a: Math.round(texte.a * 100) / 100 })),
      points: brut.points.map(({ c, k, x, y, z }) => ({ c, k, x: mm(x - origine.est), y: mm(y - origine.nord), z: mm(z) })),
    };
    const objets = contenu.traits.length + contenu.pleins.length + contenu.cercles.length + contenu.textes.length + contenu.points.length;
    return {
      nom,
      origine,
      bornes: vide ? null : { estMin, nordMin, estMax, nordMax },
      calques,
      contenu,
      compte: { objets, ignores },
    };
  }

  return { ajouter, terminer };
}
