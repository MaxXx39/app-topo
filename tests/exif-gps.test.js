import { describe, it, expect } from 'vitest';
import { gpsDeLaPhoto } from '../src/import/exif-gps.js';

/** Petit JPEG factice avec un bloc EXIF (petit-boutiste) : IFD0 → GPS (N 46° 30' 36", E 6° 37' 48"). */
function jpegAvecGps({ nord = 'N', est = 'E' } = {}) {
  const tiff = new Uint8Array(200);
  const v = new DataView(tiff.buffer);
  tiff.set([0x49, 0x49, 0x2a, 0x00]);
  v.setUint32(4, 8, true);
  // IFD0 : 1 entrée (pointeur GPS → 26).
  v.setUint16(8, 1, true);
  v.setUint16(10, 0x8825, true); v.setUint16(12, 4, true); v.setUint32(14, 1, true); v.setUint32(18, 26, true);
  // IFD GPS en 26 : 4 entrées.
  v.setUint16(26, 4, true);
  const entree = (i, balise, type, nombre, valeur) => {
    const e = 28 + i * 12;
    v.setUint16(e, balise, true); v.setUint16(e + 2, type, true); v.setUint32(e + 4, nombre, true);
    if (type === 2) tiff[e + 8] = valeur.charCodeAt(0); else v.setUint32(e + 8, valeur, true);
  };
  entree(0, 1, 2, 2, nord);
  entree(1, 2, 5, 3, 100);
  entree(2, 3, 2, 2, est);
  entree(3, 4, 5, 3, 124);
  const fractions = (p, valeurs) => valeurs.forEach(([h, b], k) => { v.setUint32(p + k * 8, h, true); v.setUint32(p + k * 8 + 4, b, true); });
  fractions(100, [[46, 1], [30, 1], [36, 1]]);
  fractions(124, [[6, 1], [378, 10], [0, 1]]);
  const debut = [0xff, 0xd8, 0xff, 0xe1, 0, 0, 0x45, 0x78, 0x69, 0x66, 0, 0];
  const tout = new Uint8Array(debut.length + tiff.length);
  tout.set(debut); tout.set(tiff, debut.length);
  return tout;
}

describe('position GPS d\'une photo (0.416.0, demande n° 78)', () => {
  it('lit latitude et longitude en degrés décimaux', () => {
    const r = gpsDeLaPhoto(jpegAvecGps());
    expect(r.latitude).toBeCloseTo(46.51, 6);
    expect(r.longitude).toBeCloseTo(6.63, 6);
  });
  it('sud et ouest négatifs', () => {
    const r = gpsDeLaPhoto(jpegAvecGps({ nord: 'S', est: 'W' }));
    expect(r.latitude).toBeLessThan(0);
    expect(r.longitude).toBeLessThan(0);
  });
  it('null sans EXIF', () => {
    expect(gpsDeLaPhoto(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]))).toBeNull();
  });
});
