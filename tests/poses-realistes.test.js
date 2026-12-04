// Poses des modèles réalistes (demande du 04.12) : benne levée, bras de pelle déplié, tourelle tournée comme sur le plan.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { MODELES_REALISTES } from '../src/vue3d/realiste/index.js';
import { POSES_PLANCHES } from '../src/vue3d/realiste/poses-planches.js';

const modele = (cle) => MODELES_REALISTES.find((m) => m.cle === cle);
const boite = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
const BENNES = ['base:Camion Benne Vide', 'base:Camion Benne Plein', 'base:Dumper Vide', 'base:Dumper plein', 'base:Dumper Chenille', 'base:Tracteur + benne', 'base:Fourgon benne'];
const TOURELLES = ['base:Pelle Chenille 20T', 'base:Pelle Pneu', 'base:Pelle Chenille 5t', 'base:Manuscop (télescopique rotatif)', 'grue:mobile', 'dyn:pompe'];

describe('poses des modèles réalistes', () => {
  for (const cle of BENNES) it(`${cle} : benne levée = la benne monte, toujours posé au sol`, () => {
    const a = boite(modele(cle).creer({})), b = boite(modele(cle).creer({ benneLevee: true }));
    // la benne (pièce « benne » ou « caisse ») monte ; le dumper a un arceau plus haut que sa benne levée, d'où la mesure sur la pièce
    const piece = (o) => { let p = null; o.traverse((x) => { if (!p && (x.userData.piece === 'caisse' || x.userData.piece === 'benne')) p = x; }); return boite(p); };
    expect(piece(modele(cle).creer({ benneLevee: true })).max.y).toBeGreaterThan(piece(modele(cle).creer({})).max.y + 0.4);
    expect(b.min.y).toBeGreaterThan(-0.05); expect(a.min.y).toBeGreaterThan(-0.05);
  });
  for (const cle of ['base:Pelle Chenille 20T', 'base:Pelle Pneu', 'base:Pelle Chenille 5t']) it(`${cle} : bras déplié = plus haut et aussi loin`, () => {
    const a = boite(modele(cle).creer({})), b = boite(modele(cle).creer({ brasDeplie: true }));
    expect(b.max.y).toBeGreaterThan(a.max.y + 0.5);
    expect(b.min.y).toBeGreaterThan(-0.05);
  });
  for (const cle of TOURELLES) it(`${cle} : la tourelle tourne (90° change l'encombrement), 0° ne change rien`, () => {
    const a = boite(modele(cle).creer({})), z = boite(modele(cle).creer({ tourelle: 0 })), b = boite(modele(cle).creer({ tourelle: 90 }));
    expect(z.max.x).toBeCloseTo(a.max.x, 6); expect(z.max.z).toBeCloseTo(a.max.z, 6);
    const ta = a.getSize(new THREE.Vector3()), tb = b.getSize(new THREE.Vector3());
    expect(Math.abs(ta.x - tb.x) + Math.abs(ta.z - tb.z)).toBeGreaterThan(0.5);
  });
  it('tourelle : sens du plan (angle positif = sens inverse des aiguilles vu de dessus)', () => {
    // pelle 20 t : le godet est vers +z (le bas du bloc, −y du plan) ; à +90° il part vers +x du plan (l'est)
    const b = boite(modele('base:Pelle Chenille 20T').creer({ tourelle: 90 }));
    expect(b.max.x).toBeGreaterThan(4);
  });
  it('chaque pose des planches se fabrique et reste posée au sol', () => {
    for (const p of POSES_PLANCHES) {
      const b = boite(p.creer());
      expect(b.min.y, p.cle).toBeGreaterThan(-0.05); expect(b.max.y, p.cle).toBeGreaterThan(1);
    }
  });
});
