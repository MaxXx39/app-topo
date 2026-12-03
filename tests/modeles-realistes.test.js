// Modèles 3D « réalistes » des blocs de Plans de chantier : chaque modèle se fabrique sans écran, repose sur le sol, tient
// dans l'emprise du bloc 2D de la bibliothèque (à peu près) et donne un dessin 2D (traits) non vide.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { MODELES_REALISTES, modeleRealiste } from '../src/vue3d/realiste/index.js';
import { primitivesDuModele, boitePrimitives } from '../src/vue3d/realiste/plan-2d.js';
import { entreesBibliotheque } from '../src/plans-chantier/bibliotheque.js';
import base from '../src/plans-chantier/symboles-base.json';

const entrees = entreesBibliotheque(base.symboles);

function triangles(objet) {
  let t = 0;
  objet.traverse((o) => { if (o.isMesh) t += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); });
  return t;
}

describe('modèles 3D réalistes des blocs', () => {
  it('chaque modèle a une clé de la bibliothèque, une seule fois, et dit quelle machine il copie', () => {
    const cles = MODELES_REALISTES.map((m) => m.cle);
    expect(new Set(cles).size).toBe(cles.length);
    for (const m of MODELES_REALISTES) {
      expect(entrees.some((e) => e.cle === m.cle), m.cle).toBe(true);
      expect(typeof m.machine, m.cle).toBe('string');
      expect(m.machine.length, m.cle).toBeGreaterThan(8);
      expect(modeleRealiste(m.cle)).toBe(m);
    }
    expect(modeleRealiste('base:inconnu')).toBeNull();
  });

  for (const m of MODELES_REALISTES) {
    it(`${m.cle} : posé au sol, dans l'emprise du bloc, dessin 2D non vide`, () => {
      const entree = entrees.find((e) => e.cle === m.cle);
      const objet = m.creer({ pose: entree.pose });
      objet.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(objet);
      expect(b.min.y, 'bas du modèle').toBeGreaterThan(-0.03);
      expect(b.min.y, 'bas du modèle').toBeLessThan(0.06);
      expect(triangles(objet)).toBeLessThan(300000);
      const vue = m.vue2D ?? 'dessus';
      const prims = primitivesDuModele(objet, { vue });
      expect(prims.length).toBeGreaterThan(3);
      // emprise du nouveau dessin comparée à celle du bloc : même centre et même taille, à 15 % (ou 40 cm) près
      const bA = boitePrimitives(entree.symbole.primitives), bN = boitePrimitives(prims);
      const tol = (i) => Math.max(0.4, 0.15 * (bA[i + 2] - bA[i]));
      for (const i of m.emprise === false ? [] : [0, 1]) {
        expect(Math.abs((bN[i + 2] - bN[i]) - (bA[i + 2] - bA[i])), `taille ${i ? 'y' : 'x'}`).toBeLessThan(2 * tol(i));
        if (vue === 'dessus') expect(Math.abs((bN[i] + bN[i + 2]) / 2 - (bA[i] + bA[i + 2]) / 2), `centre ${i ? 'y' : 'x'}`).toBeLessThan(tol(i)); // vu de face : le pied est en bas, pas au centre
      }
    });
  }
});
