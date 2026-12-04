// Plans de chantier 0.289.0 : convertisseur de blocs DXF, symboles modernisés, grues, base-vie à étage, feuille, DXF.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { lireBlocsDxf, blocIgnore, bornesPrimitives } from '../src/topo/blocs-dxf.js';
import {
  bibliothequeDepuisBlocs, materiau, adoucir, nuance, categorieDuBloc, separerRayon, transformeEscalier, primitivesEtage,
  symboleGrue, flechesDisponibles, chassisDisponibles, symboleChassis, surLeSymbole, rotationVers, versTerrainSymbole,
  versSymbole, poigneeRotation, coinsSymbole, equipementsVehicule, CLE_CONTENEUR, ARDOISE, BLANC_BLOC,
  grueLibre, chassisLibre, coteChassis, echelleDeLObjet,
} from '../src/topo/symboles.js';
import {
  nouveauPlanChantier, ajouterObjet, objetSousLePoint, deplacerObjet, resumeObjet, bordsDesTriangles, ajouterPhase, estPose,
  changerOrdre, angleDeLaLigne, texteSymbolesM, anneauxDuTas, aireSignee, materiauTas, MATERIAUX_TAS, couleurObjet, styleLigne,
} from '../src/topo/plan-chantier.js';
import {
  miseEnPageFeuille, FORMATS_FEUILLE, pagesDeLaFeuille, elementsLegende, textesCartouche, vueDuCadre, reglagesFeuille, centreDeDepart, objetsDeLaPage,
} from '../src/topo/feuille-chantier.js';
import { dxfPlanChantier, trianguler, aciProche, blocDuPose } from '../src/topo/plan-chantier-dxf.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { entreesBibliotheque, filtrerEntrees, ajouterSymbolesProjet } from '../src/plans-chantier/bibliotheque.js';

const BIB = JSON.parse(readFileSync(new URL('../src/plans-chantier/symboles-base.json', import.meta.url), 'utf8')).symboles;

/** Petit DXF : un bloc « Benne » (contour + hachure à trou + texte), un bloc « Engin » qui l'insère tourné, un leader. */
function dxfDeBlocs() {
  const l = [
    '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '0', 'LAYER', '2', 'B', '62', '3', '0', 'ENDTAB', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'BLOCKS',
    '0', 'BLOCK', '8', '0', '2', 'Benne', '70', '0', '10', '0', '20', '0',
    '0', 'LWPOLYLINE', '8', '0', '62', '0', '90', '4', '70', '1', '10', '0', '20', '0', '10', '4', '20', '0', '10', '4', '20', '2', '10', '0', '20', '2',
    '0', 'HATCH', '8', 'B', '2', 'SOLID', '70', '1', '91', '2',
    '92', '2', '72', '0', '73', '1', '93', '4', '10', '0', '20', '0', '10', '4', '20', '0', '10', '4', '20', '2', '10', '0', '20', '2', '97', '0',
    '92', '2', '72', '0', '73', '1', '93', '4', '10', '1', '20', '0.5', '10', '3', '20', '0.5', '10', '3', '20', '1.5', '10', '1', '20', '1.5', '97', '0',
    '0', 'TEXT', '8', '0', '62', '7', '10', '2', '20', '1', '40', '0.5', '1', 'BENNE', '72', '1', '73', '2', '11', '2', '21', '1',
    '0', 'ENDBLK',
    '0', 'BLOCK', '8', '0', '2', 'Engin', '70', '0', '10', '0', '20', '0',
    '0', 'INSERT', '8', '0', '2', 'Benne', '10', '10', '20', '0', '50', '90',
    '0', 'CIRCLE', '8', '0', '62', '1', '10', '0', '20', '0', '40', '1',
    '0', 'ENDBLK',
    '0', 'BLOCK', '8', '0', '2', 'MENSURA_LEADER1', '70', '0', '10', '0', '20', '0',
    '0', 'LINE', '8', '0', '10', '0', '20', '0', '11', '1', '21', '1', '0', 'ENDBLK',
    '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', '0', 'ENDSEC', '0', 'EOF',
  ];
  return l.join('\n');
}

describe('convertisseur de blocs DXF', () => {
  const { blocs, erreur } = lireBlocsDxf(dxfDeBlocs());
  it('lit les blocs nommés, dans l\'ordre de dessin, sans les MENSURA_LEADER', () => {
    expect(erreur).toBeNull();
    expect(blocs.map((b) => b.nom)).toEqual(['Benne', 'Engin']);
    expect(blocs[0].primitives.map((p) => p.g)).toEqual(['l', 'h', 't']);
    expect(blocIgnore('MENSURA_LEADER12')).toBe(true);
    expect(blocIgnore('*D12')).toBe(true);
  });
  it('couleurs : du bloc (0 et 7), du calque, ACI ; hachure à trou = 2 contours', () => {
    const [l, h, t] = blocs[0].primitives;
    expect(l.k).toBe('BB');
    expect(h.k).toBe('#00ff00');
    expect(h.p).toHaveLength(2);
    expect(h.m).toBe(false);
    expect(t).toMatchObject({ k: 'BB', t: 'BENNE', ah: 1, av: 2, x: 2, y: 1 });
  });
  it('bloc imbriqué : inséré tourné de 90° et déplacé', () => {
    const b = bornesPrimitives(blocs[1].primitives.filter((p) => p.g === 'h'));
    expect(b.xMin).toBeCloseTo(8, 6); // la benne tournée : x de 10 − 2 à 10, y de 0 à 4
    expect(b.xMax).toBeCloseTo(10, 6);
    expect(b.yMax).toBeCloseTo(4, 6);
    const texte = blocs[1].primitives.find((p) => p.g === 't');
    expect(texte.a).toBeCloseTo(90, 6);
  });
  it('refuse un fichier sans blocs', () => {
    expect(lireBlocsDxf('0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF').erreur).toMatch(/pas de blocs/);
  });
});

describe('modernisation', () => {
  it('matériaux d\'après la couleur d\'origine', () => {
    expect(materiau('#80bfff', true)[0]).toBe('vitre');
    expect(materiau('#333333', true)[0]).toBe('caoutchouc');
    expect(materiau('#adadad', true)[0]).toBe('metal');
    expect(materiau('#ffbf00', true)[0]).toBe('peinture');
    expect(materiau('#806040', true)[0]).toBe('gravats');
    expect(materiau('BB', true)).toEqual(['blanc', BLANC_BLOC]);
    expect(materiau('BB', false)).toEqual(['trait', ARDOISE]);
  });
  it('couleurs adoucies et nuances', () => {
    expect(adoucir('#ff0000')).not.toBe('#ff0000');
    expect(nuance('#808080', 1)).toBe('#ffffff');
    expect(nuance('#808080', -1)).toBe('#000000');
  });
  it('catégories', () => {
    expect(categorieDuBloc('Camion Toupie')).toBe('Véhicules');
    expect(categorieDuBloc('Pelle Chenille 5t')).toBe('Engins');
    expect(categorieDuBloc('Cône')).toBe('Sécurité');
    expect(categorieDuBloc('Base Vie Bureau')).toBe('Base-vie');
    expect(categorieDuBloc('Grue Tour sans chassis 40m')).toBe('Grues');
  });
  it('phares, feux et rétroviseurs : camions et chargeuse seulement', () => {
    const b = { xMin: -1.3, yMin: -4, xMax: 1.3, yMax: 4 };
    const e = equipementsVehicule('Camion Benne Plein', b);
    expect(e.filter((p) => p.mat === 'phare')).toHaveLength(2);
    expect(e.filter((p) => p.mat === 'feu')).toHaveLength(2);
    expect(equipementsVehicule('Chargeuse', b).length).toBeGreaterThan(0);
    expect(equipementsVehicule('Voiture Grise', b)).toEqual([]);
    expect(equipementsVehicule('Pelle Pneu', b)).toEqual([]);
  });
  it('bibliothèque : centrée, grue séparée de son rayon, parties cachées', () => {
    const { blocs } = lireBlocsDxf(dxfDeBlocs());
    const bib = bibliothequeDepuisBlocs(blocs, 'projet:');
    expect(bib[0].cle).toBe('projet:Benne');
    const b = bornesPrimitives(bib[0].primitives);
    expect((b.xMin + b.xMax) / 2).toBeCloseTo(0, 3);
    expect((b.yMin + b.yMax) / 2).toBeCloseTo(0, 3);
    const { grue, rayon } = separerRayon([{ g: 'c', r: 25 }, { g: 't', t: '25m' }, { g: 'c', r: 0.5 }, { g: 't', t: 'Flèche 25m' }]);
    expect(rayon).toHaveLength(2);
    expect(grue).toHaveLength(2);
  });
});

