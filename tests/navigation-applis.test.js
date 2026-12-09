// Navigation 0.156.0 : liste des applications, application en cours, favoris de la roue (par tablette).
import { describe, it, expect } from 'vitest';
import { APPLIS, applisDisponibles, appliCourante, lireFavoris, ecrireFavoris, basculerFavori, favorisVisibles, FAVORIS_DEPART, MAX_FAVORIS, CLE_FAVORIS, lireOrdre, ecrireOrdre, ordonner, CLE_ORDRE } from '../src/navigation/applis.js';

/** Petite mémoire qui imite localStorage. */
function memoire(depart = {}) {
  const valeurs = { ...depart };
  return { getItem: (cle) => valeurs[cle] ?? null, setItem: (cle, valeur) => { valeurs[cle] = String(valeur); }, valeurs };
}
const mode = (niveau) => (demande) => ({ base: 0, intermediaire: 1, expert: 2 }[niveau] >= { intermediaire: 1, expert: 2 }[demande]);
const cles = (liste) => liste.map((a) => a.cle);

describe('applications proposées', () => {
  it('APK en Base : sans Calculs ni Guidage', () => {
    expect(cles(applisDisponibles({ avecRecepteur: true, aAcces: mode('base') }))).toEqual(['lever', 'implanter', 'controle', 'calculatrice', 'plan']);
  });
  it('Stock (0.492.0, n° 160) : dès Intermédiaire, site et APK ; la bande dit « stock » quand il est ouvert', () => {
    expect(cles(applisDisponibles({ avecRecepteur: true, aAcces: mode('base') }))).not.toContain('stock');
    expect(cles(applisDisponibles({ avecRecepteur: true, aAcces: mode('intermediaire') }))).toContain('stock');
    expect(appliCourante('terrain', 'stock')).toBe('stock');
    expect(appliCourante('terrain', 'lever')).toBe('lever');
  });
  it('APK en Expert : toutes', () => {
    expect(cles(applisDisponibles({ avecRecepteur: true, aAcces: mode('expert') }))).toEqual(['lever', 'stock', 'implanter', 'mesure', 'annotation', 'controle', 'guidage', 'reseaux', 'laser', 'materiel', 'calage', 'metre', 'planning', 'calculs', 'calculatrice', 'plan']);
  });
  it('site : pas d\'Implanter, de Guidage ni de Récepteur ; Contrôle dès Intermédiaire', () => {
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('base') }))).toEqual(['lever', 'calculatrice', 'plan']);
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('intermediaire') }))).toEqual(['lever', 'stock', 'mesure', 'annotation', 'controle', 'calage', 'metre', 'planning', 'calculs', 'calculatrice', 'plan']);
  });
  it('Matériel (0.274.0) : Expert ; aussi dans Topo Android depuis la 0.435.0 (n° 106)', () => {
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('expert') }))).toEqual(['lever', 'stock', 'mesure', 'annotation', 'controle', 'reseaux', 'materiel', 'calage', 'comparer', 'plans-chantier', 'plateformes', 'metre', 'planning', 'calculs', 'calculatrice', 'plan']);
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('expert'), dansAppli: true }))).toContain('materiel');
    expect(cles(applisDisponibles({ avecRecepteur: true, aAcces: mode('intermediaire') }))).not.toContain('materiel');
  });
  it('Calage de plans : dès Intermédiaire (0.385.0 : version points / canne), tout le module en Expert', () => {
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('base') }))).not.toContain('calage');
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('intermediaire') }))).toContain('calage');
    expect(cles(applisDisponibles({ avecRecepteur: true, aAcces: mode('intermediaire') }))).toContain('calage');
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('expert') }))).toContain('calage');
    expect(cles(applisDisponibles({ avecRecepteur: true, aAcces: mode('expert') }))).toContain('calage');
  });
  it('Plateformes (0.300.0) : site et Topo Bureau en Expert, jamais dans l\'APK ni Topo Tablette', () => {
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('intermediaire') }))).not.toContain('plateformes');
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('expert') }))).toContain('plateformes');
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('expert'), dansAppli: true }))).not.toContain('plateformes');
  });
  it('Plans de chantier (0.286.0) : site et Topo Bureau en Expert, jamais dans l\'APK ni Topo Tablette', () => {
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('intermediaire') }))).not.toContain('plans-chantier');
    expect(cles(applisDisponibles({ avecRecepteur: false, aAcces: mode('expert'), dansAppli: true }))).not.toContain('plans-chantier');
    expect(cles(applisDisponibles({ avecRecepteur: true, aAcces: mode('expert') }))).not.toContain('plans-chantier');
  });
});

