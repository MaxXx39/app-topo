// Modèles « réalistes » qui ne sont pas des blocs de la bibliothèque (demande du 04.12) : zones par aspect de sol, tas de
// stock par matériau, lignes (clôtures, barrières, parois…). Chaque entrée : { cle, nom, categorie, machine, creer() } et,
// pour le 2D des planches : contour (zone, tas) + couleur, ou ligne (clé du style de ligne) + points.
import { ASPECTS_SOL } from './sols.js';
import { creerZoneSol, creerTas } from './sols-formes.js';
import { MATERIAUX_TAS, STYLES_LIGNE } from '../../topo/plan-chantier.js';
import { LIGNES_REALISTES } from './lignes-realistes.js';

const ZONE = [[-6, -4], [6, -4], [6, 1], [2.5, 4], [-6, 4]];
const TAS = [[-6, -4], [5, -4.5], [6.5, 0], [4, 4.5], [-5, 4]];
const EP = { beton: 'dalle de 20 cm, joints sciés tous les 5 m', enrobe: 'couche de 8 cm', gravier: 'couche de 10 cm', grave: 'couche de 15 cm', concasse: 'couche de 15 cm', sable: 'couche de 12 cm', terre: 'couche de 20 cm', remblai: 'couche de 20 cm', gazon: 'herbe rase', blocs: 'enrochement' };

export const ZONES_REALISTES = ASPECTS_SOL.map((a) => ({ cle: `zone:${a.cle}`, nom: `Zone « ${a.nom} »`, categorie: 'Zones', machine: `Zone d'aspect ${a.nom.toLowerCase()} : ${EP[a.cle]} (exemple de 12 × 8 m)`, contour: ZONE, couleur: a.couleur, creer: () => creerZoneSol(ZONE, { aspect: a.cle }) }));
export const TAS_REALISTES = MATERIAUX_TAS.map((m) => ({ cle: `tas:${m.cle}`, nom: `Tas « ${m.nom} »`, categorie: 'Stocks', machine: `Tas de ${m.nom.toLowerCase()} : hauteur 3 m, talus 1/1 (exemple de 12 × 8,5 m)`, contour: TAS, couleur: m.couleur, creer: () => creerTas(TAS, { materiau: m.cle, tasH: 3, tasTalus: 1 }) }));

const LIGNE = [[-7, -1.5], [3, -1.5], [7, 2]];
const DETAIL = {
  cloture: 'panneaux Heras de 3,50 × 2,00 m sur plots béton', heras: 'panneaux de 3,50 × 2,00 m, plots béton de 70 cm, colliers', filet: 'filet de balisage de 1,00 m sur piquets tous les 2,50 m',
  lattes: 'barrières de 2,00 m bout à bout, lattes à 1,00 m', gba: 'éléments de 4,00 m, profil New Jersey 60 × 81 cm', echafaudage: 'travées de 2,50 × 0,90 m, 3 étages de 2,00 m',
  palplanches: 'profils en U de 60 cm, 3 m visibles', berlinoise: 'poteaux H de 24 cm tous les 2,00 m, madriers de 8 × 20 cm, 3 m', pieux: 'pieux de 80 cm tous les 60 cm, 3 m visibles',
  haie: 'largeur 1,00 m, hauteur 1,50 m', pieton: 'bande verte de 1,20 m, pictogramme tous les 5 m', flecheSimple: 'trait de 12 cm, flèche tous les 6 m', flecheDouble: 'trait de 12 cm, flèche double tous les 6 m',
  signalisation: 'tirets de 1,50 m, largeur 15 cm', libre: 'trait de 8 cm', conduite: 'tuyau PE de 16 cm sur cales en bois',
  rail: 'voie normale 1,435 m, rails 60 E2, traverses béton 2,60 m tous les 60 cm, ballast 30 cm, talus 3/2',
};
const AUTRES_RESEAUX = ['elec', 'gaz', 'eu', 'ec', 'swisscom']; // même modèle que « Eau », à la couleur et au nom du réseau : une seule planche
export const LIGNES_PLANCHES = STYLES_LIGNE.filter((s) => LIGNES_REALISTES[s.cle] && !AUTRES_RESEAUX.includes(s.cle)).map((s) => ({ cle: `ligne:${s.cle}`, nom: `Ligne « ${s.nom.replace(/\s+[<>].*$/, '')} »`, categorie: 'Lignes', machine: DETAIL[s.cle] ?? 'réseau enterré repéré au sol : trait de peinture, piquets à plaquette tous les 8 m', ligne: s.cle, points: LIGNE, vue2D: 'dessus', creer: () => LIGNES_REALISTES[s.cle](LIGNE, {}) }));

export const HORS_BIBLIOTHEQUE = [...ZONES_REALISTES, ...TAS_REALISTES, ...LIGNES_PLANCHES];