describe('bibliothèque livrée (Base_2023.dxf)', () => {
  it('59 symboles proposés, grues et châssis réglables', () => {
    expect(BIB.filter((s) => !s.cache)).toHaveLength(121); // 0.382.0 : + compacteur monocylindre ; 0.374.0 : + arbre à protéger ; 0.320.3 : + raboteuses W100 / W50, benne à béton de grue, 4 ouvriers ; 0.320.2 : + Fourgon benne ; 0.306.0 : + Finisseur Super 800 ; 0.305.0 : 2 pompes fixes cachées (pompe réglable) ; 0.292.0 : 59 du DXF − 8 retirés + manuscop, benne recyclage, 4 bennes de tri, douches, toupie dépliée + 62 dessinés
    expect(flechesDisponibles(BIB, 'tour')).toEqual([25, 30, 35, 40, 45, 50, 55, 60, 65, 70]);
    expect(flechesDisponibles(BIB, 'auto')).toEqual([20, 25, 30, 35, 40, 45, 50]);
    expect(chassisDisponibles(BIB)).toEqual(['3.80', '4.20', '4.50', '4.60', '6']);
    expect(symboleGrue(BIB, 'tour', 42).fleche).toBe(40);
    expect(symboleChassis(BIB, 'aucun')).toBeNull();
    expect(symboleChassis(BIB, '4.50').chassis).toBe('4.50');
  });
  it('la grue garde sa tour au point de base, son rayon à part (cercle de la longueur de la flèche)', () => {
    const g = symboleGrue(BIB, 'tour', 40);
    expect(g.rayon.some((p) => p.g === 'c' && Math.abs(p.r - 40) < 0.01)).toBe(true);
    expect(g.primitives.some((p) => p.g === 'c' && p.r >= 8)).toBe(false);
  });
  it('conteneur 6,04 × 2,47 m centré', () => {
    const c = BIB.find((s) => s.cle === CLE_CONTENEUR);
    expect(c.largeur).toBeCloseTo(6.04, 2);
    expect(c.hauteur).toBeCloseTo(2.47, 2);
    expect(c.boite[0]).toBeCloseTo(-3.02, 2);
  });
  it('entrées du panneau : grues, base-vie à étage, recherche sans accents', () => {
    const e = entreesBibliotheque(BIB);
    expect(e.map((x) => x.cle)).toEqual(expect.arrayContaining(['grue:tour', 'grue:auto', 'etage', 'base:WC homme / femme']));
    expect(e.some((x) => x.cle.startsWith('base:Grue '))).toBe(false);
    expect(filtrerEntrees(e, '', 'cone').map((x) => x.nom)).toEqual(['Cône']);
    expect(filtrerEntrees(e, 'Véhicules').every((x) => x.categorie === 'Véhicules')).toBe(true);
  });
  it('symboles importés : ajoutés, ou remplacés s\'ils ont le même nom', () => {
    const projet = {};
    expect(ajouterSymbolesProjet(projet, [{ cle: 'projet:A' }, { cle: 'projet:B' }])).toEqual({ ajoutes: 2, remplaces: 0 });
    expect(ajouterSymbolesProjet(projet, [{ cle: 'projet:A', nom: 'neuf' }])).toEqual({ ajoutes: 0, remplaces: 1 });
    expect(projet.symboles).toHaveLength(2);
  });
});

describe('base-vie à étage : 8 poses de l\'escalier', () => {
  it('4 coins × 2 sens (miroirs et échange des axes)', () => {
    const L = 6;
    const W = 2.5;
    expect(transformeEscalier(0, L, W)(1, -0.5)).toEqual([1, -0.5]);
    expect(transformeEscalier(1, L, W)(1, -0.5)).toEqual([-0.5, 1]); // le long du petit côté
    expect(transformeEscalier(2, L, W)(1, -0.5)).toEqual([5, -0.5]); // coin bas droit
    expect(transformeEscalier(4, L, W)(1, -0.5)).toEqual([5, 3]); // coin haut droit
    expect(transformeEscalier(6, L, W)(1, -0.5)).toEqual([1, 3]); // coin haut gauche
  });
  it('l\'escalier reste collé au conteneur, à son coin, dans chaque pose', () => {
    const c = BIB.find((s) => s.cle === CLE_CONTENEUR);
    for (let pose = 0; pose < 8; pose++) {
      const { dessous, rez, etage } = primitivesEtage(BIB, pose);
      expect(rez).toBe(c.primitives);
      expect(etage.length).toBe(c.primitives.length);
      const b = bornesPrimitives(dessous);
      // L'escalier (3,8 × 3,25 m) déborde du conteneur d'au plus 0,8 m (le palier) d'un côté.
      expect(b.xMax - b.xMin + b.yMax - b.yMin).toBeCloseTo(3.8 + 3.25, 1);
      const coinX = Math.floor(pose / 2) === 1 || Math.floor(pose / 2) === 2 ? 1 : -1;
      const coinY = Math.floor(pose / 2) >= 2 ? 1 : -1;
      expect(Math.sign(coinX > 0 ? b.xMax : b.xMin)).toBe(coinX);
      expect(Math.sign(coinY > 0 ? b.yMax : b.yMin)).toBe(coinY);
    }
  });
});

describe('symbole posé : toucher, tourner, déplacer', () => {
  const s = { boite: [-3, -1, 3, 1] };
  const o = { type: 'symbole', point: [100, 200], rotation: 90, cle: 'x' };
  it('repères terrain ↔ symbole (rotation trigonométrique)', () => {
    expect(versTerrainSymbole(o)(3, 0).map((v) => Math.round(v * 1e6) / 1e6)).toEqual([100, 203]);
    expect(versSymbole(o, [100, 203]).map((v) => Math.round(v * 1e6) / 1e6)).toEqual([3, 0]);
  });
  it('dans la boîte tournée', () => {
    expect(surLeSymbole(o, s, [100.5, 202.5])).toBe(true);
    expect(surLeSymbole(o, s, [102.5, 200])).toBe(false);
    expect(coinsSymbole(o, s)).toHaveLength(4);
  });
  it('poignée de rotation devant le symbole, rotation vers un point', () => {
    const p = poigneeRotation(o, s);
    expect(p[0]).toBeCloseTo(100, 6);
    expect(p[1]).toBeGreaterThan(203);
    expect(rotationVers(o, [90, 200])).toBe(180);
    expect(rotationVers(o, [100, 190])).toBe(270);
  });
  it('dans le plan de chantier : choisi, déplacé, résumé', () => {
    const plan = nouveauPlanChantier('PIC', 'installation', '2026-11-23T10:00:00Z');
    expect(plan.fond.ortho).toBe(true);
    const g = ajouterObjet(plan, { type: 'grue', point: [0, 0], modele: 'tour', fleche: 40, chassis: '4.50' });
    const x = ajouterObjet(plan, { type: 'symbole', point: [10, 0], cle: 'base:WC' });
    expect(estPose(g)).toBe(true);
    expect(objetSousLePoint(plan.objets, [10.2, 0.1], 0.5, () => true).id).toBe(x.id);
    expect(objetSousLePoint(plan.objets, [50, 50], 0.5, (ob, p) => ob.id === g.id && Math.hypot(...p) < 100).id).toBe(g.id);
    deplacerObjet(x, 1, 2);
    expect(x.point).toEqual([11, 2]);
    expect(resumeObjet(g)).toBe('Grue à tour · flèche 40 m · châssis 4.50');
    expect(resumeObjet(x)).toBe('WC');
    expect(resumeObjet({ type: 'symbole', cle: CLE_CONTENEUR, etage: { pose: 0 } })).toBe('Base-vie à étage');
  });
});

