// Levé direct avec le récepteur Emlid (appli Android) : chaque point pris est rangé dans un levé,
// exactement comme les points d'un fichier importé, et, selon le rôle choisi avant de le prendre,
// dans la surface en cours : contour, ligne de rupture (ouverte ou fermée) ou point isolé.
// Les surfaces, volumes, mesures et exports marchent donc sans rien changer.
// Sur le terrain, on ne voit que les levés (stock, terrain naturel, terrassement, métré, levé
// libre). Depuis la 0.77.0, chaque levé a sa propre liste de points, à son nom (creerListeDeLevee) ;
// avant, une liste par jour (« Levé RX2 AAAA-MM-JJ ») recevait les points du jour.
//
// Noms proposés (décision de l'utilisateur, 22.10.2026 : dans Mensura, il ne travaille qu'avec les
// noms, et retrouve une ligne par ses numéros qui se suivent) : type - libellé - numéro(s).
// - contour d'un stock : C-Stock-<n° du contour>-<n° du point>   (C-Stock-1-1, C-Stock-1-2…, C-Stock-2-1)
// - ligne de rupture   : L-<libellé>-<n° de la ligne>-<n° du point> (L-HT-1-1, L-HT-1-2…, L-HT-2-1)
// - point isolé        : P-<libellé>-<n° du point>               (P-RG-1, P-RG-2…)
// Les libellés sont des abréviations courtes (HT haut de talus, RG regard…, voir leve/libelles.js).
// Les numéros des contours et des lignes sont comptés dans tout le projet (jamais deux L-HT-1),
// et un nom ne sert qu'une fois dans le projet. L'utilisateur peut changer le nom avant de prendre le point.
// Un terrain naturel ou un terrassement n'a pas de contour : seulement des lignes de rupture et
// des points isolés (demande de l'utilisateur).
import { creerSurface, nouvelIdentifiant, NATURES, avecPrefixe, PREFIXE_LEVE, PREFIXE_SURFACE } from './surface.js';
import { creerLigne } from './noms.js';
import { nomsDeLaMesure } from './mesure.js';

/** Rôles d'un point levé : [clé, nom affiché]. */
export const ROLES_LEVE = [
  ['contour', 'Contour'],
  ['ligne', 'Ligne'],
  ['isole', 'Point'],
];

/** Libellé du contour (dans C-Stock-1-1). */
export const LIBELLE_CONTOUR = 'Stock';

/** Rôles permis pour lever cette surface : le contour seulement pour un stock. */
export function rolesPermis(surface) {
  return surface?.nature === 'stock' ? ['contour', 'ligne', 'isole'] : ['ligne', 'isole'];
}

/** Vrai si le levé a été fait avec le récepteur (et non importé d'un fichier). */
export function estLeveDirect(leve) {
  return Boolean(leve?.direct);
}

