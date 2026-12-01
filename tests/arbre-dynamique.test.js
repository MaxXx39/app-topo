import { describe, it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { reglagesArbre, arbreDynamique, CLE_ARBRE, TEINTES_ARBRE } from '../src/topo/arbre-dynamique.js';

describe('arbres réglables (0.378.0)', () => {
  it('réglages valides et bornés', () => {
    expect(reglagesArbre({})).toMatchObject({ genre: 'feuillu', teinte: 'vert', diametre: 8, protege: false });
    expect(reglagesArbre({ genre: 'buisson', diametre: 100 }).diametre).toBe(6);
    expect(reglagesArbre({ genre: 'conifere', teinte: 'inconnue' }).teinte).toBe('vert');
    expect(reglagesArbre({ protege: true, epaisseurCloture: 9, couleurCloture: 'zzz' })).toMatchObject({ epaisseurCloture: 2, couleurCloture: '#dc2626' });
  });
  it('symbole : taille de la couronne, clôture en plus quand il est à protéger', () => {
    const libre = arbreDynamique({ genre: 'feuillu', diametre: 8 });
    expect(libre.cle).toBe(CLE_ARBRE);
    expect(libre.largeur).toBeCloseTo(8, 0);
    const protege = arbreDynamique({ genre: 'feuillu', diametre: 8, protege: true, marge: 1.5, epaisseurCloture: 0.5 });
    expect(protege.largeur).toBeGreaterThan(libre.largeur + 2.5);
    expect(arbreDynamique({ genre: 'feuillu', diametre: 8 })).toBe(libre); // gardé en mémoire
    for (const g of Object.keys(TEINTES_ARBRE)) for (const [t] of TEINTES_ARBRE[g]) expect(arbreDynamique({ genre: g, teinte: t }).primitives.length).toBeGreaterThan(2);
  });
  it('aperçu SVG (si SORTIE_SVG)', () => {
    if (!process.env.SORTIE_SVG) return;
    const cases = [{ genre: 'feuillu' }, { genre: 'conifere', teinte: 'bleute' }, { genre: 'buisson' }, { genre: 'feuillu', protege: true }, { genre: 'conifere', protege: true, diametre: 6 }, { genre: 'feuillu', teinte: 'automne', diametre: 12 }];
    let x = 0;
    let svg = '';
    for (const c of cases) {
      const s = arbreDynamique(c);
      const pol = (flat) => { const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push(`${flat[i]},${-flat[i + 1]}`); return pts; };
      const g = s.primitives.map((p) => (p.g === 'l'
        ? `<polyline points="${pol(p.p).join(' ')}${p.f ? ` ${pol(p.p)[0]}` : ''}" fill="none" stroke="${p.k}" stroke-width="0.06"/>`
        : p.g === 'h' ? p.p.map((c) => `<polygon points="${pol(c).join(' ')}" fill="${p.k}"/>`).join('') : '')).join('');
      svg += `<g transform="translate(${x},0)">${g}</g>`; x += 22;
    }
    writeFileSync(process.env.SORTIE_SVG, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-11 -11 ${x} 22" width="${x * 15}" height="330"><rect x="-11" y="-11" width="${x}" height="22" fill="#fff"/>${svg}</svg>`);
  });
});
