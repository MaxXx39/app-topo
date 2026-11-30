import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import draco3d from 'draco3d';
import { formesDeLaTuile, telechargerBatiments, INDEX_BATIMENTS } from '../src/import/batiments.js';
import { lireB3dm, mn95De } from '../src/topo/tuiles3d.js';
import { batimentsDesFormes, aireAnneau } from '../src/topo/batiments.js';

// Vraie tuile de swisstopo (swissBUILDINGS3D 3.0, 2 bâtiments à Sion, 5 Ko) : sert de référence.
const octets = new Uint8Array(fs.readFileSync(new URL('./donnees/tuile-batiments-sion.b3dm', import.meta.url)));

describe('import des bâtiments : vraie tuile swisstopo', () => {
  it('la forme 3D se décompresse et chaque bâtiment est près de sa position annoncée', async () => {
    const decodeur = await draco3d.createDecoderModule({});
    const { formes, ignorees } = formesDeLaTuile(octets, decodeur);
    expect(ignorees).toBe(0);
    expect(formes).toHaveLength(2);
    const attributs = lireB3dm(octets).lot;
    formes.forEach((f, i) => {
      // Position annoncée par swisstopo (latitude, longitude) : à moins de 30 m du bâtiment lu
      const annonce = mn95De(attributs.Longitude[i], attributs.Latitude[i]);
      const e = f.sommets.filter((_, k) => k % 3 === 0);
      const n = f.sommets.filter((_, k) => k % 3 === 1);
      const milieu = { est: (Math.min(...e) + Math.max(...e)) / 2, nord: (Math.min(...n) + Math.max(...n)) / 2 };
      expect(Math.hypot(milieu.est - annonce.est, milieu.nord - annonce.nord)).toBeLessThan(30);
    });
  });

  it('on en tire des bâtiments avec une emprise et une hauteur', async () => {
    const decodeur = await draco3d.createDecoderModule({});
    const { formes } = formesDeLaTuile(octets, decodeur);
    const { batiments } = batimentsDesFormes(formes);
    expect(batiments.length).toBeGreaterThan(0);
    for (const b of batiments) {
      expect(aireAnneau(b.anneau)).toBeGreaterThan(1);
      expect(b.hauteur).toBeGreaterThan(0);
      expect(b.hauteur).toBeLessThan(100);
    }
  });
});

describe('import des bâtiments : réseau simulé', () => {
  const dec = async () => draco3d.createDecoderModule({});

  it('parcourt l\'index, télécharge la tuile voisine et rend les formes', async () => {
    const appels = [];
    const rad = (d) => (d * Math.PI) / 180;
    const tuile = new Uint8Array(octets);
    const index = {
      root: { boundingVolume: { region: [rad(5), rad(45), rad(8), rad(47), 0, 5000] }, children: [{ boundingVolume: { region: [rad(5), rad(45), rad(8), rad(47), 0, 5000] }, content: { uri: '11/533/530.b3dm' } }] },
    };
    const chercher = async (adresse) => {
      appels.push(adresse);
      if (adresse === INDEX_BATIMENTS) return { ok: true, json: async () => index };
      return { ok: true, arrayBuffer: async () => tuile.buffer.slice(tuile.byteOffset, tuile.byteOffset + tuile.byteLength) };
    };
    // Centre : Genève (dans la région 5–8° E, 45–47° N)
    const progres = [];
    const r = await telechargerBatiments({ est: 2500100, nord: 1117300 }, 50, (t) => progres.push(t), chercher, await dec());
    expect(r.tuiles).toBe(1);
    expect(r.formes).toHaveLength(2);
    expect(appels[1]).toBe('https://3d.geo.admin.ch/ch.swisstopo.swissbuildings3d.3d/v1/11/533/530.b3dm');
    expect(progres.some((t) => /tuile 1 \/ 1/.test(t))).toBe(true);
  });

  it('dit clairement quand swisstopo ne répond pas ou n\'a rien', async () => {
    await expect(telechargerBatiments({ est: 2500100, nord: 1117300 }, 50, () => {}, async () => { throw new Error('x'); }, await dec())).rejects.toThrow(/injoignable/);
    await expect(telechargerBatiments({ est: 2500100, nord: 1117300 }, 50, () => {}, async () => ({ ok: false, status: 503 }), await dec())).rejects.toThrow(/erreur 503/);
    const vide = async () => ({ ok: true, json: async () => ({ root: { boundingVolume: { region: [0, 0, 0.1, 0.1, 0, 1] }, children: [] } }) });
    await expect(telechargerBatiments({ est: 2500100, nord: 1117300 }, 50, () => {}, vide, await dec())).rejects.toThrow(/pas de bâtiments/);
  });
});