/** Date du jour sur l'appareil, « AAAA-MM-JJ » (heure de Suisse, pas l'heure universelle). */
export function jourLocal(maintenant = new Date()) {
  const deux = (n) => String(n).padStart(2, '0');
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`;
}

/** Crée un levé vide fait avec le récepteur, l'ajoute au projet et le rend actif. Renvoie le levé. */
export function creerLeveDirect(projet, maintenant = new Date()) {
  const jour = jourLocal(maintenant);
  const base = `Levé RX2 ${jour}`;
  const noms = new Set(projet.leves.map((l) => l.nom));
  let nom = base;
  for (let numero = 2; noms.has(nom); numero += 1) nom = `${base} (${numero})`;
  const leve = { id: nouvelIdentifiant(), nom, importeLe: maintenant.toISOString(), jour, direct: true, points: [] };
  projet.leves.push(leve);
  projet.leveActifId = leve.id;
  return leve;
}

/**
 * Liste de points d'un nouveau levé (0.77.0, demande du 27.10.2026) : chaque levé fait dans
 * Terrain (stock, terrain naturel, terrassement, métré, levé libre) a sa propre liste, qui porte
 * son nom (voir nommerListeDeLevee) et garde sa date de création (importeLe). Renvoie la liste.
 */
export function creerListeDeLevee(projet, maintenant = new Date()) {
  const leve = creerLeveDirect(projet, maintenant);
  leve.dediee = true;
  return leve;
}

/** La liste propre à un levé prend le nom du levé (à la création et quand on le renomme). */
export function nommerListeDeLevee(projet, levee) {
  const leve = projet.leves.find((l) => l.id === levee.leveId);
  if (leve?.dediee) leve.nom = levee.nom;
}

/**
 * Fichier de points importé comme levé (0.77.0) : sa liste devient la liste propre d'un levé de
 * cette nature (stock, terrain, terrassement), nommé d'après le fichier (sans l'extension). Tous
 * les points du fichier font partie de la surface ; on la complète dans Terrain › Lever.
 * Renvoie la surface créée.
 */
export function leveDepuisFichier(projet, leve, nature) {
  leve.direct = true;
  leve.dediee = true;
  const nom = String(leve.nom).replace(/\.[^.]+$/, '') || 'Levé importé';
  const surface = creerSurface(avecPrefixe(nom, PREFIXE_LEVE), leve.id, NATURES.some(([cle]) => cle === nature) ? nature : 'stock');
  projet.surfaces.push(surface);
  nommerListeDeLevee(projet, surface);
  return surface;
}

/**
 * Surface d'un dessin fermé (Calculs › Dessin, 0.77.0) : un levé de nature « Surface », rangé avec
 * les levés, avec sa propre liste de points. Les sommets du dessin (« D1-1 »…) sont dans la liste
 * et forment le contour ; on peut y ajouter des lignes et des points au RX2 (Terrain › Lever).
 * sommets : points du dessin [{ nom, est, nord, altitude }]. Renvoie la surface créée.
 */
export function creerLeveeDuDessin(projet, dessin, sommets, maintenant = new Date()) {
  const leve = creerListeDeLevee(projet, maintenant);
  // Avant 0.90.0 : « Surface N » ; maintenant « Surf-Dessin N ».
  const numeros = projet.surfaces.map((s) => /^(?:Surf-)?(?:Surface|Dessin) (\d+)$/.exec(s.nom)?.[1]).filter(Boolean).map(Number);
  const surface = creerSurface(`${PREFIXE_SURFACE}Dessin ${Math.max(0, ...numeros) + 1}`, leve.id, 'surface');
  surface.dessinId = dessin.id;
  surface.tousLesPoints = false;
  surface.lignesRupture = [];
  projet.surfaces.push(surface);
  nommerListeDeLevee(projet, surface);
  synchroniserLeveeDuDessin(projet, surface, sommets);
  return surface;
}

/**
 * Le dessin a changé : ses sommets sont remis dans la liste du levé (coordonnées, altitudes ; ceux
 * enlevés du dessin partent) et forment le contour. Les points levés au RX2 restent.
 * Avec un talus jusqu'au terrain (0.108.0, talus : résultat de talusDePlateforme, voir
 * topo/plateforme-talus.js) : les points du talus sont ajoutés (D1-BP-n sur les côtés de la
 * plateforme, D1-ET-n à l'entrée en terre), le contour est l'entrée en terre, et la plateforme et
 * les arêtes des angles deviennent des lignes de rupture (marquées « talus », refaites à chaque fois).
 */
export function synchroniserLeveeDuDessin(projet, surface, sommets, talus = null) {
  const leve = projet.leves.find((l) => l.id === surface.leveId);
  if (!leve) return;
  const anciens = new Set([...(surface.contour ?? []), ...(surface.talusNoms ?? []), ...(surface.sommetsNoms ?? [])]);
  const nouveaux = new Set(sommets.map((p) => p.nom));
  const autres = leve.points.filter((p) => !anciens.has(p.nom) && !nouveaux.has(p.nom));
  const lignesGardees = (surface.lignesRupture ?? []).filter((l) => !l.talus);
  const pointsSommets = sommets.map((p) => ({ nom: p.nom, est: p.est, nord: p.nord, altitude: p.altitude ?? null }));
  surface.sommetsNoms = sommets.map((p) => p.nom);
  if (!talus || talus.erreur) {
    leve.points = [...pointsSommets, ...autres];
    surface.contour = sommets.map((p) => p.nom);
    surface.lignesRupture = lignesGardees;
    delete surface.talusNoms;
    return;
  }
  const prefixe = String(sommets[0]?.nom ?? 'D').replace(/-\d+$/, '');
  const mm = (v) => Math.round(v * 1000) / 1000;
  const generes = [];
  let numeroBord = 0;
  let numeroEntree = 0;
  // Haut ou bas du talus côté plateforme : les sommets gardent leur nom.
  const nomsBord = talus.bord.map((b) => {
    if (b.sommet != null) return sommets[b.sommet].nom;
    const nom = `${prefixe}-BP-${++numeroBord}`;
    generes.push({ nom, est: mm(b.est), nord: mm(b.nord), altitude: mm(b.altitude) });
    return nom;
  });
  // Entrée en terre : un point de passage remblai / déblai (talus de longueur nulle) garde le nom du bord.
  const nomsEntree = talus.entree.map((e) => {
    const b = talus.bord[e.bord];
    if (Math.hypot(e.est - b.est, e.nord - b.nord) < 1e-4) return nomsBord[e.bord];
    const nom = `${prefixe}-ET-${++numeroEntree}`;
    generes.push({ nom, est: mm(e.est), nord: mm(e.nord), altitude: mm(e.altitude) });
    return nom;
  });
  leve.points = [...pointsSommets, ...generes, ...autres];
  surface.talusNoms = generes.map((p) => p.nom);
  surface.contour = nomsEntree;
  surface.lignesRupture = [
    { noms: nomsBord, fermee: true, talus: true },
    ...talus.aretes.map(([b, e]) => ({ noms: [nomsBord[b], nomsEntree[e]], fermee: false, talus: true })),
    // Les lignes levées ensuite (Lever) vont dans une ligne à soi, jamais dans celles du talus.
    ...(lignesGardees.length > 0 ? lignesGardees : [creerLigne()]),
  ];
}

/** Levé du jour fait avec le récepteur (créé s'il n'existe pas encore). */
export function leveDuJour(projet, maintenant = new Date()) {
  const jour = jourLocal(maintenant);
  return projet.leves.find((l) => estLeveDirect(l) && l.jour === jour) ?? creerLeveDirect(projet, maintenant);
}

/**
 * Crée une surface vide dans ce levé, de cette nature (stock, terrain, terrassement), nommée
 * « Stock 3 », « Terrain naturel 1 »… (le plus grand numéro du projet pour cette nature + 1), et
 * l'ajoute au projet. Seuls les points levés pour elle en font partie. Renvoie la surface.
 */
export function creerSurfaceDirecte(projet, leve, nature = 'stock') {
  const titre = NATURES.find(([cle]) => cle === nature)?.[1] ?? 'Stock';
  const modele = new RegExp(`^(?:${PREFIXE_LEVE})?${titre} (\\d+)$`);
  const numeros = projet.surfaces.map((s) => modele.exec(s.nom)?.[1]).filter(Boolean).map(Number);
  const surface = creerSurface(`${PREFIXE_LEVE}${titre} ${Math.max(0, ...numeros) + 1}`, leve.id, NATURES.some(([cle]) => cle === nature) ? nature : 'stock');
  surface.tousLesPoints = false;
  projet.surfaces.push(surface);
  return surface;
}

/**
 * Levé « Levé libre » (« Autres » dans le code ; levé de contrôle, points géomètre… ; décision du 23.10.2026) : des lignes
 * (L-<lib>-<n°>-<pt>) et des points isolés (P-<lib>-<n°>), sans surface, sans volume, sans mesure.
 * Même forme qu'une surface (contour vide, lignesRupture, points) pour en reprendre les outils ;
 * rangé à part dans projet.autres. Nommé « Levé libre N » (« Autres N » avant la 0.57.1). Renvoie l'objet créé.
 */
export function creerAutres(projet, leve) {
  projet.autres ??= [];
  // Anciens noms « Autres N » comptés aussi (avant la version 0.57.1).
  const numeros = projet.autres.map((a) => /^(?:LV-)?(?:Autres|Levé libre) (\d+)$/.exec(a.nom)?.[1]).filter(Boolean).map(Number);
  const autres = { id: nouvelIdentifiant(), nom: `${PREFIXE_LEVE}Levé libre ${Math.max(0, ...numeros) + 1}`, nature: 'autres', leveId: leve.id, contour: [], lignesRupture: [], points: [] };
  projet.autres.push(autres);
  return autres;
}

/**
 * Levé chantier (0.175.0) : comme un levé libre (lignes et points isolés, sans surface) mais ses points portent des
 * attributs (point.chantier : libellé, nature, Ø, profondeur…) ; nommé « LV-Chant N ». cadres : ouvrages levés en 3 coins.
 */
export function creerChantier(projet, leve) {
  projet.autres ??= [];
  const numeros = projet.autres.map((a) => /^LV-Chant (\d+)$/.exec(a.nom)?.[1]).filter(Boolean).map(Number);
  const chantier = { id: nouvelIdentifiant(), nom: `LV-Chant ${Math.max(0, ...numeros) + 1}`, nature: 'chantier', leveId: leve.id, contour: [], lignesRupture: [], points: [], cadres: [] };
  projet.autres.push(chantier);
  return chantier;
}

/** Ligne de rupture en cours du stock (la dernière ; créée s'il n'y en a pas). */
export function ligneEnCours(surface) {
  if (surface.lignesRupture.length === 0) surface.lignesRupture.push(creerLigne());
  // 0.229.0 : ligne reprise (ligneActive = son rang), sinon la dernière.
  return surface.lignesRupture[surface.ligneActive] ?? surface.lignesRupture[surface.lignesRupture.length - 1];
}

/** 0.229.0 : reprend une ligne déjà levée (rang dans lignesRupture) : les prochains points s'y ajoutent. Rouvre la ligne si elle était fermée. */
export function reprendreLigne(surface, rang) {
  const ligne = surface.lignesRupture[rang];
  if (!ligne) return null;
  surface.ligneActive = rang === surface.lignesRupture.length - 1 ? undefined : rang;
  ligne.fermee = false;
  delete surface.insertion;
  return ligne;
}

/**
 * 0.531.0 (n° 198) : point à lever entre 2 points d'une ligne déjà levée. surface.insertion = { apres } : le nom du
 * point après lequel le prochain point de la ligne se range. Renvoie { ligne, rang (de la ligne), apres, avant (nom
 * du point suivant, ou null au bout d'une ligne ouverte) }, ou null s'il n'y a pas d'insertion en cours (ou si le
 * point « apres » n'est plus dans la ligne en cours).
 */
export function insertionEnCours(surface) {
  const apres = surface?.insertion?.apres;
  if (!apres || !surface.lignesRupture?.length) return null;
  const ligne = ligneEnCours(surface);
  const i = ligne.noms.indexOf(apres);
  if (i < 0) return null;
  const avant = ligne.noms[i + 1] ?? (ligne.fermee && ligne.noms.length > 2 ? ligne.noms[0] : null);
  return { ligne, rang: surface.lignesRupture.indexOf(ligne), apres, avant };
}

/** 0.531.0 (n° 198) : les prochains points de cette ligne (rang) se rangent après ce point. La ligne reste fermée si elle l'était. */
export function commencerInsertion(surface, rang, apres) {
  const ligne = surface.lignesRupture[rang];
  if (!ligne || !ligne.noms.includes(apres)) return null;
  surface.ligneActive = rang === surface.lignesRupture.length - 1 ? undefined : rang;
  surface.insertion = { apres };
  return insertionEnCours(surface);
}

/** 0.531.0 (n° 198) : fin de l'insertion : on revient à la dernière ligne du levé. */
export function finirInsertion(surface) {
  delete surface.insertion;
  surface.ligneActive = undefined;
}

/**
 * 0.531.0 (n° 198, demande du 11.12) : nom d'un point inséré dans une ligne = le nom du point d'avant + une lettre :
 * « 1-1a » entre 1-1 et 1-2, puis « 1-1b », « 1-1c »… (après z : aa, ab…). Après un point déjà inséré (« 1-1a »), on
 * repart du même nom de base (« 1-1 »). pris : noms déjà utilisés dans le projet (Set).
 */
export function nomInsere(pris, apres) {
  const base = String(apres).replace(/(\d)[a-z]+$/, '$1');
  const lettres = (n) => (n < 26 ? '' : lettres(Math.floor(n / 26) - 1)) + String.fromCharCode(97 + (n % 26));
  for (let n = 0; ; n += 1) {
    const nom = `${base}${lettres(n)}`;
    if (!pris.has(nom)) return nom;
  }
}

/** Commence une nouvelle ligne de rupture (sauf si la ligne en cours est encore vide). */
export function nouvelleLigne(surface) {
  if (ligneEnCours(surface).noms.length > 0) {
    surface.lignesRupture.push(creerLigne());
    surface.ligneActive = undefined; // la nouvelle ligne est la dernière
  }
  delete surface.insertion;
}

/** Ferme la ligne en cours (dernier point relié au premier) ou la rouvre. */
export function basculerFermeture(surface) {
  const ligne = ligneEnCours(surface);
  ligne.fermee = !ligne.fermee;
}

/** Tous les noms de points du projet (tous ses levés). */
export function nomsDuProjet(projet) {
  return new Set(projet.leves.flatMap((leve) => leve.points.map((p) => p.nom)));
}

/**
 * Lit un nom donné par le levé : « C-Stock-2-5 », « L-HT-1-3 », « A-ENR-1-2 » (aire d'un métré)
 * ou « P-RG-4 ». Renvoie { type ('C', 'L', 'A' ou 'P'), libelle, element (n° du contour, de la
 * ligne ou de l'aire ; null pour un point isolé), numero (n° du point) }, ou null si le nom ne
 * suit pas cette règle.
 */
export function lireNomLeve(nom) {
  // Libellé facultatif (« Aucun », 0.90.0) : « L-1-3 », « P-5 » (libellé '').
  // 0.522.0 (n° 158) : le libellé peut contenir un tiret (nature devant le type : « L-EU-TUY-1-3 »).
  const element = /^([CLA])-(?:(\S+)-)?(\d+)-(\d+)$/.exec(String(nom));
  if (element) return { type: element[1], libelle: element[2] ?? '', element: Number(element[3]), numero: Number(element[4]) };
  const point = /^P-(?:(\S+)-)?(\d+)$/.exec(String(nom));
  if (point) return { type: 'P', libelle: point[1] ?? '', element: null, numero: Number(point[2]) };
  return null;
}

/**
 * Début d'un nom levé : lettre et libellé (« L-HT- »), ou la lettre seule quand aucun libellé
 * n'est choisi (« L- », libellé « Aucun », 0.90.0).
 */
export function debutDeNom(lettre, libelle) {
  return libelle ? `${lettre}-${libelle}-` : `${lettre}-`;
}

/**
 * Numéro libre dans le projet pour un nouvel élément de ce type ('C' contour, 'L' ligne) et de ce
 * libellé : le plus grand déjà utilisé (dans les noms des points, ou réservé par un contour ou une
 * ligne encore vide) + 1. "sauf" : la surface ou la ligne qui cherche son numéro (pas comptée).
 */
export function numeroElementLibre(projet, type, libelle, sauf = null) {
  let plusGrand = 0;
  for (const nom of nomsDuProjet(projet)) {
    const lu = lireNomLeve(nom);
    if (lu && lu.type === type && lu.libelle === libelle) plusGrand = Math.max(plusGrand, lu.element);
  }
  for (const surface of [...projet.surfaces, ...(projet.autres ?? [])]) {
    if (type === 'C' && surface !== sauf && surface.numeroContour) plusGrand = Math.max(plusGrand, surface.numeroContour);
    if (type !== 'L') continue;
    for (const ligne of surface.lignesRupture ?? []) {
      if (ligne !== sauf && ligne.libelle === libelle && ligne.numero) plusGrand = Math.max(plusGrand, ligne.numero);
    }
  }
  return plusGrand + 1;
}

/** Numéro du contour du stock dans le projet (C-Stock-1, C-Stock-2…), donné au premier besoin. */
export function numeroDeContour(projet, surface) {
  if (!surface.numeroContour) surface.numeroContour = numeroElementLibre(projet, 'C', LIBELLE_CONTOUR, surface);
  return surface.numeroContour;
}

/**
 * Prépare la ligne en cours pour ce libellé : si elle a déjà des points d'un autre libellé, une
 * nouvelle ligne commence. La ligne reçoit son libellé et son numéro dans le projet (L-HT-1,
 * L-HT-2…). Renvoie la ligne.
 */
export function preparerLigne(projet, surface, libelle) {
  let ligne = ligneEnCours(surface);
  if (ligne.noms.length > 0 && ligne.libelle !== libelle) {
    surface.lignesRupture.push(creerLigne());
    surface.ligneActive = undefined;
    ligne = ligneEnCours(surface);
  }
  if (ligne.libelle !== libelle || !ligne.numero) {
    ligne.libelle = libelle;
    ligne.numero = numeroElementLibre(projet, 'L', libelle, ligne);
  }
  return ligne;
}

/**
 * Nom proposé pour le prochain point (voir en haut du fichier) : le n° du point qui suit le plus
 * grand de son contour, de sa ligne ou de son libellé de point, en sautant les noms déjà pris.
 * Pour une ligne, la ligne en cours est d'abord préparée pour ce libellé (voir preparerLigne).
 */
export function prochainNom(projet, surface, role, libelle) {
  // 0.531.0 (n° 198) : point inséré entre 2 points d'une ligne : nom du point d'avant + a, b, c…
  const insertion = role === 'ligne' ? insertionEnCours(surface) : null;
  if (insertion) return nomInsere(nomsDuProjet(projet), insertion.apres);
  // 0.513.0 (n° 158) : stock numéroté dans le projet (S1, S2…) : noms courts S1-C-5, S1-L2-3, S1-P-4.
  if (surface?.numeroStock) return nomSuivant(projet, prefixeStock(surface, role));
  let prefixe;
  if (role === 'contour') prefixe = `C-${LIBELLE_CONTOUR}-${numeroDeContour(projet, surface)}-`;
  else if (role === 'ligne') prefixe = `${debutDeNom('L', libelle)}${preparerLigne(projet, surface, libelle).numero}-`;
  else prefixe = debutDeNom('P', libelle);
  return nomSuivant(projet, prefixe);
}

/** 0.513.0 (n° 158) : numéro du prochain stock du projet (S1 pour le premier, puis S2…). */
export function numeroStockLibre(projet) {
  const numeros = [...(projet.surfaces ?? []), ...(projet.autres ?? [])].map((s) => Number(s?.numeroStock) || 0);
  // Un stock archivé garde son numéro (il peut revenir) : on le cherche dans les archives.
  for (const [, n] of JSON.stringify(projet.archives ?? []).matchAll(/"numeroStock":(\d+)/g)) numeros.push(Number(n));
  return Math.max(0, ...numeros) + 1;
}

/**
 * 0.513.0 (n° 158, réponse du 10.12) : début du nom d'un point de stock numéroté : contour « S1-C- », ligne « S1-L2- »
 * (la ligne en cours reçoit son numéro dans le stock : 1, 2…), point « S1-P- ».
 */
export function prefixeStock(surface, role) {
  const s = `S${surface.numeroStock}`;
  if (role === 'contour') return `${s}-C-`;
  if (role !== 'ligne') return `${s}-P-`;
  const ligne = ligneEnCours(surface);
  if (!ligne.numero || ligne.stock !== surface.numeroStock) {
    ligne.stock = surface.numeroStock;
    ligne.libelle = '';
    ligne.numero = Math.max(0, ...surface.lignesRupture.filter((l) => l !== ligne && l.stock === surface.numeroStock).map((l) => l.numero || 0)) + 1;
  }
  return `${s}-L${ligne.numero}-`;
}

/**
 * Premier nom libre avec ce début (« L-HT-1- ») : le numéro qui suit le plus grand déjà pris dans
 * le projet, en sautant les noms déjà pris.
 */
export function nomSuivant(projet, prefixe) {
  const pris = nomsDuProjet(projet);
  let plusGrand = 0;
  for (const nom of pris) {
    if (!nom.startsWith(prefixe)) continue;
    const numero = Number(nom.slice(prefixe.length));
    if (Number.isInteger(numero)) plusGrand = Math.max(plusGrand, numero);
  }
  let numero = plusGrand + 1;
  while (pris.has(`${prefixe}${numero}`)) numero += 1;
  return `${prefixe}${numero}`;
}

/**
 * Range un point pris avec le récepteur : dans le levé, et dans la surface selon son rôle.
 * point = { nom, est, nord, altitude, ... } ; nomsPris : noms déjà utilisés ailleurs dans le projet.
 * Renvoie { point } ou { erreur } (nom vide ou déjà pris).
 */
export function ajouterPointDirect(leve, surface, role, point, nomsPris = new Set()) {
  const nom = String(point.nom ?? '').trim();
  if (!nom) return { erreur: 'donne un nom au point' };
  if (!rolesPermis(surface).includes(role)) return { erreur: 'pas de contour pour un terrain naturel ou un terrassement' };
  if (nomsPris.has(nom) || leve.points.some((p) => p.nom === nom)) return { erreur: `le nom ${nom} est déjà pris dans ce projet` };
  const range = { ...point, nom };
  leve.points.push(range);
  if (role === 'contour') surface.contour.push(nom);
  else if (role === 'ligne') {
    // 0.531.0 (n° 198) : insertion en cours : le point se range après le point choisi, et le suivant après lui.
    const insertion = insertionEnCours(surface);
    if (insertion) {
      insertion.ligne.noms.splice(insertion.ligne.noms.indexOf(insertion.apres) + 1, 0, nom);
      surface.insertion.apres = nom;
    } else ligneEnCours(surface).noms.push(nom);
  } else surface.points.push(nom);
  return { point: range };
}

/**
 * Efface le dernier point pris dans le levé, et l'enlève des surfaces de ce levé.
 * Renvoie le point effacé, ou null si le levé est vide.
 */
export function annulerDernierPoint(leve, surfaces) {
  const point = leve.points.pop();
  if (!point) return null;
  for (const surface of surfaces.filter((s) => s.leveId === leve.id)) {
    // 0.531.0 (n° 198) : le point inséré est retiré : le prochain se range après celui d'avant.
    const insertion = insertionEnCours(surface);
    if (insertion?.apres === point.nom) {
      const i = insertion.ligne.noms.indexOf(point.nom);
      if (i > 0) surface.insertion.apres = insertion.ligne.noms[i - 1];
      else delete surface.insertion;
    }
    surface.contour = surface.contour.filter((n) => n !== point.nom);
    surface.points = surface.points.filter((n) => n !== point.nom);
    for (const ligne of surface.lignesRupture) ligne.noms = ligne.noms.filter((n) => n !== point.nom);
  }
  return point;
}

/** Nombre de points du stock par rôle : { contour, lignes (non vides), pointsLignes, isoles }. */
export function resumeStock(surface) {
  const lignes = surface.lignesRupture.filter((l) => l.noms.length > 0);
  return {
    contour: surface.contour.length,
    lignes: lignes.length,
    pointsLignes: lignes.reduce((total, l) => total + l.noms.length, 0),
    isoles: surface.points.length,
  };
}

// --- Supprimer un levé du Terrain (surface levée ou levé libre) et ses points ---

/** Noms des points d'une surface ou d'un levé libre (contour, lignes, points choisis). */
const nomsDeLaLevee = (objet) => [...(objet.contour ?? []), ...(objet.lignesRupture ?? []).flatMap((l) => l.noms), ...(objet.points ?? []).filter((p) => typeof p === 'string')];

/** Le levé (surface ou levé libre) d'identifiant "id", avec la liste où il est rangé ; ou null. */
function trouverLevee(projet, id) {
  for (const cle of ['surfaces', 'autres']) {
    const objet = (projet[cle] ?? []).find((o) => o.id === id);
    if (objet) return { objet, cle };
  }
  return null;
}

/**
 * Points qui partent avec ce levé : les siens, sauf ceux qu'utilise encore une autre surface, un
 * autre levé libre ou une autre mesure du même levé du jour. Renvoie [nom].
 */
export function pointsDeLaLevee(projet, id) {
  const trouve = trouverLevee(projet, id);
  if (!trouve) return [];
  const { objet } = trouve;
  const propres = nomsDeLaLevee(objet);
  const memeLeve = (o) => o.leveId === objet.leveId && o.id !== id;
  const utilises = new Set([
    ...projet.surfaces.filter(memeLeve).flatMap(nomsDeLaLevee),
    ...(projet.autres ?? []).filter(memeLeve).flatMap(nomsDeLaLevee),
    ...projet.mesures.filter((m) => m.leveId === objet.leveId).flatMap(nomsDeLaMesure),
  ]);
  return [...new Set(propres)].filter((nom) => !utilises.has(nom));
}

/**
 * Supprime un levé du Terrain : la surface (ou le levé libre) et ses points (voir pointsDeLaLevee) ;
 * le levé du jour, s'il n'a plus rien, part aussi.
 * Renvoie { nom, points (nombre de points enlevés) } ou null s'il n'existe pas.
 */
export function supprimerLevee(projet, id) {
  const trouve = trouverLevee(projet, id);
  if (!trouve) return null;
  const { objet, cle } = trouve;
  const aRetirer = new Set(pointsDeLaLevee(projet, id));
  projet[cle] = projet[cle].filter((o) => o.id !== id);
  const leve = projet.leves.find((l) => l.id === objet.leveId);
  if (leve) {
    leve.points = leve.points.filter((p) => !aRetirer.has(p.nom));
    const encoreUtilise = [...projet.surfaces, ...(projet.autres ?? []), ...projet.mesures].some((o) => o.leveId === leve.id);
    if (leve.points.length === 0 && !encoreUtilise) projet.leves = projet.leves.filter((l) => l !== leve);
  }
  return { nom: objet.nom, points: aRetirer.size };
}