describe('fond : bords des surfaces', () => {
  it('seuls les côtés d\'un seul triangle', () => {
    const p = (est, nord) => ({ est, nord });
    const bords = bordsDesTriangles([[p(0, 0), p(1, 0), p(1, 1)], [p(0, 0), p(1, 1), p(0, 1)]]);
    expect(bords).toHaveLength(4);
  });
});

describe('feuille', () => {
  it('A3 paysage : cadre, cartouche en bas à droite, légende au-dessus', () => {
    const m = miseEnPageFeuille('a3', 'paysage', 4);
    expect(m.page).toEqual({ largeur: 420, hauteur: 297 });
    expect(m.k).toBe(1);
    expect(m.cartouche.x + m.cartouche.l).toBeCloseTo(m.cadre.x + m.cadre.l, 6);
    expect(m.cartouche.y + m.cartouche.h).toBeCloseTo(m.cadre.y + m.cadre.h, 6);
    expect(m.legende.y + m.legende.h).toBeCloseTo(m.cartouche.y, 6);
    expect(miseEnPageFeuille('a1', 'portrait').page).toEqual({ largeur: 594, hauteur: 841 });
    expect(miseEnPageFeuille('a4').k).toBeCloseTo(297 / 420, 6);
  });
  it('une page par phase, avec les phases « sur toutes les pages »', () => {
    const plan = nouveauPlanChantier('Phasage', 'phasage');
    const p1 = plan.phases[0];
    p1.commune = true;
    const p2 = ajouterPhase(plan);
    const p3 = ajouterPhase(plan);
    plan.feuille = { pages: 'phases' };
    const pages = pagesDeLaFeuille(plan);
    expect(pages.map((x) => x.titre)).toEqual(['2 - Phase', '3 - Phase']); // 0.355.0 : titre = numéro automatique + nom
    expect(pages[0].phases).toEqual([p1.id, p2.id]);
    plan.feuille = { pages: 'une', phase: p3.id }; // 0.355.0 : une seule phase choisie dans la présentation
    expect(pagesDeLaFeuille(plan).map((x) => [x.titre, x.phase])).toEqual([['3 - Phase', p3.id]]);
    ajouterObjet(plan, { type: 'zone', phase: p1.id, points: [[0, 0], [1, 0], [1, 1]], categorie: 'emprise' });
    ajouterObjet(plan, { type: 'zone', phase: p3.id, points: [[0, 0], [1, 0], [1, 1]], categorie: 'stockage' });
    expect(objetsDeLaPage(plan, pages[0])).toHaveLength(1);
    expect(objetsDeLaPage(plan, pages[1])).toHaveLength(2);
    plan.feuille.pages = 'une';
    expect(pagesDeLaFeuille(plan)).toHaveLength(1);
  });
  it('légende : chaque genre une fois, zones d\'abord', () => {
    const objets = [
      { type: 'symbole', cle: 'base:WC' }, { type: 'ligne', style: 'cloture' }, { type: 'zone', categorie: 'stockage' },
      { type: 'ligne', style: 'cloture' }, { type: 'zone', categorie: 'stockage' }, { type: 'grue', modele: 'tour', fleche: 40 },
      { type: 'fleche' }, { type: 'symbole', cle: CLE_CONTENEUR, etage: { pose: 1 } },
    ];
    const l = elementsLegende(objets, (c) => c.replace('base:', ''));
    expect(l.map((x) => x.nom)).toEqual(['Stockage', 'Clôture de chantier', 'Sens de circulation', 'WC', 'Grue à tour, flèche 40 m', 'Base-vie à étage']);
  });
  it('cartouche : textes dans la partie droite ; vue du cadre à l\'échelle', () => {
    const k = { x: 200, y: 250, l: 135, h: 36 };
    const t = textesCartouche(k, 1, { affaire: '10 203', projet: 'Gland', titre: 'PIC', phase: '', echelle: 200, format: 'A3 paysage', date: '23.11.2026', indice: 'B', auteur: '' });
    expect(t.map((x) => x.texte)).toEqual(['10 203', 'Gland', 'PIC', 'Indice B', 'Échelle 1:200', 'Format A3 paysage', 'Date 23.11.2026']); // l'indice sous le nom du plan
    expect(Math.min(...t.map((x) => x.x))).toBeGreaterThan(k.x + k.l * 0.4);
    const v = vueDuCadre({ echelle: 200 }, { l: 400, h: 277 }, 2, [2500000, 1118000]);
    expect(v.echelle).toBe(10); // 2 px / mm × 1000 / 200
    expect(v.largeur).toBe(800);
  });
  it('réglages de départ et centre', () => {
    const plan = nouveauPlanChantier('PIC');
    expect(reglagesFeuille(plan)).toMatchObject({ format: 'a3', orientation: 'paysage', pages: 'une', logo: 'defaut', indice: 'A' });
    expect(centreDeDepart(plan, [])).toBeNull();
    ajouterObjet(plan, { type: 'zone', points: [[0, 0], [10, 0], [10, 4]], categorie: 'stockage' });
    expect(centreDeDepart(plan)).toEqual([5, 2]);
  });
});

describe('export DXF', () => {
  it('triangulation d\'un polygone (carré, L)', () => {
    expect(trianguler([0, 0, 2, 0, 2, 2, 0, 2])).toHaveLength(2);
    const l = trianguler([0, 0, 3, 0, 3, 1, 1, 1, 1, 3, 0, 3]);
    const aire = l.reduce((s, [ax, ay, bx, by, cx, cy]) => s + Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2, 0);
    expect(aire).toBeCloseTo(5, 9);
  });
  it('couleurs AutoCAD proches', () => {
    expect(aciProche('#ff0000')).toBe(1);
    expect(aciProche('#0000ff')).toBe(5);
    expect(aciProche('#000000')).toBe(250);
  });
  it('plan → DXF relu par Topo : calques par phase, symboles en blocs, rayon de grue à part', () => {
    const plan = nouveauPlanChantier('PIC');
    ajouterObjet(plan, { type: 'zone', points: [[2500000, 1118000], [2500030, 1118000], [2500030, 1118020]], categorie: 'stockage', afficherSurface: true });
    ajouterObjet(plan, { type: 'ligne', points: [[2500000, 1118000], [2500040, 1118000]], style: 'elec' });
    ajouterObjet(plan, { type: 'grue', point: [2500010, 1118010], modele: 'tour', fleche: 40, chassis: '4.50', rotation: 30 });
    ajouterObjet(plan, { type: 'symbole', point: [2500020, 1118005], cle: 'base:WC', rotation: 45 });
    ajouterObjet(plan, { type: 'symbole', point: [2500025, 1118015], cle: CLE_CONTENEUR, etage: { pose: 3, textes: ['1er', 'Rez'] } });
    const texte = dxfPlanChantier(plan, BIB);
    expect(texte).toContain('PC_GRUE_TOUR_40M_4_50');
    expect(texte).toContain('PC_BASE_VIE_ETAGE_P4');
    expect((texte.match(/\r\nINSERT\r\n/g) ?? []).length).toBe(3);
    const { plan: relu } = lirePlanDxf(texte, 'pic.dxf');
    const calques = relu.calques.map((c) => c.nom);
    expect(calques).toEqual(expect.arrayContaining(['PC_PHASE_1_ZONE_STOCKAGE', 'PC_PHASE_1_ELECTRICITE', 'PC_PHASE_1_GRUES', 'PC_GRUES_RAYON', 'PC_PHASE_1_SYMBOLES']));
    expect(relu.contenu.textes.map((t) => t.t)).toEqual(expect.arrayContaining(['ELEC', '1er', 'Rez', '300 m2']));
    expect(relu.contenu.cercles.some((c) => Math.abs(c.r - 40) < 0.01)).toBe(true);
    expect(blocDuPose({ type: 'symbole', cle: 'inconnu' }, BIB)).toBeNull();
  });
});

