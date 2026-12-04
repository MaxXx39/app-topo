// Poses des modèles réalistes à montrer sur des planches (demande du 04.12) : benne levée, bras de pelle déplié, tourelle
// tournée comme sur le plan. Numérotées à partir de 401. `bloc` = le bloc de la bibliothèque, `options` = ses réglages 3D.
import * as THREE from 'three';
import { MODELES_REALISTES } from './index.js';

const modele = (cle) => MODELES_REALISTES.find((m) => m.cle === cle);
const pose = (cle, bloc, nom, options, machine) => ({ cle: `pose:${cle}`, bloc, nom, categorie: 'Poses 3D', options, machine, creer: (o = {}) => modele(bloc).creer({ ...o, ...options }) });

/** Une pelle de 20 t, bras déplié et tourelle à 90°, qui charge un camion benne garé devant ses chenilles. */
function chargement() {
  const g = new THREE.Group();
  const pelle = modele('base:Pelle Chenille 20T').creer({ brasDeplie: true, tourelle: 90 });
  const camion = modele('base:Camion Benne Vide').creer({});
  camion.position.set(6.6, 0, -1.2); // le camion est le long de la pelle, sa benne sous le godet
  g.add(pelle, camion);
  return g;
}

export const POSES_PLANCHES = [
  pose('camion-benne-levee', 'base:Camion Benne Vide', 'Camion benne · benne levée', { benneLevee: true }, 'Coche « Benne levée » : benne à 48° (À VALIDER), porte arrière pendante, vérin sorti'),
  pose('dumper-benne-levee', 'base:Dumper Vide', 'Dumper · benne levée', { benneLevee: true }, 'Coche « Benne levée » : la benne bascule vers l\'avant'),
  pose('dumper-chenille-benne-levee', 'base:Dumper Chenille', 'Dumper sur chenilles · benne levée', { benneLevee: true }, 'Coche « Benne levée » : la benne bascule vers l\'arrière'),
  pose('tracteur-benne-levee', 'base:Tracteur + benne', 'Tracteur + benne · benne levée', { benneLevee: true }, 'Coche « Benne levée » : la caisse bascule vers l\'arrière, porte pendante'),
  pose('fourgon-benne-levee', 'base:Fourgon benne', 'Fourgon benne · benne levée', { benneLevee: true }, 'Coche « Benne levée » : benne basculée vers l\'arrière, ridelle pendante'),
  pose('pelle20-bras', 'base:Pelle Chenille 20T', 'Pelle 20 t · bras déplié', { brasDeplie: true }, 'Coche « Bras déplié » : flèche levée, balancier tendu, godet refermé (comme pour charger un camion)'),
  pose('pelle20-tourelle', 'base:Pelle Chenille 20T', 'Pelle 20 t · tourelle à 60° + bras déplié', { brasDeplie: true, tourelle: 60 }, 'La tourelle suit la « Rotation de la tourelle » tapée sur le plan'),
  pose('pelle-pneu-bras', 'base:Pelle Pneu', 'Pelle sur pneus · tourelle à −45° + bras déplié', { brasDeplie: true, tourelle: -45 }, 'Tourelle du plan + coche « Bras déplié »'),
  pose('pelle5-bras', 'base:Pelle Chenille 5t', 'Pelle 5 t · tourelle à 45° + bras déplié', { brasDeplie: true, tourelle: 45 }, 'Tourelle du plan + coche « Bras déplié »'),
  pose('manuscop-tourelle', 'base:Manuscop (télescopique rotatif)', 'Manuscop · tourelle à 90°', { tourelle: 90 }, 'La tourelle suit la rotation tapée sur le plan'),
  pose('grue-mobile-tourelle', 'grue:mobile', 'Grue mobile · tourelle à 45°', { tourelle: 45 }, 'La tourelle suit la rotation tapée sur le plan'),
  pose('pompe-tourelle', 'dyn:pompe', 'Pompe à béton · mât à 30°', { tourelle: 30 }, 'Le mât suit la « Rotation du mât » tapée sur le plan'),
  pose('toupie-goulotte', 'base:Camion toupie (goulotte dépliée)', 'Camion toupie · goulotte à 30°', { tourelle: 30 }, 'La goulotte suit la rotation tapée sur le plan'),
  { cle: 'pose:chargement', nom: 'Pelle qui charge un camion', categorie: 'Poses 3D', machine: 'Pelle 20 t, tourelle à 90° et bras déplié, au-dessus de la benne d\'un camion', creer: chargement },
];
