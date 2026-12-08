// Tout dans UN SEUL fichier (0.403.0, demande n° 39, décision d20) : plusieurs morceaux déjà fabriqués sont réunis.
// - DXF : les calques et les entités de plusieurs DXF R12, un préfixe par élément (« LV-STOCK_20.05-POINTS ») ;
// - CSV : les listes de points dans un seul tableau avec une colonne « Liste », puis les autres tableaux à la suite ;
// - PDF : les pages de plusieurs PDF les unes après les autres (pdf-lib, chargé seulement à ce moment) ;
// - image (0.404.0) : plusieurs PNG l'une sous l'autre.
import { ecrireDxf } from './dxf.js';
import { nomsDeCalques } from './dxf-recale.js';
import { entitesDeDxf } from './pack-dxf.js';
import { csvPoints } from './points.js';

/** Calques d'un texte DXF : [{ nom, couleur }] (table LAYER). */
export function calquesDeDxf(texte) {
  const lignes = texte.split(/\r?\n/).map((l) => l.trim());
  const calques = [];
  for (let i = 0; i < lignes.length - 1; i += 2) {
    if (lignes[i] !== '0' || lignes[i + 1] !== 'LAYER') continue;
    let nom = null;
    let couleur = 7;
    for (let k = i + 2; k < lignes.length - 1 && lignes[k] !== '0'; k += 2) {
      if (lignes[k] === '2') nom = lignes[k + 1];
      if (lignes[k] === '62') couleur = Math.abs(Number(lignes[k + 1])) || 7;
    }
    if (nom) calques.push({ nom, couleur });
  }
  return calques;
}

/**
 * Blocs d'un texte DXF R12 (section BLOCKS) : Map nom → lignes de « 0 BLOCK » à « 0 ENDBLK » compris (0.466.0).
 * Sans eux, les INSERT (grues, symboles des plans de chantier) renvoient à un bloc inconnu et AutoCAD refuse le fichier.
 * Les blocs spéciaux (« *MODEL_SPACE »…) et les fichiers plus récents que R12 sont laissés de côté.
 */
export function blocsDeDxf(texte) {
  const blocs = new Map();
  const lignes = texte.split(/\r?\n/).map((l) => l.trim());
  const version = lignes[lignes.indexOf('$ACADVER') + 2];
  if (version && version !== 'AC1009') return blocs;
  const debut = lignes.indexOf('BLOCKS');
  if (debut < 1 || lignes[debut - 1] !== '2') return blocs;
  let bloc = null;
  for (let i = debut + 1; i < lignes.length - 1; i += 2) {
    const [code, valeur] = [lignes[i], lignes[i + 1]];
    if (code === '0' && valeur === 'ENDSEC') break;
    if (code === '0' && valeur === 'BLOCK') bloc = { nom: null, paires: [] };
    if (!bloc) continue;
    if (code === '2' && bloc.nom === null) bloc.nom = valeur;
    bloc.paires.push(code, valeur);
    if (code === '0' && valeur === 'ENDBLK') {
      // le calque de « ENDBLK » (code 8) suit
      if (lignes[i + 2] === '8') bloc.paires.push('8', lignes[i + 3]);
      if (bloc.nom && !bloc.nom.startsWith('*')) blocs.set(bloc.nom, bloc.paires);
      bloc = null;
    }
  }
  return blocs;
}

/**
 * Un seul DXF R12 à partir de morceaux [{ texte, prefixe (facultatif), sans (calques à laisser de côté) }].
 * Avec un préfixe, chaque calque du morceau devient « PREFIXE-CALQUE » (noms R12 de 31 caractères au plus, jamais deux
 * fois le même). Les entités suivent leur calque. Renvoie le texte du DXF.
 */
