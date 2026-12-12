// 0.543.0 (n° 202) : réseaux levés montrés tels quels dans Réseaux, la Coupe et la 3D.
import { describe, it, expect } from 'vitest';
import { reseauxDuLeve, estReseauLeve, DIAMETRE_INCONNU } from '../src/topo/reseaux-leves.js';

const E = 2500000, N = 1117000;
const chambre = (nom, est, tampon, profondeur) => ({ nom, est, nord: N, altitude: tampon, chantier: { libelle: 'CH', nature: 'EU', forme: 'ronde', mode: 'tampon', profondeur, altitudeLevee: tampon, radier: tampon - profondeur, tampon } });
const raccord = (ouvrage, sens, numero, est, fe, plus = {}) => ({ nom: `${ouvrage}-${sens === 'sortie' ? 'S' : 'E'}${numero}`, est, nord: N, altitude: fe, chantier: { libelle: 'CH', nature: 'EU', raccord: { ouvrage, sens, numero }, filEau: fe, diametre: 250, ...plus } });
const tuyauLeve = (nom, est, fe, plus = {}) => ({ nom, est, nord: N + 10, altitude: fe, chantier: { libelle: 'TUY', nature: 'EC', mode: 'dessus', diametre: 160, filEau: fe, ...plus } });
const options = { estTuyau: (a) => a === 'TUY' || a === 'FOUR', estOuvrage: (a) => a === 'CH', couleurDe: (a, n) => (n === 'EU' ? '#92400e' : '#2563eb') };

describe('reseauxDuLeve', () => {
  const points = [
    chambre('CH-1', E, 412, 1.5), raccord('CH-1', 'sortie', 1, E + 0.3, 410.6),
    chambre('CH-2', E + 20, 412.2, 2), raccord('CH-2', 'arrivee', 1, E + 19.7, 410.3),
    tuyauLeve('L-EC-TUY-1-1', E, 411), tuyauLeve('L-EC-TUY-1-2', E + 10, 411.1, { filEau: undefined }), tuyauLeve('L-EC-TUY-1-3', E + 20, 410.8),
  ];
  const chantier = { id: 'c1', nom: 'LV-Chant 1', tuyaux: [{ id: 't1', de: 'CH-1-S1', a: 'CH-2-E1' }], lignes: [{ noms: ['L-EC-TUY-1-1', 'L-EC-TUY-1-2', 'L-EC-TUY-1-3'], libelle: 'TUY', nature: 'EC' }] };
  const { reseaux, chambres } = reseauxDuLeve(chantier, points, options);

  it('un tuyau relié devient un réseau aux FE de ses deux bouts, nommé par ses chambres', () => {
    const r = reseaux.find((x) => x.id === 'leve:c1:t1');
    expect(r.nom).toBe('CH-1 → CH-2');
    expect(r.type).toBe('EU');
    expect(r.diametre).toBeCloseTo(0.25, 6);
    expect(r.sommets.map((s) => s.fe)).toEqual([410.6, 410.3]);
    // Bouts au centre des chambres (pente entre les centres, comme dans Lever) : 20 m.
    expect(r.sommets.map((s) => s.est)).toEqual([E, E + 20]);
    expect(estReseauLeve(r)).toBe(true);
    expect(r.leve).toEqual({ id: 'c1', nom: 'LV-Chant 1' });
  });

  it('une ligne de tuyau levée devient un réseau ; un FE manquant au milieu est pris sur la pente', () => {
    const r = reseaux.find((x) => x.id === 'leve:c1:ligne-0');
    expect(r.nom).toBe('L-EC-TUY-1');
    expect(r.couleur).toBe('#2563eb');
    expect(r.sommets.map((s) => s.fe)).toEqual([411, 410.9, 410.8]);
  });

  it('chambres : du fond (radier) au tampon, cercle de 60 cm sans Ø calculé', () => {
    expect(chambres).toHaveLength(2);
    expect(chambres[0]).toMatchObject({ nom: 'CH-1', tampon: 412, fond: 410.5, rayon: 0.3 });
  });

  it('pas de réseau sans FE à un bout, ni pour un départ, ni pour une ligne qui n\'est pas un tuyau ; Ø inconnu signalé', () => {
    const pts = [
      tuyauLeve('A-1', E, 411, { diametre: undefined }), tuyauLeve('A-2', E + 5, 410.9, { diametre: undefined }),
      tuyauLeve('B-1', E, 411, { filEau: undefined }), tuyauLeve('B-2', E + 5, 410.9),
      { nom: 'BORD-1', est: E, nord: N, altitude: 412, chantier: { libelle: 'BORD', nature: 'Haute' } }, { nom: 'BORD-2', est: E + 5, nord: N, altitude: 412, chantier: { libelle: 'BORD', nature: 'Haute' } },
      raccord('CH-1', 'depart', 1, E, 411), raccord('CH-2', 'depart', 1, E + 5, 411),
    ];
    const c = { id: 'c2', tuyaux: [{ id: 't', de: 'CH-1-E1', a: 'CH-2-E1' }], lignes: [{ noms: ['A-1', 'A-2'] }, { noms: ['B-1', 'B-2'] }, { noms: ['BORD-1', 'BORD-2'] }] };
    const r = reseauxDuLeve(c, pts, options).reseaux;
    expect(r.map((x) => x.nom)).toEqual(['A']);
    expect(r[0].diametreInconnu).toBe(true);
    expect(r[0].diametre).toBe(DIAMETRE_INCONNU);
  });
});
