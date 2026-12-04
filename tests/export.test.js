// Tests des exports (CSV, échelle du plan imprimé).
import { describe, it, expect } from 'vitest';
import { genererCsv } from '../src/export/csv.js';
import { choisirEchelle, barreEchellePapier, choisirFormat, miseEnPage, feuillePrevue } from '../src/export/echelle.js';
import { disposerPhotos } from '../src/export/pdf.js';
import { pointsDeReference, surfaceDeReference, volumeDeReference, STOCKS_REFERENCE } from './outils.js';

describe('genererCsv', () => {
  const volumes = [
    { nom: 'Stock 1', base: 'ligne basse', resultat: { surfacePlan: 758.6381, remblai: 1636.1966, deblai: 0 } },
    { nom: 'Stock; 2', base: 'TN', resultat: { surfacePlan: 436.969, remblai: 0, deblai: 1006.2471 } },
    { nom: 'Incomplet', base: '-', resultat: { erreurs: ['contour trop court'] } },
  ];
  const lignes = genererCsv(volumes).trim().split('\r\n');

  it('écrit l\'en-tête et une ligne par calcul réussi', () => {
    expect(lignes).toEqual([
      'Nom;Base;Surface (m²);Remblai (m³);Déblai (m³)',
      'Stock 1;ligne basse;758.638;1636.197;0.000',
      '"Stock; 2";TN;436.969;0.000;1006.247',
    ]);
  });
});

describe('disposerPhotos', () => {
  const zone = { x: 0, y: 0, largeur: 80, hauteur: 60 };
  it('une photo prend toute la largeur si elle tient en hauteur', () => {
    const [position] = disposerPhotos([{ largeur: 4000, hauteur: 2000 }], zone, 3, 2);
    expect(position.largeur).toBeCloseTo(80, 6);
    expect(position.hauteur).toBeCloseTo(40, 6);
  });

  it('deux photos en largeur : côte à côte, chacune dans sa moitié', () => {
    const cases = disposerPhotos([{ largeur: 4, hauteur: 3 }, { largeur: 4, hauteur: 3 }], { x: 0, y: 0, largeur: 80, hauteur: 30 }, 3, 2);
    expect(cases[0].y).toBe(cases[1].y);
    expect(cases[1].x).toBeGreaterThan(cases[0].x + cases[0].largeur);
  });

  it('renvoie null si les photos seraient trop petites', () => {
    expect(disposerPhotos(Array.from({ length: 30 }, () => ({ largeur: 4, hauteur: 3 })), zone)).toBeNull();
  });
});

describe('choisirEchelle', () => {
  it('prend l\'échelle la plus détaillée qui tient sur la feuille', () => {
    // 90 m × 110 m sur 180 mm × 180 mm : 1:500 donne 180 × 220 mm (trop haut), 1:1000 donne 90 × 110 mm.
    expect(choisirEchelle(90, 110, 180, 180)).toBe(1000);
    // 30 m × 20 m : 1:200 donne 150 × 100 mm.
    expect(choisirEchelle(30, 20, 180, 180)).toBe(200);
  });
});

describe('choisirFormat', () => {
  it('garde l\'A4 en échelle automatique', () => {
    expect(choisirFormat(500, 500, null)).toEqual({ format: 'a4', depasse: false });
  });

  it('A4 si le plan y tient, sinon A3, sinon A3 avec avertissement', () => {
    // Place du dessin : A4 173 × 160 mm, A3 296 × 247 mm.
    expect(choisirFormat(59, 91, 1000)).toEqual({ format: 'a4', depasse: false }); // 59 × 91 mm
    expect(choisirFormat(59, 91, 500)).toEqual({ format: 'a3', depasse: false }); // 118 × 182 mm
    expect(choisirFormat(59, 91, 200)).toEqual({ format: 'a1', depasse: false }); // 295 × 455 mm (0.151.0 : jusqu'à A0)
    expect(choisirFormat(59, 91, 200, { papiers: ['a4', 'a3'] })).toEqual({ format: 'a3', depasse: true });
  });

  it('mise en page : même colonne de droite, plan plus grand en A3', () => {
    expect(miseEnPage('a4').cadrePlan).toEqual({ x: 10, y: 10, largeur: 193, hauteur: 190 });
    expect(miseEnPage('a4').colonne).toEqual({ x: 207, largeur: 80 });
    expect(miseEnPage('a3').cadrePlan).toEqual({ x: 10, y: 10, largeur: 316, hauteur: 277 });
  });
});