describe('0.290.0 : grue et châssis à longueur libre, ordre de dessin, orientation', () => {
  it('flèche tapée : la flèche s\'allonge, la tour et la contre-flèche restent, rayon à la longueur tapée', () => {
    const base = symboleGrue(BIB, 'tour', 40);
    const g = grueLibre(BIB, 'tour', 42.5);
    expect(g.fleche).toBe(42.5);
    expect(g.boite[2]).toBeCloseTo(2 + (base.boite[2] - 2) * (40.5 / 38), 2);
    expect(g.boite[0]).toBeCloseTo(base.boite[0], 6); // contre-flèche inchangée
    expect(g.rayon.find((p) => p.g === 'c' && p.r === 42.5)).toBeTruthy();
    expect(g.rayon.filter((p) => p.g === 'c').map((p) => p.r)).toEqual([42.5, 20, 25, 30, 35, 40]);
    expect(g.primitives.some((p) => p.g === 't' && p.t.includes('42.5m'))).toBe(true);
    expect(grueLibre(BIB, 'tour', 500).fleche).toBe(90); // borné
    expect(grueLibre(BIB, 'tour', 40).primitives).toBe(base.primitives); // longueur du DXF : bloc tel quel
  });
  it('châssis : côté libre, mis à l\'échelle et coté', () => {
    expect(coteChassis('4.50')).toBe(4.5);
    expect(coteChassis('aucun')).toBeNull();
    expect(coteChassis('5,2')).toBe(5.2);
    const c = chassisLibre(BIB, '5.20');
    expect(c.cote).toBe(5.2);
    const textes = c.primitives.filter((p) => p.g === 't').map((p) => p.t);
    expect(textes).toEqual(['5.20 m', '5.20 m']);
    const b = bornesPrimitives(c.primitives.filter((p) => p.mat !== 'trait' || p.k !== '#0f172a'));
    expect(b.xMax - b.xMin).toBeGreaterThan(5.2); // pieds compris
    expect(chassisLibre(BIB, 'aucun')).toBeNull();
  });
  it('ordre de dessin : premier plan, arrière-plan, d\'un cran', () => {
    const plan = nouveauPlanChantier('PIC');
    const [a, b, c] = ['a', 'b', 'c'].map((t) => ajouterObjet(plan, { type: 'texte', point: [0, 0], texte: t }));
    expect(changerOrdre(plan, a.id, 'devant')).toBe(true);
    expect(plan.objets.map((o) => o.texte)).toEqual(['b', 'c', 'a']);
    expect(changerOrdre(plan, a.id, 'devant')).toBe(false);
    changerOrdre(plan, a.id, 'descendre');
    expect(plan.objets.map((o) => o.texte)).toEqual(['b', 'a', 'c']);
    changerOrdre(plan, c.id, 'arriere');
    expect(plan.objets.map((o) => o.texte)).toEqual(['c', 'b', 'a']);
    expect(changerOrdre(plan, 'x', 'devant')).toBe(false);
    expect(b).toBeTruthy();
  });
  it('aligner sur une ligne : angle du segment le plus proche, sans se retourner', () => {
    const lignes = [{ points: [{ est: 0, nord: 0 }, { est: 10, nord: 10 }], ferme: false }];
    expect(angleDeLaLigne(lignes, [5, 5.2], 1, 0)).toBe(45);
    expect(angleDeLaLigne(lignes, [5, 5.2], 1, 200)).toBe(225); // le sens le plus proche de la rotation actuelle
    expect(angleDeLaLigne(lignes, [50, 0], 1, 0)).toBeNull();
  });
});

describe('0.291.0 : retouches de la bibliothèque (retours du 23.11) et symboles dessinés', () => {
  const nom = (n) => BIB.find((x) => x.nom === n);
  it('retirés : passerelle, radier, parties de la pelle, table du finisseur, parties du manuscop', () => {
    for (const n of ['Base Vie Etage passerelle', 'radier', 'Pelle Chenille Chassis', 'Pelle Chenille base', 'Finisseur Table', 'manuscop base', 'Maniscop tourelle']) expect(nom(n).cache).toBe(true);
    expect(nom('Manuscop (télescopique rotatif)').cache).toBeUndefined();
  });
  it('WC seul retiré (il reste « WC homme / femme »)', () => {
    expect(nom('WC').cache).toBe(true);
    expect(nom('WC homme / femme').cache).toBeUndefined();
  });
  it('éclair jaune, gravats dans le dumper plein, voitures dans le même sens', () => {
    expect(nom('Elec').primitives.some((p) => p.k === '#facc15')).toBe(true);
    expect(nom('Dumper plein').primitives.filter((p) => p.mat === 'gravats').length).toBeGreaterThan(10);
    expect(nom('Voiture Grise').largeur).toBeCloseTo(nom('Voiture Blanche').largeur, 2);
    expect(nom('Voiture Grise').hauteur).toBeGreaterThan(4);
  });
  it('symboles dessinés présents, centrés, dans leur catégorie', () => {
    for (const [n, c] of [['Tracteur + benne', 'Véhicules'], ['Camion citerne', 'Véhicules'], ['Camion carburant', 'Véhicules'], ['Camion balai', 'Véhicules'],
      ['Camion bitume', 'Véhicules'], ['Niveleuse', 'Engins'], ['WC homme / femme', 'Base-vie'], ['Benne recyclage', 'Base-vie'],
      ['Panneau Chantier interdit au public', 'Sécurité'], ['Casque obligatoire', 'Sécurité'], ['Chaussures de sécurité obligatoires', 'Sécurité'],
      ['Feu de chantier', 'Signalisation'], ['Signal Vitesse maximale 30', 'Signalisation'], ['Balise de guidage – bandes montant vers la droite', 'Signalisation']]) {
      const x = nom(n);
      expect(x?.categorie, n).toBe(c);
      expect((x.boite[0] + x.boite[2]) / 2).toBeCloseTo(0, 2);
    }
    expect(nom('Portail').largeur).toBeGreaterThan(5); // 2 vantaux de 2,5 m + poteaux
    expect(nom('Tri Lattes').hauteur).toBeCloseTo(3.05, 1);
  });
  it('grue automontante posée avec son châssis de 4,20 m', () => {
    expect(entreesBibliotheque(BIB).find((x) => x.cle === 'grue:auto').pose.chassis).toBe('4.20');
  });
});

