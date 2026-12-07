// 0.454.0 (n° 129) : style de cote en deux questions (place, cadre) traduites dans les réglages existants.
import { describe, it, expect } from 'vitest';
import { lireStyleCote, reglerStyleCote } from '../src/topo/style-cote.js';

describe('style de cote', () => {
  it('lit les cotes existantes', () => {
    expect(lireStyleCote({})).toEqual({ place: 'dessus', cadre: 'aucun' });
    expect(lireStyleCote({ styleCote: 'dessus-cadre', cotePos: 'dessous', arrondi: 'carre' })).toEqual({ place: 'dessous', cadre: 'carre' });
    expect(lireStyleCote({ styleCote: 'sur', nu: true })).toEqual({ place: 'sur', cadre: 'aucun' });
    expect(lireStyleCote({ styleCote: 'sur', arrondi: 'normal' })).toEqual({ place: 'sur', cadre: 'arrondi' });
    expect(lireStyleCote({ styleCote: 'coupee' })).toEqual({ place: 'coupee', cadre: 'aucun' });
  });
  it('une place et un cadre donnent les réglages qui dessinent la même chose', () => {
    expect(reglerStyleCote({}, { cadre: 'carre' })).toEqual({ cotePos: 'dessus', styleCote: 'dessus-cadre', nu: false, arrondi: 'carre' });
    expect(reglerStyleCote({ styleCote: 'dessus-cadre', arrondi: 'carre' }, { place: 'dessous' })).toEqual({ cotePos: 'dessous', styleCote: 'dessus-cadre', nu: false, arrondi: 'carre' });
    expect(reglerStyleCote({ styleCote: 'dessus-cadre', arrondi: 'carre' }, { place: 'sur' })).toEqual({ cotePos: 'dessus', styleCote: 'sur', nu: false, arrondi: 'carre' });
    expect(reglerStyleCote({ styleCote: 'sur' }, { cadre: 'aucun' })).toEqual({ cotePos: 'dessus', styleCote: 'sur', nu: true, arrondi: 'peu' });
    expect(reglerStyleCote({ styleCote: 'dessus-cadre', arrondi: 'carre' }, { cadre: 'arrondi' }).arrondi).toBe('peu');
    expect(reglerStyleCote({ arrondi: 'normal', styleCote: 'dessus-cadre' }, { place: 'dessous' }).arrondi).toBe('normal');
    expect(reglerStyleCote({}, { place: 'coupee' }).styleCote).toBe('coupee');
    // En sortant de « ligne coupée », la valeur reprend un cadre arrondi.
    expect(lireStyleCote(reglerStyleCote({ styleCote: 'coupee' }, { place: 'dessus' }))).toEqual({ place: 'dessus', cadre: 'arrondi' });
  });
  it('aller-retour : relire ce qu\'on vient de régler', () => {
    for (const place of ['dessus', 'dessous', 'sur']) {
      for (const cadre of ['aucun', 'carre', 'arrondi']) expect(lireStyleCote(reglerStyleCote({}, { place, cadre }))).toEqual({ place, cadre });
    }
  });
});