describe('barreEchellePapier', () => {
  it('choisit une longueur ronde', () => {
    expect(barreEchellePapier(500, 50)).toEqual({ metres: 20, mm: 40 }); // 50 mm = 25 m -> 20 m
    expect(barreEchellePapier(1000, 50)).toEqual({ metres: 50, mm: 50 });
  });
});

describe('creerPdf - levé du 20/05/2026', async () => {
  const { creerPdf } = await import('../src/export/pdf.js');
  const points = pointsDeReference();
  const stocks = STOCKS_REFERENCE.map((stock) => surfaceDeReference(stock, points));
  const resultats = STOCKS_REFERENCE.map((stock) => volumeDeReference(stock, points));
  const cartouche = { affaire: '10 203', date: '20.05.2026', dessinePar: 'MGO', fichierPoints: 'stock.csv' };
  const { document, echelle } = await creerPdf({ stocks, resultats, points, cartouche });
  const contenu = document.output();

  it('choisit 1:1000 pour les 3 stocks (59 m × 91 m : 182 mm de haut à 1:500, trop pour le cadre)', () => {
    expect(echelle).toBe(1000);
    expect(contenu).toContain('1:1000');
  });

  it('sans fichier entreprise : la désignation dans le cartouche, aucun logo (0.406.0)', () => {
    expect(contenu).not.toContain('/Subtype /Image');
    expect(contenu).toContain('signation');
  });

  it('avec le fichier entreprise : son logo par défaut dans le cartouche (0.406.0)', async () => {
    const { readFileSync } = await import('node:fs');
    const { definirEntreprise } = await import('../src/topo/entreprise.js');
    const image = `data:image/jpeg;base64,${readFileSync(new URL('../outils-dev/entreprise-perrin/logo-perrin.jpg', import.meta.url)).toString('base64')}`;
    definirEntreprise({ nom: 'Perrin', logos: [{ id: 'perrin', nom: 'Perrin', image }] });
    try {
      const avec = await creerPdf({ stocks, resultats, points, cartouche });
      expect(avec.document.output()).toContain('/Subtype /Image');
    } finally {
      definirEntreprise(null);
    }
  });

  it('utilise l\'échelle imposée : à 1:500 le plan ne tient pas en A4, la feuille passe en A3', async () => {
    const impose = await creerPdf({ stocks, resultats, points, cartouche, echelleImposee: 500 });
    expect(impose.echelle).toBe(500);
    expect(impose.format).toBe('a3');
    expect(Math.round(impose.document.internal.pageSize.getWidth())).toBe(420);
    expect(impose.document.output()).toContain('1:500');
    expect(impose.messageFond).toBeNull();
  });

  it('avertit si le plan dépasse le papier choisi', async () => {
    const impose = await creerPdf({ stocks, resultats, points, cartouche, echelleImposee: 200, papier: 'a3' });
    expect(impose.format).toBe('a3');
    expect(impose.messageFond).toContain('dépasse la feuille A3');
  });

  it('prend une feuille plus grande pour tenir à l\'échelle choisie (0.151.0)', async () => {
    const impose = await creerPdf({ stocks, resultats, points, cartouche, echelleImposee: 200 });
    expect(['a2', 'a1', 'a0']).toContain(impose.format);
    expect(impose.messageFond ?? '').not.toContain('dépasse');
  });

  it('papier choisi et portrait : la feuille est en hauteur (0.151.0)', async () => {
    const portrait = await creerPdf({ stocks, resultats, points, cartouche, papier: 'a3', orientation: 'portrait' });
    expect(portrait.format).toBe('a3');
    const { width, height } = portrait.document.internal.pageSize;
    expect(Math.round(width)).toBe(297);
    expect(Math.round(height)).toBe(420);
  });

  it('écrit les volumes et le cartouche', () => {
    expect(contenu).toContain('1636.197');
    expect(contenu).toContain('648.979');
    expect(contenu).toContain('372.201');
    expect(contenu).toContain('10 203');
    expect(contenu).toContain('MGO');
  });

  it('fait une seule page A4 paysage', () => {
    expect(document.getNumberOfPages()).toBe(1);
    expect(Math.round(document.internal.pageSize.getWidth())).toBe(297);
  });
});

