// Modèles 3D « réalistes » des blocs de Plans de chantier (0.385.0, demande du 03.12) : un fichier par bloc dans modeles/.
// Chaque modèle : { cle (clé du symbole de la bibliothèque), machine (la vraie machine copiée, écrite sur la planche),
// vue2D ('dessus' par défaut, 'face' pour les panneaux dessinés de face), creer({ couleur }) → THREE.Group }.
// plan2D (choix de l'utilisateur le 03.12) : 'bloc' = on garde son 2D, 'nouveau' = le 2D en traits tiré du 3D, 'nouveau+texte' = le
// nouveau 2D avec le texte de son bloc, 'les-deux' = deux blocs identiques dans la bibliothèque,
// l'un avec son 2D, l'autre avec le nouveau (grue, décision du 03.12). Jamais le 2D « en image ».
// PAS ENCORE BRANCHÉ dans l'appli : à valider d'abord sur les planches (outils-dev/planches-realistes).
import arbreFeuillu from './modeles/arbre-feuillu.js';
import barriereLattes from './modeles/barriere-lattes.js';
import signalChantier, { variantes as signaux } from './modeles/signal.js';
import ouvrier, { variantes as ouvriers } from './modeles/ouvrier.js';
import baseVieEtage from './modeles/base-vie-etage.js';
import baseVieBureau, { variantes as conteneurs } from './modeles/base-vie-bureau.js';
import benneBeton from './modeles/benne-beton.js';
import benneDechets, { variantes as bennes } from './modeles/benne-dechets.js';
import bobineCable from './modeles/bobine-cable.js';
import camionBenne, { variantes as camionsBenne } from './modeles/camion-benne.js';
import camionCiterne, { variantes as camionsCiterne } from './modeles/camion-citerne.js';
import camionToupie, { variantes as toupies } from './modeles/camion-toupie.js';
import chargeuse from './modeles/chargeuse.js';
import compacteurPneus from './modeles/compacteur-pneus.js';
import compacteur2t from './modeles/compacteur-2t.js';
import compacteurMonocylindre from './modeles/compacteur-monocylindre.js';
import compacteurTandem, { variantes as compacteurs } from './modeles/compacteur-tandem.js';
import cone from './modeles/cone.js';
import dumperChenille from './modeles/dumper-chenille.js';
import dumper, { variantes as dumpers } from './modeles/dumper.js';
import elevateurCiseaux from './modeles/elevateur-ciseaux.js';
import compresseur from './modeles/compresseur.js';
import betonniere from './modeles/betonniere.js';
import feuChantier from './modeles/feu-chantier.js';
import finisseur, { variantes as finisseurs } from './modeles/finisseur.js';
import fourgonBenne from './modeles/fourgon-benne.js';
import grueTour, { variantes as gruesTour } from './modeles/grue-tour.js';
import stockage, { variantes as stockages } from './modeles/stockage.js';
import installation, { variantes as installations } from './modeles/installations.js';
import baseVieDivers, { variantes as baseVieDiversAutres } from './modeles/base-vie-divers.js';
import arbre2, { variantes as arbres } from './modeles/arbres.js';
import grueAuto, { variantes as gruesAuto } from './modeles/grue-automontante.js';
import grueMobile from './modeles/grue-mobile.js';
import camionPompe from './modeles/camion-pompe.js';
import manuscop from './modeles/manuscop.js';
import matEclairage from './modeles/mat-eclairage.js';
import miniPelle5t from './modeles/mini-pelle-5t.js';
import nacelle, { variantes as nacelles } from './modeles/nacelle-articulee.js';
import niveleuse from './modeles/niveleuse.js';
import paletteParpaings from './modeles/palette-parpaings.js';
import pelle20t, { variantes as pelles } from './modeles/pelle-20t.js';
import raboteuse, { variantes as raboteuses } from './modeles/raboteuse.js';
import siloCiment from './modeles/silo-ciment.js';
import tracteurBenne from './modeles/tracteur-benne.js';
import voiture, { variantes as voitures } from './modeles/voiture.js';
import wc from './modeles/wc.js';

export const MODELES_REALISTES = [arbreFeuillu, barriereLattes, baseVieBureau, baseVieEtage, benneBeton, benneDechets, bobineCable, camionBenne, camionToupie, chargeuse, compacteurPneus, compacteurTandem, cone, dumper, feuChantier, fourgonBenne, grueTour, manuscop, matEclairage, miniPelle5t, paletteParpaings, pelle20t, siloCiment, voiture, wc,
  ...voitures, ...camionsBenne, ...dumpers, ...bennes, ...conteneurs, ...compacteurs, compacteurMonocylindre, compacteur2t, ...pelles, dumperChenille, niveleuse, finisseur, ...finisseurs, raboteuse, ...raboteuses, nacelle, ...nacelles, elevateurCiseaux, compresseur, betonniere, camionCiterne, ...camionsCiterne, ...toupies, tracteurBenne, signalChantier, ...signaux, ouvrier, ...ouvriers,
  stockage, ...stockages, installation, ...installations, baseVieDivers, ...baseVieDiversAutres, arbre2, ...arbres, ...gruesTour, grueAuto, ...gruesAuto, grueMobile, camionPompe,
]; // variantes d'un même modèle (lot 2)

/** Modèle réaliste d'une clé de symbole, ou null. */
export const modeleRealiste = (cle) => MODELES_REALISTES.find((m) => m.cle === cle) ?? null;
