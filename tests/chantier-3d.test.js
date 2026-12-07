import { describe, it, expect } from 'vitest';
import { elementsChantier, groupeDeCategorie, cleGrue3d } from '../src/vue3d/chantier-3d.js';
import base from '../src/plans-chantier/symboles-base.json';

const bib = base.symboles;
const pc = { id: 'pc1', nom: 'Chantier', couleurs: 'objets', phases: [{ id: 'ph1' }], objets: [] };

describe('Plans de chantier dans la 3D (0.383.0)', () => {
  it('range les blocs par groupe et les pose sur le sol', () => {
    const objets = [
      { id: 'a', type: 'symbole', cle: 'base:Pelle Chenille 20T', point: [2500000, 1120000], rotation: 30 },
      { id: 'b', type: 'symbole', cle: 'base:Camion Benne Plein', point: [2500010, 1120000] },
      { id: 'c', type: 'grue', modele: 'tour', fleche: 40, point: [2500020, 1120005], rotation: 10, rotationFleche: 20 },
      { id: 'd', type: 'ligne', style: 'heras', points: [[2500000, 1119990], [2500030, 1119990], [2500030, 1119990]] },
      { id: 'e', type: 'zone', categorie: 'travail', points: [[2500000, 1120020], [2500010, 1120020], [2500010, 1120030]] },
      { id: 'f', type: 'zone', categorie: 'travail', tasH: 3, points: [[2500040, 1120020], [2500050, 1120020], [2500050, 1120030]] },
      { id: 'g', type: 'texte', point: [2500000, 1120000], texte: 'rien en 3D' },
    ];
    const sol = (est) => 400 + (est - 2500000) / 100;
    const el = elementsChantier([{ id: 'pc1', pc, objets }], bib, sol, 0);
    const groupe = (g) => el.find((e) => e.groupe === g);
    expect(el.every((e) => e.sorte === 'chantier')).toBe(true);
    expect(groupe('engins').poses).toHaveLength(2);
    expect(groupe('engins').poses[0]).toMatchObject({ genre: 'bloc', est: 2500000, nord: 1120000, altitude: 400, rotation: 30 });
    expect(groupe('engins').poses[1].altitude).toBeCloseTo(400.1, 6);
    const grue = groupe('grues').poses[0];
    expect(grue).toMatchObject({ genre: 'grue', cle: 'grue:tour', rotation: 10, pose: { rotationFleche: 20 } }); // 0.443.0 (n° 121) : la flèche tourne seule, le pied garde la rotation du plan
    expect(grue.pose.fleche).toBeGreaterThan(0);
    // segment de longueur nulle retiré
    expect(groupe('lignes').poses[0].segments).toHaveLength(1);
    const zones = groupe('zones').poses;
    expect(zones.map((z) => z.genre).sort()).toEqual(['tas', 'zone']);
    // tas : points ramenés autour de son centre
    const tas = zones.find((z) => z.genre === 'tas');
    expect(Math.abs(tas.objet.points[0][0])).toBeLessThan(20);
  });

  it('altitude par défaut sans surface de référence, et rien sans objet', () => {
    const el = elementsChantier([{ id: 'pc1', pc, objets: [{ type: 'symbole', cle: 'base:Chargeuse', point: [1, 2] }] }], bib, () => null, 372.5);
    expect(el[0].poses[0].altitude).toBe(372.5);
    expect(elementsChantier([{ id: 'pc1', pc, objets: [] }], bib, () => null, 0)).toEqual([]);
  });

  it('zone Bâtiment avec Z bas et Z haut = volume', () => {
    const el = elementsChantier([{ id: 'pc1', pc, objets: [{ type: 'zone', categorie: 'batiment', zBas: 400, zHaut: 412, points: [[0, 0], [10, 0], [10, 10]] }] }], bib, () => 399, 0);
    expect(el[0].poses[0]).toMatchObject({ genre: 'zone', zBas: 400, zHaut: 412 });
  });

  it('groupes et clés de grue', () => {
    expect(groupeDeCategorie('Véhicules')).toBe('engins');
    expect(groupeDeCategorie('Signalisation')).toBe('securite');
    expect(groupeDeCategorie('Stockage')).toBe('installations');
    expect(cleGrue3d({ modele: 'fiche', modeleGrue: 'liebherr-81k1' })).toBe('grue:fiche:liebherr-81k1');
    expect(cleGrue3d({ modele: 'mobile' })).toBe('grue:mobile');
  });
});

describe('zone posée sur sa surface (0.421.0, n° 83)', () => {
  const zone = { id: 'z', type: 'zone', categorie: 'autre', points: [[0, 0], [20, 0], [20, 20], [0, 20]] };
  const chantier = [{ pc: { id: 'pc', nom: 'Plan' }, objets: [zone] }];
  it('Swisstopo par défaut : la nappe suit la surface, même au milieu de la zone', () => {
    const bosse = (e, n) => 500 + (Math.abs(e - 10) < 3 && Math.abs(n - 10) < 3 ? 4 : 0);
    const solDeZone = (id) => (id === null ? bosse : null);
    const [zones] = elementsChantier(chantier, [], () => 400, 0, solDeZone).filter((e) => e.groupe === 'zones');
    const nappe = zones.poses[0].nappe;
    expect(nappe.length).toBeGreaterThan(10);
    expect(Math.max(...nappe.flat().map((p) => p.altitude))).toBe(504);
    expect(zones.poses[0].points.every((p) => p.altitude === 500)).toBe(true);
  });
  it('surface choisie dans l\'onglet 3D', () => {
    const choisie = [{ ...chantier[0], objets: [{ ...zone, surface3d: 'S2' }] }];
    const solDeZone = (id) => (id === 'S2' ? () => 420 : () => 500);
    const [zones] = elementsChantier(choisie, [], () => 400, 0, solDeZone).filter((e) => e.groupe === 'zones');
    expect(zones.poses[0].nappe.flat().every((p) => p.altitude === 420)).toBe(true);
  });
  it('sans surface : la règle d\'avant (sol de référence)', () => {
    const [zones] = elementsChantier(chantier, [], () => 400, 0, () => null).filter((e) => e.groupe === 'zones');
    expect(zones.poses[0].nappe.flat().every((p) => p.altitude === 400)).toBe(true);
  });
});