describe('creerPdf - calques', async () => {
  const { creerPdf } = await import('../src/export/pdf.js');
  const points = pointsDeReference();
  const stock = surfaceDeReference(STOCKS_REFERENCE[1], points);
  const resultats = [volumeDeReference(STOCKS_REFERENCE[1], points)];

  it('ajoute courbes et couleurs dans la légende, et les comparaisons', async () => {
    const { document } = await creerPdf({
      stocks: [stock],
      resultats,
      points,
      cartouche: {},
      calques: { courbes: true, couleurs: true, noms: false },
      comparaisons: [{ nom: 'Mai - juin', resultat: { remblai: 12.5, deblai: 3, surfacePlan: 100 } }],
    });
    const contenu = document.output();
    expect(contenu).toContain('Courbes de niveau');
    expect(contenu).toContain('Mai - juin');
    expect(contenu).toContain('12.500');
    expect(contenu).not.toContain('(b100)'); // noms des points décochés
  });

  it('colorie le remblai / déblai par défaut, avec sa légende par paliers', async () => {
    const { document } = await creerPdf({ stocks: [stock], resultats, points, cartouche: {} });
    // (les lettres accentuées sont codées autrement dans le PDF : on cherche la fin du titre)
    expect(document.output()).toContain('en m, palier');
    const sans = await creerPdf({ stocks: [stock], resultats, points, cartouche: {}, calques: { ecarts: false } });
    expect(sans.document.output()).not.toContain('en m, palier');
  });

  it('ajoute une feuille par calcul dans un contour, avec ses volumes et sa légende', async () => {
    const { comparerSurfaces } = await import('../src/topo/comparaison.js');
    // « Avant » : plan horizontal à 425 m sous le stock ; « après » : le dessus du stock.
    const sommets = resultats[0].trianglesDessus.flat();
    const ests = sommets.map((p) => p.est);
    const nords = sommets.map((p) => p.nord);
    const [e0, e1, n0, n1] = [Math.min(...ests) - 1, Math.max(...ests) + 1, Math.min(...nords) - 1, Math.max(...nords) + 1];
    const plan = [
      [{ est: e0, nord: n0, altitude: 425 }, { est: e1, nord: n0, altitude: 425 }, { est: e1, nord: n1, altitude: 425 }],
      [{ est: e0, nord: n0, altitude: 425 }, { est: e1, nord: n1, altitude: 425 }, { est: e0, nord: n1, altitude: 425 }],
    ];
    const resultat = comparerSurfaces(plan, resultats[0].trianglesDessus);
    const { document } = await creerPdf({ stocks: [stock], resultats, points, cartouche: {}, comparaisons: [{ nom: 'Avant / après', description: 'Stock 2 par rapport au plan 425', resultat }] });
    expect(document.getNumberOfPages()).toBe(2);
    const contenu = document.output();
    expect(contenu).toContain('Volume entre deux surfaces');
    expect(contenu).toContain('Stock 2 par rapport au plan 425');
    const { formaterNombre } = await import('../src/topo/format.js');
    expect(contenu).toContain(formaterNombre(resultat.remblai));
  });

  it('met les photos dans la colonne, sous la légende ; sur des feuilles à part si elles n\'y tiennent pas', async () => {
    // Petite image JPEG de 8 × 6 pixels (couleur ambre).
    const image = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAGAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABgf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwC/ARI6f//Z';
    const photo = (i) => ({ surface: 'Stock 2', legende: `Vue ${i}`, date: '2026-05-20T08:00:00Z', image, largeur: 8, hauteur: 6 });
    const { document } = await creerPdf({ stocks: [stock], resultats, points, cartouche: {}, photos: [1, 2].map(photo) });
    expect(document.getNumberOfPages()).toBe(1); // tout sur la feuille des volumes
    expect(document.output()).toContain('Stock 2 - Vue 2');
    expect(document.output()).not.toContain('20.05.2026'); // pas de date sous les photos
    // Trop de photos pour la colonne : 4 par feuille, à la suite.
    const beaucoup = await creerPdf({ stocks: [stock], resultats, points, cartouche: {}, photos: Array.from({ length: 30 }, (_, i) => photo(i + 1)) });
    expect(beaucoup.document.getNumberOfPages()).toBe(9); // volumes + 8 feuilles (30 photos, 4 par feuille)
    const sans = await creerPdf({ stocks: [stock], resultats, points, cartouche: {}, photos: [photo(1)], calques: { photos: false } });
    expect(sans.document.getNumberOfPages()).toBe(1);
  });

  it('crée le PDF sans le fond quand la photo est impossible (pas de navigateur)', async () => {
    const { messageFond } = await creerPdf({ stocks: [stock], resultats, points, cartouche: {}, calques: { photo: true } });
    expect(messageFond).toBeTruthy();
  });
});