describe('0.292.0 : texte unique, échelle d\'un bloc, tas de stock, nouvelles lignes, nouveaux symboles', () => {
  const nom = (n) => BIB.find((x) => x.nom === n);
  it('taille du texte des symboles : mm sur le papier × échelle du plan', () => {
    expect(texteSymbolesM({ echelle: 200 })).toBeCloseTo(0.6, 9); // 3 mm au départ
    expect(texteSymbolesM({ echelle: 500, tailleTexteMm: 2 })).toBeCloseTo(1.0, 9);
    expect(texteSymbolesM({ echelle: 200, tailleTexteMm: 99 })).toBeCloseTo(2.4, 9); // borné à 12 mm
  });
  it('échelle d\'un bloc : la boîte, le toucher et la poignée suivent ; la grue n\'a pas d\'échelle', () => {
    const s = { boite: [-3, -1, 3, 1] };
    const o = { type: 'symbole', point: [100, 200], rotation: 0, echelle: 2 };
    expect(echelleDeLObjet(o)).toBe(2);
    expect(echelleDeLObjet({ type: 'grue', echelle: 3 })).toBe(1);
    expect(echelleDeLObjet({ type: 'symbole', echelle: 0 })).toBe(1);
    expect(coinsSymbole(o, s)[1]).toEqual([106, 198]);
    expect(surLeSymbole(o, s, [105, 201.5])).toBe(true);
    expect(surLeSymbole({ ...o, echelle: 1 }, s, [105, 201.5])).toBe(false);
    expect(versSymbole(o, [106, 202])).toEqual([3, 1]);
  });
  it('tas de stock : anneaux vers l\'intérieur, sens du contour sans importance, limités par la taille de la zone', () => {
    const carre = [[0, 0], [20, 0], [20, 20], [0, 20]];
    const t = anneauxDuTas(carre, 3, 1.5);
    expect(t.largeur).toBeCloseTo(4.5, 9);
    expect(t.anneaux).toHaveLength(6);
    expect(aireSignee(carre)).toBe(400);
    const xs = t.anneaux.at(-1).map((p) => p[0]);
    expect(Math.min(...xs)).toBeCloseTo(4.5, 6);
    expect(Math.max(...xs)).toBeCloseTo(15.5, 6);
    const horaire = [...carre].reverse();
    expect(anneauxDuTas(horaire, 3, 1.5).sens).toBe(-1);
    expect(Math.min(...anneauxDuTas(horaire, 3, 1.5).anneaux.at(-1).map((p) => p[0]))).toBeCloseTo(4.5, 6);
    expect(anneauxDuTas([[0, 0], [4, 0], [4, 4], [0, 4]], 10, 3).largeur).toBeCloseTo(1.8, 9); // 45 % de 4 m
  });
  it('matériaux de tas : couleur du matériau, nom dans la légende', () => {
    const plan = nouveauPlanChantier('PIC');
    const z = ajouterObjet(plan, { type: 'zone', points: [[0, 0], [10, 0], [10, 5]], categorie: 'stockage', materiau: 'sable', tasH: 3 });
    expect(couleurObjet(plan, z)).toBe(materiauTas('sable').couleur);
    expect(elementsLegende([z]).map((x) => x.nom)).toEqual(['Stock : Sable']);
    expect(MATERIAUX_TAS.map((m) => m.cle)).toContain('gravier');
  });
  it('nouvelles lignes en bande : GBA, échafaudage, filet, Heras', () => {
    for (const c of ['gba', 'echafaudage', 'filet', 'heras', 'haie']) expect(styleLigne(c).motif.largeurM).toBeGreaterThan(0);
    expect(styleLigne('gba').nom).toBe('Glissière béton (GBA)');
  });
  it('anciens symboles retouchés : benne recyclage jaune avec logo vert, bennes de tri, dumper vide de la couleur des côtés', () => {
    const r = nom('Benne recyclage');
    expect(r.primitives.some((p) => p.g === 't')).toBe(false);
    expect(r.plan2D).toBe('nouveau'); // 0.422.0 (n° 98) : nouveau 2D tiré du modèle 3D (logo bleu de la planche du 03.12)
    expect(r.largeur).toBeCloseTo(nom('Benne à déchets').largeur, 2);
    for (const n of ['bois', 'métal', 'inertes', 'plâtre']) expect(nom(`Benne de tri – ${n}`).primitives.some((p) => p.g === 't')).toBe(true);
    const vide = nom('Dumper Vide').primitives[5];
    expect(vide.k).toBe(nom('Dumper Vide').primitives[1].k);
    expect(nom('Camion Benne Plein').primitives.some((p) => p.g === 'h' && p.k === '#7c6a58')).toBe(true); // 0.422.0 : terre du modèle 3D
    expect(nom('Interdiction de parquer').cle).toBe('base:2.50interdictiondeparquer');
  });
  it('portail refait, 2 balises, 4 signaux de circulation alternée, trilattes + panneau 2 fois plus grand', () => {
    expect(nom('Portail').largeur).toBeGreaterThan(5);
    expect(nom('Portail').primitives.some((p) => p.m)).toBe(true); // zone balayée à l\'ouverture
    expect(nom('Portail coulissant').largeur).toBeGreaterThan(8);
    const g = nom('Balise de guidage – bandes montant vers la gauche');
    const d = nom('Balise de guidage – bandes montant vers la droite');
    expect(g.largeur).toBe(d.largeur);
    expect(BIB.filter((x) => x.nom.startsWith('Signal Priorité')).map((x) => x.nom)).toHaveLength(4);
    expect(nom('Tri lattes + travaux').largeur).toBeGreaterThan(1.5); // panneau de 0,9 m × 1,8
  });
  it('nouveaux symboles : véhicules, camions grues (4 tailles, pliés / dépliés), installations, stockage', () => {
    const attendus = [
      ['Camion pompe à béton (plié)', 'Véhicules'], ['Camion pompe à béton (déplié)', 'Véhicules'], ['Camion toupie (goulotte dépliée)', 'Véhicules'],
      ['Nacelle articulée (repliée)', 'Engins'], ['Élévateur à ciseaux', 'Engins'], ['Compresseur', 'Engins'], ['Bétonnière', 'Engins'],
      ['Centrale à béton mobile', 'Installations'], ['Silo à ciment', 'Installations'], ['Poste de lavage des roues', 'Installations'], ['Mât d\'éclairage', 'Installations'],
      ['Extincteur', 'Sécurité'], ['Arbre à protéger', 'Sécurité'], ['Abri à vélos', 'Base-vie'], ['Douches', 'Base-vie'], ['Benne Decantation', 'Base-vie'],
      ['Banche avec lest', 'Stockage'], ['Palette de tuyaux PVC', 'Stockage'], ['Plaques de roulage', 'Stockage'], ['Regards préfabriqués', 'Stockage'],
    ];
    for (const [n, c] of attendus) expect(nom(n)?.categorie, n).toBe(c);
    expect(nom('Arbre à protéger').largeur).toBeCloseTo(9.24, 1); // clôture à 4,5 m du tronc (+ piquets)
    for (const t of [40, 100, 200, 350]) for (const e of ['plié', 'déplié']) expect(nom(`Camion grue ${t} t (${e})`)?.categorie).toBe('Grues');
    // Le camion reste au point de base : la flèche déployée ne le décale pas.
    const plie = nom('Camion grue 100 t (plié)');
    const deplie = nom('Camion grue 100 t (déplié)');
    expect(plie.boite[1]).toBeCloseTo(-6.6, 1);
    expect(deplie.boite[3]).toBeGreaterThan(35);
    expect(deplie.largeur).toBeGreaterThan(8); // appuis sortis
    expect(nom('Camion carburant').primitives.some((p) => p.k === '#f5c518')).toBe(true); // cabine aux couleurs Perrin
  });
  it('dxf : échelle du bloc (codes 41 / 42 / 43), texte de la même taille dans les blocs, lignes en bande épaisses', () => {
    const plan = nouveauPlanChantier('PIC');
    ajouterObjet(plan, { type: 'symbole', point: [2500000, 1118000], cle: 'base:Base Vie Bureau', echelle: 0.5 });
    ajouterObjet(plan, { type: 'ligne', style: 'gba', points: [[2500000, 1118000], [2500020, 1118000]] });
    const texte = dxfPlanChantier(plan, BIB);
    expect(texte).toMatch(/\r\n41\r\n0\.500\r\n42\r\n0\.500\r\n43\r\n0\.500\r\n/);
    expect(texte).toContain('_T120'); // 0,6 m / 0,5 = 1,2 m dans le bloc
    expect(texte).toMatch(/\r\n40\r\n0\.600\r\n41\r\n0\.600\r\n/); // largeur de la polyligne GBA
    const { plan: relu } = lirePlanDxf(texte, 'x.dxf');
    expect(relu.calques.map((c) => c.nom)).toEqual(expect.arrayContaining(['PC_PHASE_1_GLISSIERE_BETON_GBA_']));
    expect(blocDuPose({ type: 'symbole', cle: 'base:Base Vie Bureau' }, BIB, 0.6).nom).toMatch(/_T60$/);
  });
});

