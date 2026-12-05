// 0.429.0 (demande n° 99) : Mesure rapide : côtés en arc de cercle (point de passage sur le point de départ du côté).
// Cas à la main : carré de 2 m (0,0) (2,0) (2,2) (0,2), le côté du haut est un demi-cercle qui passe par (1,3) :
// surface = 4 + π/2 = 5.5708 m², périmètre = 6 + π = 9.1416 m, angles en C et D = 180° (la tangente continue le côté).
import { describe, it, expect } from 'vitest';
import { mesureRapide, arcParTroisPoints, longueurCote2d, pointsDuCote, surface2d, figureDecoupee } from '../src/topo/mesure-rapide.js';

const p = (est, nord, altitude = null, arc = null) => ({ est, nord, altitude, ...(arc ? { arc } : {}) });
const carreArc = (arc) => [p(0, 0), p(2, 0), p(2, 2, null, arc), p(0, 2)];

describe('arcs de la Mesure rapide', () => {
  it('cercle par 3 points ; alignés : null', () => {
    const c = arcParTroisPoints({ est: 2, nord: 2 }, { est: 1, nord: 3 }, { est: 0, nord: 2 });
    expect(c.centre.est).toBeCloseTo(1, 9);
    expect(c.centre.nord).toBeCloseTo(2, 9);
    expect(c.rayon).toBeCloseTo(1, 9);
    expect(c.balayage).toBeCloseTo(Math.PI, 9);
    expect(arcParTroisPoints({ est: 0, nord: 0 }, { est: 1, nord: 0 }, { est: 2, nord: 0 })).toBeNull();
  });
  it('demi-cercle vers l\'extérieur : longueur, périmètre, surface, angles', () => {
    const m = mesureRapide(carreArc({ est: 1, nord: 3 }));
    expect(m.cotes[2].longueur2d).toBeCloseTo(Math.PI, 9);
    expect(m.cotes[2].arc).toBe(true);
    expect(m.ferme.perimetre2d).toBeCloseTo(6 + Math.PI, 9);
    expect(m.ferme.surface2d).toBeCloseTo(4 + Math.PI / 2, 9);
    expect(m.angles[2]).toBeCloseTo(180, 6);
    expect(m.angles[3]).toBeCloseTo(180, 6);
    expect(m.angles[0]).toBeCloseTo(90, 9);
  });
  it('arc vers l\'intérieur : la surface diminue du segment ; même résultat dans l\'autre sens', () => {
    // Cercle par (2,2), (1,1.5), (0,2) : rayon 1.25, centre (1, 2.75) ; segment = r²/2 (θ − sin θ).
    const r = 1.25, theta = 2 * Math.asin(1 / r);
    const segment = (r * r / 2) * (theta - Math.sin(theta));
    expect(surface2d(carreArc({ est: 1, nord: 1.5 }))).toBeCloseTo(4 - segment, 9);
    const inverse = [p(0, 2, null, { est: 1, nord: 1.5 }), p(2, 2), p(2, 0), p(0, 0)];
    expect(surface2d(inverse)).toBeCloseTo(4 - segment, 9);
  });
  it('3D : altitude régulière le long de l\'arc ; pente = Δh ÷ arc', () => {
    const pts = [p(0, 0, 400), p(2, 0, 400), p(2, 2, 401, { est: 1, nord: 3 }), p(0, 2, 401 + Math.PI / 10)];
    const m = mesureRapide(pts);
    expect(m.cotes[2].pente).toBeCloseTo(10, 6);
    expect(m.cotes[2].longueur3d).toBeCloseTo(Math.hypot(Math.PI, Math.PI / 10), 9);
    expect(pointsDuCote(pts[2], pts[3], 4)).toHaveLength(3);
    expect(pointsDuCote(pts[2], pts[3], 4)[1].altitude).toBeCloseTo(401 + Math.PI / 20, 9);
    expect(m.ferme.surface3d).toBeGreaterThan(m.ferme.surface2d);
  });
  it('ligne ouverte : l\'arc du côté de fermeture ne compte pas ; côté droit inchangé', () => {
    const pts = [p(0, 0), p(2, 0), p(2, 2, null, { est: 1, nord: 3 }), p(0, 2, null, { est: -1, nord: 1 })];
    const m = mesureRapide(pts, { fermee: false });
    expect(m.cotes).toHaveLength(3);
    expect(m.longueur2d).toBeCloseTo(4 + Math.PI, 9);
    expect(longueurCote2d(p(0, 0), p(3, 4))).toBe(5);
    expect(figureDecoupee(pts, false).length).toBe(4 + 31);
  });
});