describe('creerPdf - coupes', async () => {
  const { creerPdf } = await import('../src/export/pdf.js');
  const { profilSurface } = await import('../src/topo/coupe.js');
  const points = pointsDeReference();
  const stock = surfaceDeReference(STOCKS_REFERENCE[1], points);
  const resultats = [volumeDeReference(STOCKS_REFERENCE[1], points)];
  const parNom = new Map(points.map((p) => [p.nom, p]));

  it('ajoute une feuille « Coupes » avec les coupes cochées, et leur trait sur le plan', async () => {
    const coupe = (nom, a, b) => {
      const debut = { est: parNom.get(a).est, nord: parNom.get(a).nord };
      const fin = { est: parNom.get(b).est, nord: parNom.get(b).nord };
      return { nom, debut, fin, exageration: 2, profils: [{ nom: 'Stock 2', nature: 'stock', lignes: profilSurface(resultats[0].trianglesDessus, debut, fin) }] };
    };
    const { document } = await creerPdf({
      stocks: [stock],
      resultats,
      points,
      cartouche: {},
      coupes: [coupe('A', 'b100', 'b108'), coupe('B', 'b104', 'b112')],
    });
    expect(document.getNumberOfPages()).toBe(2);
    const contenu = document.output();
    expect(contenu).toContain('Coupes');
    expect(contenu).toContain('Longueurs 1:');
    expect(contenu).toContain("(B')");
  });
});

describe('exports des mesures (onglet 3. Mesures)', async () => {
  const { genererCsvMesures } = await import('../src/export/csv.js');
  const { genererDxfMesures } = await import('../src/export/dxf.js');
  const { creerPdfMesures } = await import('../src/export/pdf-mesures.js');
  const { creerMesure, calculerMesure } = await import('../src/topo/mesure.js');
  const { pt } = await import('./outils.js');

  const points = [pt('a', 0, 0, 10), pt('b', 30, 40, 11), pt('c', 30, 0, 10), pt('d', 0, 40, 12)];
  const longueur = { ...creerMesure('longueur', 'Bordure', 'leve'), points: ['a', 'b'] };
  const aire = { ...creerMesure('aire', 'A1', 'leve'), contour: ['a', 'c', 'b', 'd'] };
  const mesures = [longueur, aire].map((mesure) => ({ mesure, resultat: calculerMesure(mesure, points) }));

  it('CSV : une ligne par mesure (sans volume), puis chaque morceau', () => {
    const lignes = genererCsvMesures(mesures).trim().split('\r\n');
    expect(lignes[0]).toBe('Nom;Type;Points;Longueur 2D (m);Longueur 3D (m);Dénivelé (m);Pente (%);Aire 2D (m²);Aire 3D (m²);Périmètre 2D (m);Périmètre 3D (m);Nombre');
    expect(lignes[1]).toBe(`Bordure;Longueur;a, b;50.000;${Math.hypot(50, 1).toFixed(3)};1.000;2.00;;;;;`);
    expect(lignes[2]).toMatch(/^A1;Aire;a, c, b, d;;;;;1200\.000;/);
    expect(lignes).toContain('Bordure;1;a;b;50.000;50.010;1.000;2.00');
    expect(lignes.join(' ')).not.toMatch(/Remblai|Déblai/);
  });

  it('DXF : calque MESURES avec les lignes et les textes, sans accent', () => {
    const texte = genererDxfMesures({ points, mesures });
    expect(texte).toContain('\r\nMESURES\r\n');
    expect(texte).toContain('MESURES_TRIANGLES');
    expect(texte).toContain('A 2D 1200.000 m2');
    expect(texte).not.toMatch(/[^\x00-\x7f]/);
  });

  it('PDF : une feuille, les mesures et le cartouche, aucun volume', async () => {
    const { document, echelle } = await creerPdfMesures({ mesures, points, cartouche: { affaire: '10 203' } });
    expect(document.getNumberOfPages()).toBe(1);
    expect(echelle).toBeGreaterThan(0);
    const contenu = document.output();
    expect(contenu).toContain('Mesures');
    expect(contenu).toContain('Bordure');
    expect(contenu).not.toMatch(/Remblai|Volumes/);
  });

  it('points comptés (métré) : dans le CSV, le DXF et le PDF', async () => {
    const regards = { ...creerMesure('nombre', 'RG', 'leve'), points: ['a', 'c'] };
    const avecNombre = [...mesures, { mesure: regards, resultat: calculerMesure(regards, points) }];
    expect(genererCsvMesures(avecNombre)).toContain('RG;Nombre;a, c;;;;;;;;;2');
    expect(genererDxfMesures({ points, mesures: avecNombre })).toContain('Nb 2 pce');
    const { document } = await creerPdfMesures({ mesures: avecNombre, points, cartouche: {} });
    expect(document.output()).toContain('Nb 2 pce');
  });

  it('PDF : les mesures qui ne tiennent pas dans la colonne vont sur une feuille à part', async () => {
    const beaucoup = Array.from({ length: 30 }, (_, i) => ({ ...mesures[0], mesure: { ...longueur, nom: `L${i + 1}` } }));
    const { document } = await creerPdfMesures({ mesures: beaucoup, points, cartouche: {} });
    expect(document.getNumberOfPages()).toBe(2);
    expect(document.output()).toContain('L30');
  });
});