export function fusionnerDxf(morceaux) {
  let calques = new Map();
  const entites = [];
  const pris = new Set();
  const blocs = new Map(); // 0.466.0 : nom → lignes (un même nom n'est écrit qu'une fois)
  for (const { texte, prefixe = '', sans = [] } of morceaux) {
    if (!texte) continue;
    for (const [nom, paires] of blocsDeDxf(texte)) if (!blocs.has(nom)) blocs.set(nom, paires);
    const propres = calquesDeDxf(texte).filter((c) => !sans.includes(c.nom));
    // Noms nouveaux, sans doublon avec ceux des morceaux d'avant.
    const voulus = propres.map((c) => (prefixe ? `${prefixe}-${c.nom}` : c.nom));
    const noms = nomsDeCalques([...pris].map((nom) => ({ nom })).concat(voulus.map((nom) => ({ nom })))).slice(pris.size);
    const renomme = new Map();
    propres.forEach((c, i) => {
      // Sans préfixe, un calque déjà présent (ex. CONTOURS dans deux morceaux) est gardé tel quel : un seul calque.
      const nom = !prefixe && calques.has(c.nom) ? c.nom : noms[i];
      renomme.set(c.nom, nom);
      if (!calques.has(nom)) calques.set(nom, c.couleur);
      pris.add(nom.toUpperCase());
    });
    // Entités une à une (chacune commence par le code 0) : celles d'un calque laissé de côté partent (sommets compris).
    const lignes = entitesDeDxf(texte).map((l) => l.trim());
    let entite = null;
    const finir = () => {
      if (entite && !entite.sans) entites.push(entite.paires);
    };
    for (let i = 0; i < lignes.length - 1; i += 2) {
      const [code, valeur] = [lignes[i], lignes[i + 1]];
      if (code === '0') {
        finir();
        entite = { paires: [], sans: false };
      }
      if (!entite) continue;
      if (code === '8') {
        if (sans.includes(valeur)) entite.sans = true;
        const nom = renomme.get(valeur) ?? valeur;
        if (!entite.sans && !calques.has(nom)) calques.set(nom, 7);
        entite.paires.push(code, nom);
      } else entite.paires.push(code, valeur);
    }
    finir();
  }
  // Les entités des blocs sont sur le calque 0 : il doit être dans la table.
  if (blocs.size && !calques.has('0')) calques = new Map([['0', 7], ...calques]);
  return ecrireDxf(calques, entites, [...blocs.values()]);
}

/** Un champ CSV (point-virgule, comme les autres exports). */
const champ = (valeur) => {
  const texte = String(valeur ?? '');
  return /[;"\r\n]/.test(texte) ? `"${texte.replaceAll('"', '""')}"` : texte;
};

/**
 * Listes de points dans un seul tableau, avec la colonne « Liste » devant (décision d20). Des listes aux colonnes
 * différentes (Levé chantier, annotations) font chacune leur tableau, l'un sous l'autre. listes : [{ nom, points, roles }].
 */
export function csvListesReunies(listes) {
  const tableaux = new Map(); // en-tête → lignes
  for (const { nom, points, roles } of listes) {
    if (!points?.length) continue;
    const [entete, ...lignes] = csvPoints(points, roles).replace(/\r\n$/, '').split('\r\n');
    const cle = `Liste;${entete}`;
    if (!tableaux.has(cle)) tableaux.set(cle, []);
    tableaux.get(cle).push(...lignes.map((l) => `${champ(nom)};${l}`));
  }
  return [...tableaux].map(([entete, lignes]) => `${[entete, ...lignes].join('\r\n')}\r\n`).join('\r\n');
}

/** Plusieurs tableaux CSV dans un seul fichier : un seul = tel quel ; sinon chacun sous son titre, une ligne vide entre. */
export function assemblerCsv(sections) {
  const pleines = sections.filter((s) => s.texte?.trim());
  if (pleines.length <= 1) return pleines[0]?.texte ?? '';
  return pleines.map((s) => `${champ(s.titre)}\r\n${s.texte.replace(/(\r\n)+$/, '')}\r\n`).join('\r\n');
}

/** Un seul PDF avec les pages de tous les PDF donnés (Blob ou octets), dans l'ordre. Renvoie un Blob. */
export async function fusionnerPdf(morceaux) {
  const pleins = morceaux.filter(Boolean);
  if (pleins.length === 1 && pleins[0] instanceof Blob) return pleins[0];
  const { PDFDocument } = await import('pdf-lib');
  const final = await PDFDocument.create();
  for (const morceau of pleins) {
    const octets = morceau instanceof Blob ? await morceau.arrayBuffer() : morceau;
    const source = await PDFDocument.load(octets);
    const pages = await final.copyPages(source, source.getPageIndices());
    for (const page of pages) final.addPage(page);
  }
  return new Blob([await final.save()], { type: 'application/pdf' });
}

/**
 * Une seule image PNG à partir de plusieurs (0.404.0, format Image) : l'une sous l'autre, fond blanc, 40 pixels entre
 * deux, centrées sur la plus large. Une seule image = telle quelle. images : Blob PNG. Renvoie un Blob PNG.
 */
export async function empilerImages(images) {
  if (images.length === 1) return images[0];
  const ECART = 40;
  const dessins = await Promise.all(images.map((blob) => createImageBitmap(blob)));
  const largeur = Math.max(...dessins.map((d) => d.width));
  const hauteur = dessins.reduce((h, d) => h + d.height, 0) + ECART * (dessins.length - 1);
  const toile = document.createElement('canvas');
  [toile.width, toile.height] = [largeur, hauteur];
  const ctx = toile.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, largeur, hauteur);
  let y = 0;
  for (const d of dessins) {
    ctx.drawImage(d, Math.round((largeur - d.width) / 2), y);
    y += d.height + ECART;
  }
  return new Promise((resoudre, refuser) => toile.toBlob((blob) => (blob ? resoudre(blob) : refuser(new Error('Image trop grande pour cet appareil.'))), 'image/png'));
}

