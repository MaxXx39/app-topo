// 0.440.0 (demande n° 117) : un appareil relié à un article du parc porte son n° partout (« Appareil 9534 »).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { appareil, choisirArticle, nommerAppareil, nomAutomatique, nomAvecArticle } from '../src/partage/memoire.js';

beforeEach(() => {
  const m = {};
  vi.stubGlobal('localStorage', { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } });
});

describe('nom de l\'appareil relié à un article', () => {
  it('le nom inventé à la connexion Drive est remplacé par le n° de l\'article', () => {
    const a = appareil();
    nommerAppareil(nomAutomatique(a)); // « Appareil xxxx » donné tout seul
    expect(appareil().nom).toMatch(/^Appareil [0-9a-f]{4}$/);
    choisirArticle('9534');
    expect(appareil().nom).toBe('Appareil 9534');
    expect(JSON.parse(localStorage.getItem('topo-appareil')).nom).toBe('Appareil 9534'); // retenu
  });

  it('un nom tapé avant est aussi remplacé ; sans article, il reste', () => {
    nommerAppareil('Tablette Max');
    expect(appareil().nom).toBe('Tablette Max');
    choisirArticle('953');
    expect(appareil().nom).toBe('Appareil 953');
  });

  it('nom automatique : avec article = « Appareil n° », sinon 4 caractères de l\'identifiant', () => {
    expect(nomAutomatique({ id: 'app-1a2b3c4d', article: ' 9534 ' })).toBe('Appareil 9534');
    expect(nomAutomatique({ id: 'app-1a2b3c4d', article: '' })).toBe('Appareil 1a2b');
    expect(nomAvecArticle({ article: '' })).toBe('');
  });
});