describe('dessins dans le DXF', async () => {
  const { genererDxf } = await import('../src/export/dxf.js');
  it('calques DESSINS et DESSINS_NOMS : contour fermé 3D et noms des sommets', () => {
    const points = [
      { nom: 'PF1-1', est: 2500000, nord: 1100000, altitude: 450.2 },
      { nom: 'PF1-2', est: 2500012, nord: 1100000, altitude: 450.2 },
      { nom: 'PF1-3', est: 2500012, nord: 1100008, altitude: 450.2 },
    ];
    const texte = genererDxf({ points: [], dessins: [{ ferme: true, lignes: true, points }] });
    expect(texte).toContain('DESSINS_NOMS');
    expect(texte).toContain('PF1-3');
    expect(texte).toMatch(/POLYLINE\r?\n\s*8\r?\nDESSINS/);
    expect(texte).toContain('450.200');
  });
});

describe('dessins dans le PDF', async () => {
  const { creerPdf } = await import('../src/export/pdf.js');
  it('noms des sommets sur le plan', async () => {
    const points = [
      { nom: 'BAT1-1', est: 2500000, nord: 1100000, altitude: null },
      { nom: 'BAT1-2', est: 2500012, nord: 1100000, altitude: null },
      { nom: 'BAT1-3', est: 2500012, nord: 1100008, altitude: null },
    ];
    const { document } = await creerPdf({ stocks: [], resultats: [], points: [], cartouche: {}, dessins: [{ ferme: true, lignes: true, points }] });
    expect(document.output()).toContain('BAT1-2');
  });
});

describe('feuillePrevue (0.152.0) : papier et échelle annoncés avant l\'export', () => {
  const zone = { estMin: 0, estMax: 59, nordMin: 0, nordMax: 91 };
  it('tout auto : A4, échelle la plus détaillée qui tient', () => {
    expect(feuillePrevue(zone, {})).toEqual({ format: 'a4', orientation: 'paysage', echelle: 1000, depasse: false });
  });
  it('échelle choisie : la plus petite feuille où le plan tient', () => {
    expect(feuillePrevue(zone, { echelleImposee: 500 }).format).toBe('a3');
  });
  it('papier choisi : l\'échelle qui tient sur ce papier', () => {
    expect(feuillePrevue(zone, { papier: 'a3' }).echelle).toBe(500);
  });
  it('sans zone : rien', () => {
    expect(feuillePrevue(null, {})).toBeNull();
  });
});
