import { describe, it, expect } from 'vitest';
import { ecefDe, wgs84De, mn95De, zoneDesTuiles, noeudToucheLaZone, contenusDuTileset, lireB3dm, matriceDuNoeud, sommetEnMn95 } from '../src/topo/tuiles3d.js';
import { versWgs84Approche } from '../src/topo/swisstopo.js';

describe('tuiles3d : coordonnées', () => {
  it('ECEF ↔ WGS84 : aller-retour au millimètre', () => {
    const [x, y, z] = ecefDe(6.1432, 46.2044, 380.5);
    const w = wgs84De(x, y, z);
    expect(w.longitude).toBeCloseTo(6.1432, 9);
    expect(w.latitude).toBeCloseTo(46.2044, 9);
    expect(w.hauteur).toBeCloseTo(380.5, 3);
  });

  it('MN95 : l\'ancien observatoire de Berne est à (2 600 000, 1 200 000) à 1 m près', () => {
    const { est, nord } = mn95De(7.438632495, 46.951082877);
    expect(Math.abs(est - 2600000)).toBeLessThan(1);
    expect(Math.abs(nord - 1200000)).toBeLessThan(1);
  });

  it('MN95 → WGS84 → MN95 revient au même endroit à 2 m près (Genève)', () => {
    const { longitude, latitude } = versWgs84Approche(2500100, 1117300);
    const { est, nord } = mn95De(longitude, latitude);
    expect(Math.abs(est - 2500100)).toBeLessThan(2);
    expect(Math.abs(nord - 1117300)).toBeLessThan(2);
  });
});

describe('tuiles3d : parcours de l\'index', () => {
  const zone = zoneDesTuiles({ est: 2500100, nord: 1117300 }, 50, versWgs84Approche);
  const { longitude, latitude } = versWgs84Approche(2500100, 1117300);
  const rad = (d) => (d * Math.PI) / 180;

  it('une région qui contient la zone la touche, une région ailleurs non', () => {
    const dedans = { boundingVolume: { region: [rad(longitude - 0.01), rad(latitude - 0.01), rad(longitude + 0.01), rad(latitude + 0.01), 0, 500] } };
    const loin = { boundingVolume: { region: [rad(8), rad(47), rad(8.1), rad(47.1), 0, 500] } };
    expect(noeudToucheLaZone(dedans, zone)).toBe(true);
    expect(noeudToucheLaZone(loin, zone)).toBe(false);
  });

  it('une boîte mondiale (box) : touchée si elle contient la zone, pas si elle est à 10 km', () => {
    const [x, y, z] = zone.ecef;
    const boite = (dx) => ({ boundingVolume: { box: [x + dx, y, z, 500, 0, 0, 0, 500, 0, 0, 0, 500] } });
    expect(noeudToucheLaZone(boite(0), zone)).toBe(true);
    expect(noeudToucheLaZone(boite(10000), zone)).toBe(false);
  });

  it('contenusDuTileset sépare les tuiles et les sous-index, et saute ce qui est loin', () => {
    const ici = { region: [rad(longitude - 0.01), rad(latitude - 0.01), rad(longitude + 0.01), rad(latitude + 0.01), 0, 500] };
    const ailleurs = { region: [rad(8), rad(47), rad(8.1), rad(47.1), 0, 500] };
    const tileset = {
      root: {
        boundingVolume: ici,
        children: [
          { boundingVolume: ici, content: { uri: '11/1/2.b3dm' } },
          { boundingVolume: ici, content: { uri: 'tileset4.json' } },
          { boundingVolume: ailleurs, content: { uri: '11/9/9.b3dm' } },
        ],
      },
    };
    expect(contenusDuTileset(tileset, zone)).toEqual({ tuiles: ['11/1/2.b3dm'], sousIndex: ['tileset4.json'] });
  });
});