describe('application en cours', () => {
  it('d\'après l\'onglet et le mode de Terrain', () => {
    expect(appliCourante('projets', 'lever')).toBe('projet');
    expect(appliCourante('terrain', 'lever')).toBe('lever');
    expect(appliCourante('terrain', 'controler')).toBe('implanter');
    expect(appliCourante('terrain', 'autocontrole')).toBe('controle');
    expect(appliCourante('terrain', 'lame')).toBe('guidage');
    expect(appliCourante('plan', 'lever')).toBe('plan');
    expect(appliCourante('mesure-rapide', 'lever')).toBe('mesure');
    expect(appliCourante('annotation', 'lever')).toBe('annotation');
  });
  it('plus d\'application Recollement (0.212.0) ; le nouveau Métré (0.376.0) est une page à part : le Terrain reste le Levé', () => {
    expect(appliCourante('terrain', 'lever')).toBe('lever');
    expect(APPLIS.map((a) => a.cle)).not.toContain('recollement');
    expect(APPLIS.find((a) => a.cle === 'metre')?.niveau).toBe('intermediaire');
    expect(APPLIS.find((a) => a.cle === 'planning')?.niveau).toBe('intermediaire'); // 0.495.0 (n° 152)
  });
});

describe('favoris de la roue', () => {
  it('au départ : Lever, Implanter, Plan', () => {
    expect(lireFavoris(memoire())).toEqual(FAVORIS_DEPART);
    expect(FAVORIS_DEPART).toEqual(['lever', 'implanter', 'plan']);
  });
  it('retenus sur l\'appareil, clés inconnues ignorées', () => {
    const m = memoire();
    ecrireFavoris(['controle', 'calculs'], m);
    expect(JSON.parse(m.valeurs[CLE_FAVORIS])).toEqual(['controle', 'calculs']);
    expect(lireFavoris(memoire({ [CLE_FAVORIS]: '["lever","inconnue","plan"]' }))).toEqual(['lever', 'plan']);
    expect(lireFavoris(memoire({ [CLE_FAVORIS]: 'abîmé' }))).toEqual(FAVORIS_DEPART);
  });
  it('cocher, décocher, 4 au plus', () => {
    let liste = ['lever'];
    ({ liste } = basculerFavori(liste, 'plan'));
    expect(liste).toEqual(['lever', 'plan']);
    ({ liste } = basculerFavori(liste, 'lever'));
    expect(liste).toEqual(['plan']);
    const pleine = ['lever', 'implanter', 'plan', 'controle'];
    expect(pleine).toHaveLength(MAX_FAVORIS);
    expect(MAX_FAVORIS).toBe(4);
    expect(basculerFavori(pleine, 'calculs')).toEqual({ liste: pleine, refuse: true });
  });
});

describe('ordre des tuiles (appui long pour déplacer)', () => {
  const applis = ['lever', 'implanter', 'controle', 'plan'].map((cle) => ({ cle }));
  it('sans ordre retenu : ordre de départ', () => {
    expect(cles(ordonner(applis, []))).toEqual(['lever', 'implanter', 'controle', 'plan']);
  });
  it('ordre retenu d\'abord, les nouvelles à la fin dans l\'ordre de départ', () => {
    expect(cles(ordonner(applis, ['plan', 'lever']))).toEqual(['plan', 'lever', 'implanter', 'controle']);
    expect(cles(ordonner(applis, ['guidage', 'controle']))).toEqual(['controle', 'lever', 'implanter', 'plan']);
  });
  it('retenu sur l\'appareil', () => {
    const m = memoire();
    ecrireOrdre(['plan', 'lever'], m);
    expect(lireOrdre(m)).toEqual(['plan', 'lever']);
    expect(lireOrdre(memoire({ [CLE_ORDRE]: 'abîmé' }))).toEqual([]);
  });
});

describe('favorisVisibles (n° 71)', () => {
  it('ne compte pas un favori dont la tuile n\'est pas montrée', () => {
    const liste = ['lever', 'implanter', 'plan', 'reseaux'];
    const montrees = ['lever', 'implanter', 'reseaux', 'calculatrice'];
    expect(favorisVisibles(liste, montrees)).toEqual(['lever', 'implanter', 'reseaux']);
    expect(basculerFavori(favorisVisibles(liste, montrees), 'calculatrice')).toEqual({ liste: ['lever', 'implanter', 'reseaux', 'calculatrice'], refuse: false });
  });
});