describe('blocs dynamiques (0.293.0)', () => {
  it('grue mobile : la tourelle tourne, les stabilisateurs et la taille changent la boîte', async () => {
    const { grueMobile, grueDeLObjet } = await import('../src/topo/grue-mobile.js');
    const a = grueMobile({ tonnes: 100, fleche: 25, tourelle: 0 });
    const b = grueMobile({ tonnes: 100, fleche: 25, tourelle: 90 });
    expect(a.modele).toBe('mobile');
    expect(b.boite).not.toEqual(a.boite); // flèche vers l'avant ou sur le côté
    expect(Math.abs(b.boite[2] - b.boite[0])).toBeGreaterThan(Math.abs(a.boite[2] - a.boite[0]));
    expect(grueMobile({ tonnes: 100, fleche: 25, tourelle: 0, stabilisateurs: false }).boite).not.toEqual(a.boite);
    expect(grueMobile({ tonnes: 350, fleche: 25, tourelle: 0 }).boite[3] - a.boite[1]).toBeGreaterThan(0);
    expect(grueMobile({ tonnes: 100, fleche: 25, tourelle: 0 })).toBe(a); // gardée en mémoire
    expect(grueDeLObjet(BIB, { type: 'grue', modele: 'mobile', tonnes: 40, fleche: 12 }).tonnes).toBe(40);
  });

  it('grue à tour : la flèche s\'oriente sans bouger le châssis', async () => {
    const { grueDeLObjet } = await import('../src/topo/grue-mobile.js');
    const base = grueDeLObjet(BIB, { type: 'grue', modele: 'tour', fleche: 40 });
    const tournee = grueDeLObjet(BIB, { type: 'grue', modele: 'tour', fleche: 40, rotationFleche: 90 });
    expect(tournee.primitives.length).toBe(base.primitives.length);
    expect(tournee.boite).not.toEqual(base.boite);
  });

  it('DXF : le nom du bloc d\'une grue mobile rappelle sa taille et sa tourelle', () => {
    const o = { type: 'grue', modele: 'mobile', tonnes: 200, fleche: 30, tourelle: 45, point: [0, 0], rotation: 0 };
    expect(blocDuPose(o, BIB, 0.3).nom).toMatch(/GRUE_MOBILE_.*200T/);
  });

  it('tous les textes des symboles sortent à la même hauteur (texteU)', async () => {
    const { dessinerPrimitives } = await import('../src/plans-chantier/dessin.js');
    const tailles = new Set();
    const ctx = new Proxy({}, {
      get: (c, k) => (k === 'fillText' ? () => { tailles.add(String(c.font).match(/([\d.]+)px/)?.[1]); } : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : k in c ? c[k] : () => {}),
      set: (c, k, v) => { c[k] = v; return true; },
    });
    let n = 0;
    for (const s of BIB.filter((x) => !x.cache && x.primitives.some((p) => p.g === 't'))) {
      dessinerPrimitives(ctx, s.primitives, 20, 1, { texteU: 0.6 });
      n++;
    }
    expect(n).toBeGreaterThan(10);
    expect(tailles.size).toBe(1);
  });
});

describe('cotations et ligne de repère (0.293.0)', () => {
  it('cotation de longueur : valeur, traits de rappel, côté de la ligne de cote', async () => {
    const { geometrieCotation } = await import('../src/topo/plan-chantier.js');
    const g = geometrieCotation({ type: 'cotation', genre: 'longueur', points: [[0, 0], [10, 0]], decalage: 2 });
    expect(g.valeur).toBeCloseTo(10, 6);
    expect(g.texte.t).toBe('10.00 m');
    expect(g.lignes).toHaveLength(3);
    expect(g.lignes[2][0]).toEqual([0, 2]); // ligne de cote à 2 m à gauche de A → B
    expect(g.texte.angle).toBe(0);
    // texte jamais à l'envers
    expect(geometrieCotation({ genre: 'longueur', points: [[10, 0], [0, 0]], decalage: 1 }).texte.angle).toBe(0);
  });

  it('cotation d\'angle : 90° entre Est et Nord, arc entre les côtés', async () => {
    const { geometrieCotation } = await import('../src/topo/plan-chantier.js');
    const g = geometrieCotation({ genre: 'angle', points: [[0, 0], [5, 0], [0, 5]] });
    expect(g.valeur).toBeCloseTo(90, 6);
    expect(g.texte.t).toBe('90.00°');
    expect(g.arc.length).toBeGreaterThan(8);
    expect(geometrieCotation({ genre: 'angle', points: [[0, 0], [5, 0], [5, 5]] }).valeur).toBeCloseTo(45, 6);
  });

  it('la cotation se choisit, est dans le DXF et dans le résumé', () => {
    const plan = nouveauPlanChantier('t', 'pic');
    const o = ajouterObjet(plan, { type: 'cotation', genre: 'longueur', points: [[0, 0], [10, 0]], decalage: 2 });
    expect(objetSousLePoint(plan.objets, [5, 2], 0.3)?.id).toBe(o.id);
    expect(resumeObjet(o)).toContain('10.00 m');
    expect(dxfPlanChantier(plan, BIB)).toContain('COTATIONS');
  });

  it('la ligne de repère d\'un texte se touche sur toute sa longueur', () => {
    const plan = nouveauPlanChantier('t', 'pic');
    const t = ajouterObjet(plan, { type: 'texte', point: [0, 0], texte: 'Grue', taille: 1, repere: [20, 0] });
    expect(objetSousLePoint(plan.objets, [10, 0.4], 0.3)?.id).toBe(t.id);
    expect(objetSousLePoint(plan.objets, [20.5, 0.5], 0.3)?.id).toBe(t.id);
    expect(objetSousLePoint(plan.objets, [10, 3], 0.3)).toBeNull();
  });
});

