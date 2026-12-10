// Tests de la bibliothèque des types du levé (0.488.0, demande n° 158 « un seul levé ») : catégories, point / ligne,
// types sans nature, ajout une fois des nouveaux types dans une ancienne liste partagée.
import { describe, it, expect, beforeEach, vi } from 'vitest';

function memoire() {
  const donnees = {};
  return { getItem: (cle) => donnees[cle] ?? null, setItem: (cle, valeur) => (donnees[cle] = String(valeur)), removeItem: (cle) => delete donnees[cle] };
}

async function charger() {
  globalThis.localStorage = memoire();
  globalThis.window ??= globalThis;
  vi.resetModules();
  const partagees = await import('../src/reglages/listes-partagees.js');
  const libelles = await import('../src/leve/libelles-chantier.js');
  return { ...partagees, ...libelles };
}

describe('bibliothèque des types du levé', () => {
  beforeEach(() => {
    delete globalThis.localStorage;
  });

  it('nettoyerLibelle garde catégorie, ligne et « sans nature »', async () => {
    const { nettoyerLibelle } = await charger();
    const tn = nettoyerLibelle({ abreviation: 'TN', nom: 'Terrain naturel', sansNature: true, categorie: 'terrain', ligne: false, champs: ['remarque'] });
    expect(tn).toMatchObject({ sansNature: true, reseau: false, categorie: 'terrain', ligne: false });
    // Ancien type sans catégorie ni ligne : catégorie devinée, ligne reprise du type de départ (Tuyau = ligne).
    const tuyau = nettoyerLibelle({ abreviation: 'T', nom: 'Tuyau', reseau: true, modes: ['dessus', 'fe'], champs: ['diametre'] });
    expect(tuyau).toMatchObject({ categorie: 'reseau', ligne: true });
    const chambre = nettoyerLibelle({ abreviation: 'XX', nom: 'Regard', reseau: true, ouvrage: true });
    expect(chambre.ligne).toBe(false);
  });

  it('sans liste partagée : les types de départ, rangés par catégorie', async () => {
    const { lireLibellesChantier, typesParCategorie } = await charger();
    const liste = lireLibellesChantier();
    expect(liste[0].libre).toBe(true);
    const categories = typesParCategorie(liste);
    expect(categories[0].cle).toBe('terrain');
    expect(categories.find((c) => c.cle === 'terrain').types.map((t) => t.libelle.abreviation)).toEqual(['TN', 'TH', 'TB']);
    expect(categories.every((c) => c.types.length > 0)).toBe(true);
  });

  it('0.497.0 : une liste partagée d\'avant la fiche du 10.12 est remplacée par la fiche, les types ajoutés à la main restent', async () => {
    const { lireLibellesChantier, libellesAChoisir, ecrireListesPartagees, lireListesPartagees, enregistrerBibliothequeChantier, lireNaturesChantier } = await charger();
    ecrireListesPartagees({ chantier: { typesV2: true, libelles: [{ abreviation: 'T', nom: 'Vieux tuyau', reseau: true }, { abreviation: 'TN', nom: 'Mon TN', reseau: false }, { abreviation: 'ZZ', nom: 'Mon type', sansNature: true }],
      natures: { reseau: ['EU', 'Fibre'], bordure: ['Haute', 'Caniveau'], couleurs: { EU: '#000000', Fibre: '#123456' } } } });
    const liste = lireLibellesChantier();
    const choix = libellesAChoisir(liste).map((l) => l.abreviation);
    expect(choix).toContain('TUY');
    expect(choix).toContain('ZZ');
    expect(choix).not.toContain('T');
    expect(liste.find((l) => l.abreviation === 'TN').nom).toBe('Terrain naturel');
    // L'ancienne abréviation « T » retrouve le Tuyau d'aujourd'hui (points déjà levés), sans être proposée.
    expect(liste.find((l) => l.abreviation === 'T')).toMatchObject({ nom: 'Tuyau', ancien: true });
    // Natures : celles de la fiche (avec ses couleurs), plus celles ajoutées à la main ; « Caniveau » est devenu un type.
    const natures = lireNaturesChantier();
    expect(natures.reseau).toContain('Fibre');
    expect(natures.reseau).toContain('Gaz');
    expect(natures.bordure).not.toContain('Caniveau');
    expect(natures.couleurs).toEqual({ Fibre: '#123456' });
    // Après un enregistrement de la bibliothèque, elle fait foi : un type enlevé ne revient plus, les anciens ne sont pas écrits.
    enregistrerBibliothequeChantier({ libelles: liste.filter((l) => l.abreviation !== 'ARB'), natures: { ...natures, couleurs: { EU: '#000000' } } });
    expect(libellesAChoisir().map((l) => l.abreviation)).not.toContain('ARB');
    expect(JSON.parse(JSON.stringify(lireListesPartagees())).chantier.libelles.map((l) => l.abreviation)).not.toContain('T');
    expect(lireNaturesChantier().couleurs.EU).toBe('#000000');
  });
});

describe('types du projet (0.493.0, n° 161)', () => {
  it('s\'ajoutent à la bibliothèque commune sans la changer, sauf une abréviation déjà là', async () => {
    const { definirTypesProjet, lireLibellesChantier } = await import('../src/leve/libelles-chantier.js');
    const avant = lireLibellesChantier().length;
    definirTypesProjet([{ abreviation: 'TA', nom: 'Talus', categorie: 'terrain', ligne: true, sansNature: true, modes: [], champs: [] }, { abreviation: 'CH', nom: 'Autre chambre' }]);
    const liste = lireLibellesChantier();
    expect(liste.length).toBe(avant + 1);
    expect(liste.find((l) => l.abreviation === 'TA')).toMatchObject({ nom: 'Talus', duProjet: true, ligne: true });
    expect(liste.find((l) => l.abreviation === 'CH').nom).toBe('Chambre');
    definirTypesProjet([]);
    expect(lireLibellesChantier().length).toBe(avant);
  });
});
