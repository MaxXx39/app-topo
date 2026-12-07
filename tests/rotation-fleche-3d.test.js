// 0.443.0 (demande n° 121) : en 3D, « Rotation flèche » d'une grue à tour ou automontante ne tourne que le haut (flèche,
// contre-flèche), plus toute la grue : le pied / le châssis reste dans le sens du plan.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';

const boite = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };

describe('Rotation de la flèche en 3D (n° 121)', async () => {
  let modele3DBloc = null, automontante = null, grueTour = null;
  try {
    await import('../src/vue3d/modeles/familles.js');
    ({ modele3DBloc } = await import('../src/vue3d/modeles/blocs.js'));
    automontante = (await import('../src/vue3d/realiste/modeles/grue-automontante.js')).default;
    grueTour = (await import('../src/vue3d/realiste/modeles/grue-tour.js')).default;
  } catch {
    modele3DBloc = null; // three ou le dessin demandent un navigateur : vérifié par l'essai d'écran
  }
  it.skipIf(!modele3DBloc)('modèle simple : flèche vers +x, puis vers −z (nord) avec 90°', () => {
    const sans = boite(modele3DBloc({ cle: 'grue:tour', categorie: 'Grues', symbole: null, pose: { fleche: 40 } }).objet);
    const avec = boite(modele3DBloc({ cle: 'grue:tour', categorie: 'Grues', symbole: null, pose: { fleche: 40, rotationFleche: 90 } }).objet);
    expect(sans.max.x).toBeGreaterThan(39);
    expect(avec.max.x).toBeLessThan(20); // la flèche n'est plus vers l'est
    expect(avec.min.z).toBeLessThan(-39); // elle est vers le nord (−z)
  });
  it.skipIf(!automontante)('modèles réalistes : la flèche tourne, le châssis non', () => {
    for (const m of [automontante, grueTour]) {
      const g = m.creer({ pose: { fleche: 35, rotationFleche: 90 } });
      const b = boite(g);
      expect(b.min.z).toBeLessThan(-30);
      expect(b.max.x).toBeLessThan(20);
      const chassis = [];
      g.traverse((x) => { if (x.userData.piece === 'chassis') chassis.push(x); });
      for (const c of chassis) expect(Math.abs(c.getWorldQuaternion(new THREE.Quaternion()).y)).toBeLessThan(1e-9);
    }
  });
});