describe('gestion des phases (0.293.0)', () => {
  const planPhases = async () => {
    const m = await import('../src/topo/plan-chantier.js');
    const plan = m.nouveauPlanChantier('t', 'pic');
    m.ajouterPhase(plan, 'Phase 2');
    m.ajouterPhase(plan, 'Phase 3');
    const [p1, p2, p3] = plan.phases.map((p) => p.id);
    const mk = (phase, extra = {}) => m.ajouterObjet(plan, { type: 'zone', categorie: 'installation', points: [[0, 0], [5, 0], [5, 5]], phase, ...extra });
    return { m, plan, p1, p2, p3, a: mk(p1), b: mk(p2), c: mk(p3) };
  };

  it('sans règle : seule la phase en cours est montrée (et celles « sur toutes les pages »)', async () => {
    const { m, plan, p1, p2, p3, a, b, c } = await planPhases();
    expect(m.objetsVus(plan, p1).map((o) => o.id)).toEqual([a.id]);
    expect(m.objetsVus(plan, p2).map((o) => o.id)).toEqual([b.id]);
    plan.phases.find((p) => p.id === p3).commune = true;
    expect(m.objetsVus(plan, p2).map((o) => o.id)).toEqual([b.id, c.id]);
  });

  it('matrice : phase 1 ne voit pas 2 et 3 mais 4 ; phase 2 voit 1 estompée et 3', async () => {
    const { m, plan, p1, p2, p3, a, b, c } = await planPhases();
    m.reglerVue(plan, p1, p2, { mode: 'cache' });
    m.reglerVue(plan, p1, p3, { mode: 'cache' });
    expect(m.objetsVus(plan, p1).map((o) => o.id)).toEqual([a.id]);
    m.reglerVue(plan, p2, p1, { mode: 'estompe', opacite: 0.4 });
    m.reglerVue(plan, p2, p3, { mode: 'normal' });
    const vus = m.objetsVus(plan, p2);
    expect(vus.map((o) => o.id)).toEqual([a.id, b.id, c.id]);
    expect(vus[0].rendu).toEqual({ mode: 'estompe', opacite: 0.4, couleur: plan.phases[0].couleur }); // couleur de la phase de l'élément
    expect(vus[1].rendu).toBeUndefined();
  });

  it('éléments dont la fin est passée, genres et éléments cachés, couleur unique', async () => {
    const { m, plan, p1, p2, p3, a } = await planPhases();
    a.fin = p2;
    m.reglerVue(plan, p3, p1, { mode: 'normal', fini: 'assombri' });
    expect(m.objetsVus(plan, p2).some((o) => o.id === a.id)).toBe(true); // 0.353.0 : début p1, fin p2 = en place en phase 2, même sans règle
    expect(m.objetsVus(plan, p3).find((o) => o.id === a.id).rendu.mode).toBe('assombri'); // fini en phase 3
    m.reglerVue(plan, p3, p1, { genresCaches: ['zone'] });
    expect(m.objetsVus(plan, p3).some((o) => o.id === a.id)).toBe(false);
    m.reglerVue(plan, p3, p1, { genresCaches: [], mode: 'couleur', fini: 'couleur', couleur: '#0000ff' });
    expect(m.couleurObjet(plan, m.objetsVus(plan, p3).find((o) => o.id === a.id))).toBe('#0000ff');
    m.reinitialiserVues(plan, p3);
    expect(plan.vues[p3]).toBeUndefined();
  });

  it('début → fin (0.353.0) : en place de la phase de début à la phase de fin, puis plus là', async () => {
    const { m, plan, p1, p2, p3, a, b } = await planPhases();
    m.ajouterPhase(plan, 'Phase 4');
    const p4 = plan.phases[3].id;
    a.fin = p3; // début 1, fin 3
    expect([p1, p2, p3, p4].map((p) => m.objetsVus(plan, p).some((o) => o.id === a.id))).toEqual([true, true, true, false]);
    expect(m.objetsVus(plan, p2).find((o) => o.id === a.id).rendu).toBeUndefined(); // en normal
    // même chose sur la page d'une phase de la feuille
    expect(objetsDeLaPage(plan, { phase: p3, phases: [p3] }).map((o) => o.id)).toContain(a.id);
    expect(objetsDeLaPage(plan, { phase: p4, phases: [p4] }).map((o) => o.id)).not.toContain(a.id);
    // une fin avant le début est ignorée
    b.fin = p1;
    expect(m.objetsVus(plan, p2).some((o) => o.id === b.id)).toBe(true);
    expect(m.objetsVus(plan, p3).some((o) => o.id === b.id)).toBe(false);
    // une case réglée à la main fait la loi : estompé
    m.reglerVue(plan, p2, p1, { mode: 'estompe', opacite: 0.4 });
    expect(m.objetsVus(plan, p2).find((o) => o.id === a.id).rendu.mode).toBe('estompe');
  });

  it('phases précédentes (0.353.0) : case cochée = phases d\'avant estompées ou en couleur, cases à la main gardées', async () => {
    const { m, plan, p1, p2, p3, a, b, c } = await planPhases();
    expect(m.objetsVus(plan, p3).map((o) => o.id)).toEqual([c.id]); // décoché : rien ne change
    plan.precedentes = { actif: true };
    let vus = m.objetsVus(plan, p3);
    expect(vus.map((o) => o.id)).toEqual([a.id, b.id, c.id]); // 1 et 2 estompées, 3 normale
    expect(vus[0].rendu).toEqual({ mode: 'estompe', opacite: 0.35, couleur: plan.phases[0].couleur });
    expect(vus[2].rendu).toBeUndefined();
    expect(m.objetsVus(plan, p1).map((o) => o.id)).toEqual([a.id]); // la phase 1 n'a rien avant, les suivantes restent cachées
    plan.precedentes = { actif: true, mode: 'couleur-estompe', opacite: 0.5, couleur: '#888888' };
    vus = m.objetsVus(plan, p3);
    expect(vus[0].rendu).toEqual({ mode: 'couleur', opacite: 0.5, couleur: '#888888', estompe: true });
    expect(m.couleurObjet(plan, vus[1])).toBe('#888888');
    plan.precedentes = { actif: true, mode: 'couleur', couleur: '#112233' };
    expect(m.objetsVus(plan, p3)[0].rendu.estompe).toBeUndefined();
    // une case réglée à la main (phase 2 cachée en phase 3) garde son réglage ; les autres suivent la case cochée
    m.reglerVue(plan, p3, p2, { mode: 'cache' });
    expect(m.objetsVus(plan, p3).map((o) => o.id)).toEqual([a.id, c.id]);
    plan.precedentes.actif = false; // décocher : la phase 1 redevient cachée (rien n'est resté « collé » dans la ligne)
    expect(m.objetsVus(plan, p3).map((o) => o.id)).toEqual([c.id]);
  });

  it('dates de phase dans le cartouche et page par phase selon la matrice', async () => {
    const { m, plan, p1, p2, a, b, c } = await planPhases();
    expect(m.datesDePhase({ debut: '2027-03-01', fin: '2027-04-30' })).toBe('01.03.2027 – 30.04.2027');
    m.reglerVue(plan, p2, p1, { mode: 'cache' });
    const ids = objetsDeLaPage(plan, { phase: p2, phases: [p2] }).map((o) => o.id);
    expect(ids).toEqual([b.id]); // par défaut seule la phase en cours (2) est montrée
    void a;
  });
});

describe('panneau de déviation (0.293.0)', () => {
  it('texte et sens modifiables ; la largeur suit le texte ; texte brut gardé dans le DXF', async () => {
    const { panneauDeviation } = await import('../src/topo/panneau-deviation.js');
    const court = panneauDeviation({ texte: 'Aigle', sens: 'droite' });
    const long = panneauDeviation({ texte: 'Saint-Maurice', sens: 'gauche' });
    expect(long.largeur).toBeGreaterThan(court.largeur);
    expect(court.primitives.some((p) => p.g === 't' && p.brut && p.t === 'Aigle')).toBe(true);
    expect(panneauDeviation({ texte: 'Aigle', sens: 'tout' }).largeur).not.toBe(court.largeur);
    const o = { type: 'symbole', cle: 'dyn:deviation', texte: 'Aigle', sens: 'droite', point: [0, 0], rotation: 0 };
    expect(resumeObjet(o)).toContain('Aigle');
    const bloc = blocDuPose(o, BIB, 0.6);
    expect(bloc.primitives.find((p) => p.g === 't').h).toBeLessThan(0.6); // pas remplacé par la taille des symboles
  });
});

describe('tourelles orientables (0.293.0)', () => {
  it('pelle 20 t et télescopique rotatif : la tourelle tourne, le châssis reste', async () => {
    const { symboleDeLObjetPose } = await import('../src/topo/grue-mobile.js');
    for (const nom of ['Pelle Chenille 20T', 'Manuscop (télescopique rotatif)']) {
      const s = BIB.find((x) => x.nom === nom);
      expect(s.pivote).toBeTruthy();
      const t = symboleDeLObjetPose(BIB, { cle: s.cle, tourelle: 90 });
      expect(t.primitives).toHaveLength(s.primitives.length);
      expect(t.primitives.slice(0, s.pivote.depuis)).toEqual(s.primitives.slice(0, s.pivote.depuis));
      expect(t.boite).not.toEqual(s.boite);
    }
  });
});

describe('abaque de grue (0.293.0)', () => {
  it('lit « portée : charge » et dessine un cercle par portée', async () => {
    const { lireAbaque, grueDeLObjet } = await import('../src/topo/grue-mobile.js');
    expect(lireAbaque('20:5.2, 25:3.8, 30:2.9')).toEqual([{ r: 20, t: 5.2 }, { r: 25, t: 3.8 }, { r: 30, t: 2.9 }]);
    expect(lireAbaque('12, 18')).toEqual([{ r: 12, t: null }, { r: 18, t: null }]);
    expect(lireAbaque('abc, 0, -5')).toEqual([]);
    const g = grueDeLObjet(BIB, { type: 'grue', modele: 'tour', fleche: 40, abaqueTexte: '15:6, 30:3' });
    const cercles = g.rayon.filter((p) => p.g === 'c').map((p) => p.r);
    expect(cercles).toEqual([40, 15, 30]);
    expect(g.rayon.some((p) => p.g === 't' && p.t === '15 m · 6 t')).toBe(true);
  });
});