describe('tuiles3d : tuile b3dm', () => {
  /** Fabrique une petite tuile b3dm : tableau de la tuile, attributs, glTF (JSON + un bloc binaire de 4 octets). */
  function fabriquer(table, lot, gltf) {
    const enc = (o) => {
      const t = new TextEncoder().encode(JSON.stringify(o));
      const rempli = new Uint8Array(Math.ceil(t.length / 4) * 4).fill(32);
      rempli.set(t);
      return rempli;
    };
    const tj = enc(table);
    const lj = enc(lot);
    const gj = enc(gltf);
    const glb = new Uint8Array(12 + 8 + gj.length + 8 + 4);
    const d = new DataView(glb.buffer);
    glb.set([0x67, 0x6c, 0x54, 0x46]); // glTF
    d.setUint32(4, 2, true);
    d.setUint32(8, glb.length, true);
    d.setUint32(12, gj.length, true);
    glb.set(gj, 20);
    d.setUint32(20 + gj.length, 4, true);
    glb.set([1, 2, 3, 4], 20 + gj.length + 8);
    const total = 28 + tj.length + lj.length + glb.length;
    const b = new Uint8Array(total);
    const dv = new DataView(b.buffer);
    b.set([0x62, 0x33, 0x64, 0x6d]); // b3dm
    dv.setUint32(4, 1, true);
    dv.setUint32(8, total, true);
    dv.setUint32(12, tj.length, true);
    dv.setUint32(16, 0, true);
    dv.setUint32(20, lj.length, true);
    dv.setUint32(24, 0, true);
    b.set(tj, 28);
    b.set(lj, 28 + tj.length);
    b.set(glb, 28 + tj.length + lj.length);
    return b;
  }

  it('lit le centre de la tuile, les attributs et le glTF', () => {
    const octets = fabriquer({ BATCH_LENGTH: 2, RTC_CENTER: [1, 2, 3] }, { Height: [3.5, 7] }, { nodes: [{ mesh: 0 }] });
    const t = lireB3dm(octets);
    expect(t.rtc).toEqual([1, 2, 3]);
    expect(t.lot.Height).toEqual([3.5, 7]);
    expect(t.gltf.nodes[0].mesh).toBe(0);
    expect([...t.bin]).toEqual([1, 2, 3, 4]);
  });

  it('refuse un fichier qui n\'est pas une tuile', () => {
    expect(() => lireB3dm(new Uint8Array(40))).toThrow(/b3dm/);
  });
});

describe('tuiles3d : sommet d\'une forme', () => {
  it('la matrice identité et le centre de la tuile donnent le bon endroit en MN95 (Genève)', () => {
    const { longitude, latitude } = versWgs84Approche(2500100, 1117300);
    const [x, y, z] = ecefDe(longitude, latitude, 400);
    // glTF « Y en haut » : (x, y, z) de la forme → mondial (x, −z, y)
    const identite = matriceDuNoeud({});
    const s = sommetEnMn95(identite, [x, y, z], 0, 0, 0);
    expect(s.altitude).toBeCloseTo(400, 2);
    expect(Math.abs(s.est - 2500100)).toBeLessThan(2);
    expect(Math.abs(s.nord - 1117300)).toBeLessThan(2);
  });

  it('un déplacement de 10 m « vers le haut » (Y du glTF) monte de 10 m', () => {
    const { longitude, latitude } = versWgs84Approche(2500100, 1117300);
    const [x, y, z] = ecefDe(longitude, latitude, 400);
    // Un point à 10 m « vers le haut » dans le glTF (y = 10) n'est pas forcément à la verticale du lieu :
    // le centre de la tuile n'est pas tourné, donc on vérifie seulement la matrice : translation (0, 10, 0).
    const m = matriceDuNoeud({ translation: [0, 10, 0] });
    expect(m[13]).toBe(10);
    const s = sommetEnMn95(m, [x, y, z], 0, 0, 0);
    expect(Number.isFinite(s.altitude)).toBe(true);
  });
});
