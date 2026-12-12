// 0.501.0 (n° 174) : listes du levé modifiables (Ø, matériaux, nombres) et listes ajoutées par l'entreprise.
import { describe, it, expect } from 'vitest';
import { nettoyerListesChantier, refusTitreListe, listesDeCategorie, listesDuType, creerTypeChantier, modifierTypeChantier, lireAttributsChantier, DIAMETRES_LEVER, MATERIAUX, NOMBRES_LISTE, LISTES_PERSO_DEPART } from '../src/topo/chantier.js';
import { texteAutresListes } from '../src/export/points.js';

describe('listes du levé modifiables', () => {
  it('sans rien d\'enregistré : les listes de départ', () => {
    expect(nettoyerListesChantier()).toEqual({ diametre: DIAMETRES_LEVER, materiau: MATERIAUX, nombre: NOMBRES_LISTE, perso: LISTES_PERSO_DEPART });
  });

  it('remet les valeurs en ordre (nombres triés, doublons et valeurs fausses retirés)', () => {
    const l = nettoyerListesChantier({ diametre: [315, '110', 315, 'abc', -5], materiau: [' PVC ', 'PVC', '', 'Inox'], nombre: [8, 2, 2.5, 0] });
    expect(l.diametre).toEqual([110, 315]);
    expect(l.materiau).toEqual(['PVC', 'Inox']);
    expect(l.nombre).toEqual([2, 8]);
  });

  it('garde les listes ajoutées valables (titre, catégorie connue, pas de doublon)', () => {
    const l = nettoyerListesChantier({ perso: [{ titre: 'État', categorie: 'routes', valeurs: ['Bon', 'Bon', 'Usé'] }, { titre: 'État', categorie: 'reseau' }, { titre: '', categorie: 'routes' }, { titre: 'X', categorie: 'inconnue' }] });
    expect(l.perso[0]).toEqual({ titre: 'État', categorie: 'routes', valeurs: ['Bon', 'Usé'] });
    // 0.520.0 (n° 188) : les listes des pièces (angle du coude, Ø après la réduction) sont ajoutées d'office.
    expect(l.perso.map((p) => p.titre)).toEqual(['État', 'Angle', 'Ø après', 'Nature grille']); // 0.537.0 (R23)
  });

  it('refuse un nom de liste vide, trop long ou déjà pris', () => {
    expect(refusTitreListe('')).toMatch(/nom/);
    expect(refusTitreListe('x'.repeat(21))).toMatch(/long/);
    expect(refusTitreListe('nature')).toMatch(/existe/);
    expect(refusTitreListe('État', [{ titre: 'état' }])).toMatch(/existe/);
    expect(refusTitreListe('État')).toBe('');
  });

  it('une liste ajoutée se coche dans un type de sa catégorie seulement, avant la remarque', () => {
    const perso = [{ titre: 'État', categorie: 'routes', valeurs: ['Bon', 'Usé'] }];
    expect(listesDeCategorie('routes', perso)).toEqual(['nature', 'leveSur', 'largeur', 'perso:État', 'remarque']);
    expect(listesDeCategorie('reseau', perso)).not.toContain('perso:État');
    const { type } = creerTypeChantier({ nom: 'Pavés', categorie: 'routes', cases: ['perso:État', 'remarque'], perso });
    expect(type.champs).toEqual(['perso:État', 'remarque']);
    expect(listesDuType(type)).toEqual(['perso:État', 'remarque']);
    const ailleurs = creerTypeChantier({ nom: 'Regard', categorie: 'reseau', cases: ['perso:État'], perso });
    expect(ailleurs.type.champs).toEqual([]);
    const sans = modifierTypeChantier(type, { nom: 'Pavés', cases: ['remarque'], perso });
    expect(sans.type.champs).toEqual(['remarque']);
  });

  it('la valeur choisie est gardée avec le point et sort dans les exports', () => {
    const type = { abreviation: 'PAV', nom: 'Pavés', sansNature: true, modes: [], champs: ['perso:État', 'remarque'] };
    expect(lireAttributsChantier(type, { autres: { 'État': 'Usé' } }).attributs.autres).toEqual({ 'État': 'Usé' });
    expect(lireAttributsChantier(type, { 'autre:État': 'Bon' }).attributs.autres).toEqual({ 'État': 'Bon' });
    expect(lireAttributsChantier(type, {}).attributs.autres).toBeUndefined();
    expect(texteAutresListes({ autres: { 'État': 'Usé', Pose: 'Neuve' } })).toBe('État : Usé ; Pose : Neuve');
    expect(texteAutresListes({})).toBe('');
  });
});
