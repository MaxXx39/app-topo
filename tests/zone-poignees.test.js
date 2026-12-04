import { describe, it, expect } from 'vitest';
import { poigneeDeZone, zoneAvecPoignee, milieuxDeZone } from '../src/topo/zone-poignees.js';

const carre = [[0, 0], [10, 0], [10, 10], [0, 10]];

describe('poignées de la zone à garder (n° 61)', () => {
  it('trouve un sommet, sinon un milieu, sinon rien', () => {
    expect(poigneeDeZone(carre, 10.2, 0.1, 0.5)).toEqual({ genre: 'sommet', i: 1 });
    expect(poigneeDeZone(carre, 5, 10.3, 0.5)).toEqual({ genre: 'milieu', i: 2 });
    expect(poigneeDeZone(carre, 5, 5, 0.5)).toBeNull();
    expect(poigneeDeZone(null, 0, 0, 1)).toBeNull();
  });
  it('déplace un sommet ou en ajoute un au milieu d\'un côté', () => {
    expect(zoneAvecPoignee(carre, { genre: 'sommet', i: 2 }, 12, 12)[2]).toEqual([12, 12]);
    const plus = zoneAvecPoignee(carre, { genre: 'milieu', i: 3 }, -2, 5);
    expect(plus).toEqual([[0, 0], [10, 0], [10, 10], [0, 10], [-2, 5]]);
    expect(carre).toHaveLength(4);
    expect(milieuxDeZone(carre)[3]).toEqual([0, 5]);
  });
});
