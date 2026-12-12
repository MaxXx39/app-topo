// Export d'une liste de points (Projet › bouton « Exporter » de chaque liste, 0.79.0) :
// - TXT : une ligne par point « nom, Est, Nord, altitude », séparés par des tabulations, sans
//   en-tête (se relit dans l'appli et dans Mensura) ;
// - CSV : point-virgule (réglage suisse d'Excel), avec en-tête et toutes les infos connues du point
//   (rôle dans le levé, date et heure, précisions, qualité RTK, satellites, HDOP, PDOP, âge des
//   corrections, inclinaison) ;
// - DXF : les points (avec altitude en Z), leurs noms et leurs altitudes (voir export/dxf.js).
// Coordonnées MN95, m, 3 décimales.
import { formaterNombre } from '../topo/format.js';
import { genererDxf } from './dxf.js';
import { coteDuPoint } from '../topo/chantier.js';

export const FORMATS_POINTS = [
  ['txt', 'TXT', 'nom, Est, Nord, altitude'],
  ['csv', 'CSV', 'toutes les infos (Excel)'],
  ['dxf', 'DXF', 'points, noms, altitudes'],
  ['pdf', 'PDF', 'tableau avec toutes les infos'],
];

// Titres des colonnes des infos complètes (CSV et PDF), dans l'ordre.
export const TITRES_INFOS = ['Nom', 'Est (m)', 'Nord (m)', 'Altitude (m)', 'Rôle', 'Date', 'Heure', 'Précision H (m)', 'Précision V (m)', 'Qualité', 'Satellites', 'HDOP', 'PDOP', 'Âge corrections (s)', 'Inclinaison (°)'];

// Levé chantier (0.175.0) : colonnes en plus quand un point porte des attributs (point.chantier).
export const TITRES_CHANTIER = ['Libellé', 'Type', 'Nature', 'Forme', 'Ø (mm)', 'Ø int. (mm)', 'Altitude levée (m)', 'FE (m)', 'FE chambre (m)', 'Profondeur (m)', 'Matériau', 'Nombre', 'Largeur', 'Côté', 'Remarque', 'Autres listes'];

// 0.492.0 (n° 162) : nom complet du type (« Chambre » pour « CH »), à côté de l'abréviation. Les points levés avant
// la 0.492.0 ne le gardent pas : main.js donne alors la fonction qui le lit dans la bibliothèque des types.
let nomDuType = () => '';
export function nommerTypesAvec(fonction) {
  nomDuType = (abreviation) => fonction(abreviation) ?? '';
}
export { decrireTypesAvec, typeDuLibelle } from './types-points.js';

/** Vrai si un des points est un point du Levé chantier. */
export const avecChantier = (points) => points.some((p) => p.chantier);

/** 0.501.0 (n° 174) : valeurs des listes ajoutées par l'entreprise, en un texte : « État : bon ; Pose : neuve ». */
export const texteAutresListes = (c) => Object.entries(c?.autres ?? {}).map(([titre, valeur]) => `${titre} : ${valeur}`).join(' ; ');

/** Attributs d'un point du Levé chantier, en texte, dans l'ordre de TITRES_CHANTIER. */
export function infosChantier(p) {
  const c = p.chantier ?? {};
  return [c.libelle ?? '', c.libelleNom || (c.libelle ? nomDuType(c.libelle) : ''), c.nature ?? '', c.forme === 'rect' ? '3 coins' : c.forme === 'ronde' ? '1 point' : '', c.diametre ?? '', c.diametreInterieur ?? '', nombre(c.altitudeLevee), nombre(c.filEau), nombre(c.radier), nombre(c.profondeur, 2), c.materiau ?? '', c.nombre ?? '', c.largeur ?? '', coteDuPoint(c), c.remarque ?? '', texteAutresListes(c)];
}

// Annotations (0.180.0) : colonnes propres quand un point est une annotation (point.annotation) : prise (loupe, GNSS, GPS
// tablette), précision, date et heure de la prise, remarques (séparées par « | »).
export const TITRES_ANNOTATION = ['Nom', 'Est (m)', 'Nord (m)', 'Altitude (m)', 'Date', 'Heure', 'Prise', 'Précision (m)', 'Remarques'];
const PRISES = { loupe: 'loupe', gnss: 'GNSS', tablette: 'GPS tablette' };

/** Vrai si un des points est une annotation. */
export const avecAnnotation = (points) => points.some((p) => p.annotation);

