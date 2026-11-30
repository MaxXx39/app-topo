import { it, expect } from 'vitest';
import { pointOrthoDepuis } from '../src/topo/ortho.js';

it('ortho : tiré sur l\'Est ou le Nord du point d\'avant', () => {
  const p = pointOrthoDepuis({ est: 100, nord: 200 }, { est: 110, nord: 201 });
  expect(p.est).toBeCloseTo(110, 6);
  expect(p.nord).toBeCloseTo(200, 6);
  const q = pointOrthoDepuis({ est: 100, nord: 200 }, { est: 99, nord: 190 });
  expect(q.est).toBeCloseTo(100, 6);
  expect(q.nord).toBeCloseTo(190, 6);
  expect(pointOrthoDepuis({ est: 1, nord: 1 }, { est: 1, nord: 1 })).toBeNull();
});