describe('planning des phases, ortho et retours du 3e lot (0.294.1)', () => {
  it('Gantt : barres d\'après les dates, fin = début de la suivante, phases sans dates', async () => {
    const { ganttPhases } = await import('../src/topo/plan-chantier.js');
    expect(ganttPhases([{ id: 'a', nom: 'A', couleur: '#f00' }])).toBeNull();
    const g = ganttPhases([
      { id: 'a', nom: 'Terrassement', couleur: '#f00', debut: '2027-03-01', fin: '2027-03-31' },
      { id: 'b', nom: 'Gros œuvre', couleur: '#0f0', debut: '2027-04-01' },
      { id: 'c', nom: 'Sans', couleur: '#00f' },
    ]);
    expect(g.lignes).toHaveLength(2);
    expect(g.lignes[0].x0).toBe(0);
    expect(g.lignes[1].x0).toBeGreaterThan(g.lignes[0].x1 - 0.05);
    expect(g.lignes[1].x1).toBeCloseTo(1, 6);
    expect(g.sansDates).toEqual(['Sans']);
  });

  it('feuille : le planning a sa place à gauche du cartouche', () => {
    const m = miseEnPageFeuille('a3', 'paysage', 0);
    expect(m.planning.x).toBeGreaterThan(m.barre.x);
    expect(m.planning.x + m.planning.l).toBeLessThan(m.cartouche.x);
    expect(reglagesFeuille({ feuille: { planning: true } }).planning).toBe(true);
  });

  it('le texte et sa ligne de repère prennent la couleur choisie (DXF)', () => {
    const plan = nouveauPlanChantier('t', 'pic');
    ajouterObjet(plan, { type: 'texte', point: [0, 0], texte: 'Grue', couleur: '#ff0000' });
    expect(dxfPlanChantier(plan, BIB)).toContain('TEXTES');
  });
});

describe('retours du 23.11 (4e lot)', () => {
  it('angle coté entre les points 1, 2, 3 : le sommet est le point 2', async () => {
    const { geometrieCotation } = await import('../src/topo/plan-chantier.js');
    const g = geometrieCotation({ genre: 'angle', ordre: 'p1-s-p3', points: [[5, 0], [0, 0], [0, 5]] });
    expect(g.valeur).toBeCloseTo(90, 6);
    expect(g.sommet).toEqual([0, 0]);
    // sans l'ordre (anciennes cotations) : le sommet reste le 1er point
    expect(geometrieCotation({ genre: 'angle', points: [[0, 0], [5, 0], [0, 5]] }).sommet).toEqual([0, 0]);
  });

  it('texte sur plusieurs lignes : toucher et DXF ligne par ligne', async () => {
    const m = await import('../src/topo/plan-chantier.js');
    expect(m.lignesDuTexte('a\nb\r\nc')).toEqual(['a', 'b', 'c']);
    const plan = nouveauPlanChantier('t', 'pic');
    const t = ajouterObjet(plan, { type: 'texte', point: [0, 0], texte: 'Haut\nBas', taille: 1, styles: [{ g: true }, { s: true }] });
    expect(objetSousLePoint(plan.objets, [0, 1], 0.2)?.id).toBe(t.id); // 2 lignes : plus haut qu'une
    const dxf = dxfPlanChantier(plan, BIB);
    expect(dxf).toContain('Haut');
    expect(dxf).toContain('Bas');
    expect(resumeObjet(t)).toContain('Haut…');
  });
});

describe('calques d\'un plan affiché (0.296.0)', () => {
  it('masquer et colorer des calques sans toucher au plan du projet', async () => {
    const { plansAvecCalques } = await import('../src/plans-chantier/gestion-calques.js');
    const plan = { id: 'p1', nom: 'Plan', calques: [{ nom: 'MUR', couleur: '#111111', visible: true }, { nom: 'COTES', couleur: '#222222', visible: true }] };
    expect(plansAvecCalques([plan], {})[0]).toBe(plan);
    const fond = { calques: { p1: { 1: { visible: false }, 0: { couleur: '#ff0000' } } } };
    const [copie] = plansAvecCalques([plan], fond);
    expect(copie.calques[1].visible).toBe(false);
    expect(copie.calques[0].couleur).toBe('#ff0000');
    expect(plan.calques[1].visible).toBe(true); // le plan du projet n'a pas bougé
    expect(plansAvecCalques([plan], fond)[0]).toBe(copie); // même objet tant que les réglages sont les mêmes
  });
});

describe('plans par phase (0.296.1)', () => {
  it('la page d\'une phase utilise les plans de cette phase', async () => {
    const { preparerPage } = await import('../src/plans-chantier/feuille.js');
    const plan = nouveauPlanChantier('t', 'pic');
    const donnees = { plan, plans: [{ id: 'a' }, { id: 'b' }], plansPar: (ph) => (ph === 'p2' ? [{ id: 'b' }] : [{ id: 'a' }, { id: 'b' }]), bib: BIB, projet: {}, points: [], surfaces: [] };
    expect(preparerPage(donnees, { phase: 'p2', phases: ['p2'], titre: 'Phase 2' }, 3).plans.map((x) => x.id)).toEqual(['b']);
    expect(preparerPage(donnees, { titre: '', phases: [plan.phases[0].id] }, 3).plans).toHaveLength(2);
  });
});

describe('retours du 23.11 (5e lot)', () => {
  it('cotes des cercles de grue : 20m, 30m, 40m (pas 2m, 3m, 4m)', async () => {
    const { grueLibre } = await import('../src/topo/symboles.js');
    const g = grueLibre(BIB, 'tour', 50);
    const textes = g.rayon.filter((p) => p.g === 't').map((p) => p.t);
    expect(textes).toEqual(expect.arrayContaining(['20m', '25m', '30m', '35m', '40m', '45m', '50m']));
    expect(grueLibre(BIB, 'tour', 42.5).rayon.some((p) => p.t === '42.5m')).toBe(true);
  });
});

describe('retours du 23.11 (7e lot)', () => {
  it('parking : nombre de places et couleur', async () => {
    const { parkingDynamique } = await import('../src/topo/parking-dynamique.js');
    const un = parkingDynamique({ nombre: 1 });
    const quatre = parkingDynamique({ nombre: 4, couleur: '#dc2626' });
    expect(quatre.largeur).toBeCloseTo(un.largeur * 4, 1);
    expect(quatre.primitives.every((p) => p.k === '#dc2626' || !p.k || p.g === 'h')).toBe(true);
    expect(JSON.stringify(quatre.primitives)).toContain('#dc2626');
    expect(parkingDynamique({ nombre: 99 }).largeur).toBeCloseTo(un.largeur * 30, 1); // au plus 30 places
  });

  it('A2 proposé comme format de feuille', () => {
    expect(FORMATS_FEUILLE.map(([c]) => c)).toContain('a2');
    const m = miseEnPageFeuille('a2', 'paysage', 0);
    expect(m.page.largeur).toBe(594);
  });
});

describe('0.422.0 (n° 98) : nouveaux 2D tirés des modèles 3D, choisis le 03.12', () => {
  const nom = (n) => BIB.find((s) => s.nom === n);
  it('les blocs choisis ont le nouveau 2D, les autres gardent le leur', () => {
    for (const n of ['Pelle Chenille 20T', 'Camion Benne Vide', 'Base Vie Bureau', 'Benne de tri – bois', 'Silo à ciment']) expect(nom(n).plan2D).toBe('nouveau');
    for (const n of ['Dumper Vide', 'Voiture Grise', 'Camion toupie (goulotte dépliée)', 'Cône']) expect(nom(n).plan2D).toBeUndefined();
  });
  it('texte gardé sur les conteneurs et bennes de tri ; boîte = vraies dimensions du bloc', () => {
    expect(nom('Base Vie Bureau').primitives.some((p) => p.g === 't' && p.t === 'Bureau')).toBe(true);
    expect(nom('Base Vie Bureau').boite[0]).toBeCloseTo(-3.02, 2);
  });
  it('la tourelle des pelles reste à la fin et tourne autour du centre du modèle 3D', () => {
    const p = nom('Pelle Chenille 20T');
    expect(p.pivote.depuis).toBeGreaterThan(10);
    expect(p.pivote.depuis).toBeLessThan(p.primitives.length);
    expect(p.pivote.centre[1]).toBeCloseTo(1.96, 2);
  });
  it('jaunes des engins = ceux que le fichier entreprise sait changer', () => {
    expect(nom('Pelle Chenille 20T').primitives.some((p) => p.k === '#f5c518')).toBe(true);
    expect(nom('Benne à déchets').primitives.some((p) => p.k === '#f2a20c')).toBe(true);
  });
});
