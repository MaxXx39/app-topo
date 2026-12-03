import { it, expect } from 'vitest';
import { messageToutCache } from '../src/topo/message-tout-cache.js';

it('message après un appui long (n° 53)', () => {
  expect(messageToutCache('points', false)).toBe('Tous les points sont cachés · appui long sur Points pour les remontrer');
  expect(messageToutCache('points', true)).toBe('Tous les points sont remontrés');
  expect(messageToutCache('fond', false)).toBe('Tout le fond est caché · appui long sur Fond pour le remontrer');
  expect(messageToutCache('surfaces', false)).toBe('Toutes les surfaces sont cachées · appui long sur Surface pour les remontrer');
  expect(messageToutCache('plan', true)).toBe('Tous les plans sont remontrés');
});