/** Codes DXF des X (10 à 18) et des Y (20 à 28) d'un point. */
const estCodeX = (code) => code >= 10 && code <= 18;
const estCodeY = (code) => code >= 20 && code <= 28;

/** Étendue des entités d'un DXF (m) : { minX, maxX, minY, maxY }, ou null s'il n'y a aucun point. */
export function etendueDxf(texte) {
  const lignes = entitesDeDxf(texte).map((l) => l.trim());
  const e = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  let type = '';
  for (let i = 0; i < lignes.length - 1; i += 2) {
    const code = Number(lignes[i]);
    if (code === 0) type = lignes[i + 1];
    const valeur = Number(lignes[i + 1]);
    // Le point d'en-tête d'une POLYLINE (toujours 0, 0) n'est pas un vrai point : ses sommets (VERTEX) le sont.
    if (!Number.isFinite(valeur) || type === 'POLYLINE') continue;
    if (estCodeX(code)) [e.minX, e.maxX] = [Math.min(e.minX, valeur), Math.max(e.maxX, valeur)];
    else if (estCodeY(code)) [e.minY, e.maxY] = [Math.min(e.minY, valeur), Math.max(e.maxY, valeur)];
  }
  return Number.isFinite(e.minX) && Number.isFinite(e.minY) ? e : null;
}

/** Le même DXF déplacé de dx, dy (m) : tous les X et Y des entités (Z inchangé). */
export function deplacerDxf(texte, dx, dy) {
  const fin = texte.includes('\r\n') ? '\r\n' : '\n';
  const lignes = texte.split(/\r?\n/);
  const debut = lignes.indexOf('ENTITIES');
  if (debut < 0) return texte;
  // Les paires (code, valeur) commencent au « 0 » de chaque entité, juste après ENTITIES.
  let type = '';
  for (let i = debut + 1; i < lignes.length - 1 && lignes[i + 1] !== 'ENDSEC'; i += 2) {
    const code = Number(lignes[i].trim());
    if (code === 0) type = lignes[i + 1].trim();
    const valeur = Number(lignes[i + 1].trim());
    if (!Number.isFinite(valeur) || type === 'POLYLINE') continue; // en-tête de POLYLINE : reste à 0, 0
    if (estCodeX(code)) lignes[i + 1] = (valeur + dx).toFixed(4);
    else if (estCodeY(code)) lignes[i + 1] = (valeur + dy).toFixed(4);
  }
  return lignes.join(fin);
}

/**
 * Coupes (dessinées à plat près de 0,0) posées à droite du dessin en MN95 (0.404.0, demande du 03.12) : 20 m à droite
 * de son bord, le haut des coupes au niveau de son haut. Renvoie le texte DXF des coupes déplacé (ou tel quel).
 */
export function coupesACote(texteCoupes, textesMN95) {
  const etendues = textesMN95.map(etendueDxf).filter(Boolean);
  const coupes = etendueDxf(texteCoupes);
  if (!etendues.length || !coupes) return texteCoupes;
  const maxX = Math.max(...etendues.map((e) => e.maxX));
  const maxY = Math.max(...etendues.map((e) => e.maxY));
  return deplacerDxf(texteCoupes, maxX + 20 - coupes.minX, maxY - coupes.maxY);
}
