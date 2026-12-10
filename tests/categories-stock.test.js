// 0.513.0 (n° 158) : stock numéroté (S1, S2…), noms courts, catégories, contrôle.
import { describe, it, expect } from 'vitest';
import { categoriesStock, ajouterCategorieStock, titreStock, controleStock, roleStockPermis } from '../src/topo/categories-stock.js';
import { prochainNom, numeroStockLibre, ajouterPointDirect } from '../src/topo/leve-direct.js';
import { nomDeLigne } from '../src/topo/lignes-levee.js';
import { creerLigne } from '../src/topo/noms.js';

const stock = (n) => ({ id: `s${n}`, nature: 'stock', numeroStock: n, contour: [], points: [], lignesRupture: [creerLigne()] });

describe('stock numéroté', () => {
  it('numéro suivant dans le projet, archives comprises', () => {
    expect(numeroStockLibre({ surfaces: [], autres: [] })).toBe(1);
    expect(numeroStockLibre({ surfaces: [stock(1), { nature: 'stock' }], autres: [], archives: [{ contenu: { surface: { numeroStock: 4 } } }] })).toBe(5);
  });
  it('noms S1-C-n, S1-L1-n, S1-P-n ; nouvelle ligne = L2', () => {
    const s = stock(1);
    const leve = { points: [] };
    const projet = { leves: [leve], surfaces: [s], autres: [] };
    for (let i = 0; i < 3; i++) ajouterPointDirect(leve, s, 'contour', { nom: prochainNom(projet, s, 'contour'), est: i, nord: 0, altitude: 1 });
    expect(s.contour).toEqual(['S1-C-1', 'S1-C-2', 'S1-C-3']);
    expect(prochainNom(projet, s, 'ligne', 'HT')).toBe('S1-L1-1');
    ajouterPointDirect(leve, s, 'ligne', { nom: 'S1-L1-1', est: 1, nord: 1, altitude: 1 });
    expect(nomDeLigne(s.lignesRupture[0], 0)).toBe('S1-L1');
    s.lignesRupture.push(creerLigne());
    s.ligneActive = 1;
    expect(prochainNom(projet, s, 'ligne')).toBe('S1-L2-1');
    expect(prochainNom(projet, s, 'isole')).toBe('S1-P-1');
  });
});

describe('catégories', () => {
  it('7 de départ, ajout, refus', () => {
    expect(categoriesStock().map((c) => c.nom)).toEqual(['Horizon A', 'Horizon B', 'Horizon C', 'Déblais', 'Fraisat', 'Grave', 'Autres']);
    const r = ajouterCategorieStock('Terre végétale');
    expect(r.categorie.nom).toBe('Terre végétale');
    expect(categoriesStock(r.ajoutees)).toHaveLength(8);
    expect(ajouterCategorieStock('grave').erreur).toMatch(/existe déjà/);
    expect(ajouterCategorieStock(' ').erreur).toBeTruthy();
  });
  it('titre, contrôle, rôles permis', () => {
    const s = stock(2);
    s.categorieStock = { nom: 'Grave', couleur: '#7c746c' };
    expect(titreStock(s)).toBe('S2 · Grave');
    expect(roleStockPermis(s, 'ligne')).toBe(false);
    expect(controleStock(s)[0]).toEqual({ ok: false, texte: 'Contour : 0 pt (3 au moins)' });
    s.contour = ['a', 'b', 'c'];
    expect(roleStockPermis(s, 'isole')).toBe(true);
    expect(controleStock(s).map((l) => l.texte)).toEqual(['Contour fermé · 3 pts', '0 ligne · 0 point']);
    expect(roleStockPermis({ nature: 'stock' }, 'ligne')).toBe(true); // ancien stock : comme avant
  });
});