/** Infos d'une annotation, en texte, dans l'ordre de TITRES_ANNOTATION. */
export function infosAnnotation(p) {
  const a = p.annotation ?? {};
  const le = a.le ? new Date(a.le) : null;
  return [
    p.nom, formaterNombre(p.est), formaterNombre(p.nord), p.altitude == null ? '' : formaterNombre(p.altitude),
    le ? le.toLocaleDateString('fr-CH') : '', le ? le.toLocaleTimeString('fr-CH') : '',
    PRISES[a.source] ?? '', nombre(a.precision), (a.remarques ?? []).join(' | '),
  ];
}

// Qualité de la position (message GGA du récepteur) : 4 = RTK fixe, 5 = RTK flottant…
const QUALITES = { 1: 'autonome', 2: 'DGPS', 4: 'RTK fixe', 5: 'RTK flottant' };

const nombre = (valeur, decimales = 3) => {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur)) return '';
  const texte = valeur.toFixed(decimales);
  return /^-0\.0+$/.test(texte) ? texte.slice(1) : texte; // jamais « -0.000 »
};

/** Texte TXT : « nom<tab>Est<tab>Nord<tab>altitude » (altitude vide si inconnue). */
export function txtPoints(points) {
  return points.map((p) => [p.nom, formaterNombre(p.est), formaterNombre(p.nord), p.altitude == null ? '' : formaterNombre(p.altitude)].join('\t')).join('\r\n') + '\r\n';
}

/** Un champ CSV : entre guillemets s'il contient un point-virgule, un guillemet ou un retour à la ligne. */
function champ(valeur) {
  const texte = String(valeur ?? '');
  return /[;"\r\n]/.test(texte) ? `"${texte.replaceAll('"', '""')}"` : texte;
}

// 0.502.0 (n° 176) : qui a levé le point et avec quel appareil, en fin de tableau (CSV et PDF des points).
export const TITRES_QUI = ['Utilisateur', 'Appareil'];
/** Utilisateur et appareil d'un point, en texte, dans l'ordre de TITRES_QUI (vide si le point ne les garde pas). */
export function infosQui(p) {
  return [p.utilisateur ?? p.gnss?.utilisateur ?? '', p.gnss?.appareil ?? p.creePar ?? p.appareil ?? ''];
}

/** Toutes les infos d'un point, en texte, dans l'ordre de TITRES_INFOS (CSV et PDF). */
export function infosDuPoint(p, roles = new Map()) {
  const g = p.gnss ?? {};
  const pris = g.prisLe ? new Date(g.prisLe) : null;
  return [
    p.nom,
    formaterNombre(p.est),
    formaterNombre(p.nord),
    p.altitude == null ? '' : formaterNombre(p.altitude),
    roles.get(p.nom) ?? '',
    pris ? pris.toLocaleDateString('fr-CH') : '',
    pris ? pris.toLocaleTimeString('fr-CH') : '',
    nombre(g.precisionH),
    nombre(g.precisionV),
    QUALITES[g.qualite] ?? (g.qualite ?? ''),
    g.nbSatellites ?? '',
    nombre(g.hdop, 1),
    nombre(g.pdop, 1), // 0.220.0 : lu dans le message GSA du récepteur (vide si le récepteur ne l'envoie pas)
    nombre(g.ageCorrections, 1),
    nombre(g.inclinaison, 1),
  ];
}

/**
 * Texte CSV avec toutes les infos. roles : Map nom -> rôle (« contour », « ligne L-HT-1 »,
 * « point isolé »), facultatif. Date et heure de la prise (heure de Suisse, sur l'appareil).
 */
export function csvPoints(points, roles = new Map()) {
  if (avecAnnotation(points)) return [TITRES_ANNOTATION, ...points.map(infosAnnotation)].map((ligne) => ligne.map(champ).join(';')).join('\r\n') + '\r\n';
  const chantier = avecChantier(points);
  const lignes = [[...TITRES_INFOS, ...(chantier ? TITRES_CHANTIER : []), ...TITRES_QUI], ...points.map((p) => [...infosDuPoint(p, roles), ...(chantier ? infosChantier(p) : []), ...infosQui(p)])];
  return lignes.map((ligne) => ligne.map(champ).join(';')).join('\r\n') + '\r\n';
}

/** Texte DXF des points (calques POINTS, NOMS, ALTITUDES). */
export function dxfPoints(points, chantier = null) {
  return genererDxf({ points, chantier });
}

/** Fichier de la liste dans ce format : { blob, extension }. */
export function fichierPoints(points, format, roles, chantier = null) {
  if (format === 'csv') return { blob: new Blob(['﻿' + csvPoints(points, roles)], { type: 'text/csv;charset=utf-8' }), extension: 'csv' };
  if (format === 'dxf') return { blob: new Blob([dxfPoints(points, chantier)], { type: 'application/dxf' }), extension: 'dxf' };
  return { blob: new Blob([txtPoints(points)], { type: 'text/plain;charset=utf-8' }), extension: 'txt' };
}
