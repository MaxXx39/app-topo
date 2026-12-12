// Point de départ de l'application : ce fichier construit la page et relie les écrans entre eux.
//
// Tout est rangé dans le "projet" ouvert (voir projet/projet.js), enregistré automatiquement
// sur l'appareil après chaque modification.
import { textesCalque } from './plan/survol-calques.js';
import { htmlFenetreCalques, messageCalqueTouche } from './plan/fenetre-calques.js';
import { causeRefusGnss, causeCourteRefusGnss } from './topo/cause-refus.js';
import { adresseParRelais } from './import/relais.js';
import { parcellesDesPlans, PREFIXE_POINT as PREFIXE_POINT_CADASTRE } from './topo/cadastre.js';
import { fusionnerPlans2d, fusionnerMaquettes, pointsCadastreEnPlus } from './topo/fusion-plans.js';
import './style.css';
import { lirePoints } from './topo/import-points.js';
import { lireLandXML, fusionnerSurfaces } from './topo/landxml.js';
import { creerSurfaceSwisstopo } from './import/zone-swisstopo.js';
import { creerCadastreAutour } from './import/zone-cadastre.js';
import { creerBatimentsAutour } from './import/zone-batiments.js';
import { dxf3dDesBatiments } from './topo/batiments.js';
import { batimentADemolir, demolirBatiment, remettreBatiments } from './topo/demolition.js';
import { lectureAndroidDisponible, lireParAndroid } from './android/pont.js';
import { lireDXF } from './topo/dxf-lecture.js';
import { texteDuDxf, lirePlanDxf, estEnMn95 } from './topo/dxf-plan.js';
import { bornesMaquette, couleurCalqueIfc } from './topo/ifc.js';
import { estPlanIfc, lireChoixCoupeIfc, enregistrerChoixCoupeIfc, niveauxDesIfc, altitudeCoupeIfc, planIfcCoupe, arrondiRecepteur, objetsIfcSurCoupe, objetsIfcLeLong, signatureIfc, objetIfcEn, maquettesPourCoupe } from './plan/coupe-ifc.js';
import { etiquettesDuProjet, couleurEtiquette, ajouterEtiquette, fixerEtiquette } from './topo/etiquettes-leve.js';
import { reglageEtiquettes, etiquettesAMontrer, clePoint, regleValide, pointsDuMemeType, ajouterAuGroupe, reglerEtiquette } from './topo/regles-etiquettes.js';
import { ouvrirFenetreEtiquettes } from './plan/fenetre-etiquettes.js';
import { nuageDriveRouge } from './topo/etat-drive.js';
import { dansAffaire, pastillesVisibles, affairesDe, aPlusieursAffaires, ajouterAffaire, modifierAffaire, retirerAffaire, affaireChoisie, definirAffaire, rangerNouveauxDansAffaire, definirPastilles, pastillesDe, fusionnerProjet, numeroDeLAffaire, cartoucheActif, elementsDesAffaires, retenirAffaire, lireAffaireRetenue, categoriesAffaires, enregistrerCategoriesAffaires, nettoyerCategories, PRINCIPALE } from './topo/affaires.js';
import { lireSousDossiers, enregistrerSousDossiers, ajouterSousDossierProjet, changerCouleurSousDossierProjet, retirerSousDossierProjet, estDossierDuProjet, COULEURS_CHOIX, nettoyerSousDossiers, sousDossiersUtilises, typesVersSousDossiers, basculerSousDossier, sousDossierChoisi, definirSousDossier, texteSur, retenirChoix, lireChoix, dansSousDossier, SANS_SOUS_DOSSIER, elementsRangeables, idsHorsSousDossier, estMontre, estDansSousDossier, definirFiltreApplications, suffixeDossiers, sousDossiersEffectifs } from './topo/sous-dossiers.js';
import { dxfDuPdf, lireEchelle, PREFIXE_PDF, precisionPdf } from './topo/pdf-dxf.js';
import { chargerPdfjs, ouvrirPdf, contenuDeLaPage, imageDeLaPage } from './import/pdf.js';
import { NETTETES, NETTETE_DEPART, facteurDeRendu, planImagePdf } from './topo/pdf-image.js';
import { formaterNombre } from './topo/format.js';
import { calculerSurface, surfaceImportee, cleTriangle, estImportee, estSurfaceFichier, origineSurface, nomNature, nouvelIdentifiant, NATURES_IMPORT, avecPrefixe, sansPrefixe, prefixeDuNom, nomDepartLeve, PREFIXE_SURFACE } from './topo/surface.js';
import { calculsAutomatiques, calculerVolume, nettoyerCalculs, nomDuCalcul, descriptionCalcul, nouveauVolume } from './volumes/calculs.js';
import { talusDePlateforme, PENTES_TALUS } from './topo/plateforme-talus.js';
import { tranchesDeTalus, texteDePente } from './topo/tranches-talus.js';
import { contourDeSurface, talusParCotes, surfaceAvecTalus, tranchesDesCotes, tronconsAImplanter, reglageComplet } from './topo/talus-cotes.js';
import { creerPlan } from './plan/plan.js';
import { creerEditeurSurfaces } from './surfaces/editeur.js';
import { creerEcranVolumes, texteBase } from './volumes/ecran.js';
import { preparerPhoto } from './photos/photo.js';
import { telecharger, enregistrer as enregistrerFichier } from './export/ecran.js';
import { definirMiseEnPage } from './export/feuille-commune.js';
import { demanderUtilisateur, demanderDemarrage, majTuileUtilisateur, abreviationActuelle, utilisateurActuel } from './navigation/choix-utilisateur.js';
import { dessineParRetenu } from './export/cartouche.js';
import { creerOutilsConstruction } from './plan/outils-construction.js';
import { versEcran as versEcranVue } from './plan/vue.js';
import { ouvrirMiseEnPage } from './export/fenetre-mise-en-page.js';
import { reglagesMiseEnPage } from './topo/mise-en-page.js';
import { ouvrirFenetreExport } from './export/fenetre-export.js';
import { reglerContexteMail } from './export/partager.js';
import { ouvrirFenetreExporter } from './export/fenetre-exporter.js';
import { FORMATS_POINTS, fichierPoints, nommerTypesAvec, decrireTypesAvec } from './export/points.js';
import { creerEcranProjet, blocPartage, projetsReunis, projetsPermis } from './projet/ecran.js';
import { ouvrirCarteProjets } from './projet/carte.js';
import { creerEcranImport } from './import/ecran.js';
import { creerFenetreCoupes } from './coupes/fenetre.js';
import { creerFenetre3d, webglDisponible } from './vue3d/fenetre.js';
import { lignesDesPlans } from './topo/drapage.js';
import { creerEcranMesures } from './mesures/ecran.js';
import { creerEcranDessin } from './dessin/ecran.js';
import { creerEcranTalusSurface } from './dessin/talus-surface.js';
import { gisement, directionTournee, passerParSommet, altitudeProchainSommet, altitudeSelonChoix, pointSelonGisement, rectangle, airePolygone, longueursCotes, estFerme, altitudesDuDessin, nomDessin, pointsDuDessin, cotesDuDessin, coteSousLeDoigt, surfaceDuDessin } from './topo/dessin.js';
import { creerModuleExport } from './export/module.js';
import { calculerMesure } from './topo/mesure.js';
import { NOM_TYPE, valeurPrincipale } from './mesures/valeurs.js';
import { profilSurface, decalerProfil } from './topo/coupe.js';
import { vueDuGuidage } from './leve/lame-ecran.js';
import { guidageLame, TOLERANCES_LAME, pointDeProfil, bordsDeLaLame, sensCoupeLame, pointsGuidageLame, coupeEntre, coupeMilieuLame, avantDeLaLame, classeEcartLame, ecartAUneLigne } from './topo/lame.js';
import { echapper } from './outils/echapper.js';
import {
  creerProjet,
  ajouterLeve,
  leveActif,
  dupliquerProjet,
  ecrireFichierProjet,
  lireFichierProjet,
  completerProjet,
  prefixerNoms,
  resumerProjet,
  titreProjet,
  nomAutomatique,
  sousTitreProjet,
  nomDeFichierProjet,
} from './projet/projet.js';
import * as stockage from './projet/stockage.js';
import { contenuDuTransfert, transfererVersProjet, phraseDuTransfert } from './topo/transfert.js';
import { creerPartage } from './partage/partage.js';
import * as historique from './projet/historique.js';
import { archiver, restaurer, supprimerArchive, archiverLevee } from './projet/archives.js';
import { lireJournal, ecrireJournal, noter, aUnControleRecent } from './recap/journal.js';
import { appareil as appareilDuJournal } from './partage/memoire.js';
import { memeUtilisateur, nomComplet } from './topo/utilisateurs.js';
import { lireNomsMateriel } from './materiel/noms-tablette.js';
import { ouvrirMateriel as ouvrirPageMateriel } from './materiel/appli.js';
import { ouvrirCalage as ouvrirPageCalage } from './calage/appli.js';
import { ouvrirComparateur as ouvrirPageComparateur } from './comparateur/appli.js';
import { ouvrirPlansChantier as ouvrirPagePlansChantier } from './plans-chantier/appli.js';
import { lireChoixPlansChantier, ecrireChoixPlanChantier, preparerPlansChantier, dessinerPlansChantierSurPlan, bibliothequeChargee, bibliothequePlansChantier, plansChantierAccrochables } from './plan/plans-chantier-plan.js';
import { ouvrirPlateformes as ouvrirPagePlateformes } from './plateformes/appli.js';
import { ouvrirMetre as ouvrirPageMetre } from './metre/appli.js';
import { ouvrirPlanning as ouvrirPagePlanning } from './planning/appli.js';
import { bulle, installerAide } from './aide/bulles.js';
import { creerEcranLeve, mettreAJourBandeaux, LONGUEURS_COUPE, EXAGERATIONS_COUPE, ACCROCHES, TITRES_COUPES } from './leve/ecran.js';
import { svgCoupeDirecte } from './leve/coupe-directe.js';
import { creerEncartPlan } from './plan/encart.js';
import { creerBoutonImplanterPlan } from './plan/bouton-implanter.js';
import { suivreClavier } from './outils/clavier.js';
import { installerClavierTopo } from './outils/clavier-tablette.js';
import { pointAvecDelta, deltaActif } from './topo/delta.js';
import { ligneDecalee, rangerLigneDecalee } from './topo/ligne-decalee.js';
import { pointsOutil, penteEngin } from './topo/outil.js';
import { creerBoutonRecepteur } from './leve/recepteur.js';
import { surChangementListes, abreviationsAJour } from './reglages/listes-partagees.js';
import { lireDossiers, ecrireDossiers, dossiersTries, dossierDuProjet, ajouterDossier, renommerDossier, supprimerDossier, rangerProjet, SANS_DOSSIER } from './projet/dossiers.js';
import { imageAvecDessins, ouvrirEditeurDessin, photosAvecDessins } from './photos/annotation.js';
import { creerSuiviOrientation } from './leve/orientation.js';
import { ecouterBoussole } from './leve/boussole.js';
import { lireLibellesChantier, lireNaturesChantier, libelleChantier, couleurNatureChantier, definirTypesProjet, ajouterTypePourTous, libellesAChoisir, remplacerTypeCommun, retirerTypeCommun, lireListesChantier } from './leve/libelles-chantier.js';
import { naturesDuType, CATEGORIES_CHANTIER, categorieDuLibelle, couleurDuType, ANCIENNES_ABREVIATIONS, creerTypeChantier, modifierTypeChantier, pointsDuTypeLeve, centreDesPoints, lireAttributsChantier, altitudesDuPoint, cadreDeTroisCoins, RAYON_TAMPON_ROND, modifierPoint, libellePourNom, texteDuPoint, natureFixeDuType, traitEnTirets } from './topo/chantier.js';
import { raccordLePlusProche, raccordsLibres, sensDeLAutreBout } from './topo/relier-chambres.js';
import { reseauxDuLeve } from './topo/reseaux-leves.js';
import { chambresDuLeve, verifierRaccordement, dessinDuTuyau, nettoyerTuyaux, csvDesChambres, partSurTrace, lirePiece, PIECES_TUYAU, texteDeLaPiece, nomCourtRaccord, pointsDesPieces } from './topo/chambres.js';
import { ordonnerSelonLignes } from './topo/ordre-points.js';
import { ouvrirFenetreChambres } from './leve/fenetre-chambres.js';
import { ouvrirProfilGrand } from './leve/profil-grand.js';
import { SENS_RACCORD, lettreDuRaccord, pointSurContour, filEauDuRaccord, tamponDeLOuvrage, numeroDuRaccord, nomDuRaccord, lireRaccord, amorceDuRaccord, texteDuRaccord } from './topo/raccords-chambre.js';
import { groupeDeLaNature, lireSaisieDeLEditeur } from './topo/editeur-chambre.js';
import { ouvrirEditeurChambre, svgSchemaChambre } from './leve/editeur-chambre.js';
import { lireLibelles, recreerLibellesManquants, definirLibellesProjet, surLibellesProjet } from './leve/libelles.js';
import { modifierLibellesDeSorte } from './leve/fenetre-libelles.js';
import { ouvrirFenetreChantier } from './leve/fenetre-chantier.js';
import { altitudeSurSurface, ecartSurface, classeEcart, extremitesCoupe, chercheurAltitude, directionDeMarche, pointLePlusProche } from './topo/implantation.js';
import { guidageTalus, zoneTalus, sourceAltitudeLigne, talusComplet, textePente } from './topo/talus.js';
import { guidageLigne, sommetsChoisis, longueurPolyligne, ligneParallele, ecartAuBout, positionSurLigne, altitudeSurLigne, distanceALigneSuivie } from './topo/ligne-implantation.js';
import { tuyauxSurCoupe, croisementsSurAxe, longueurReseau } from './topo/reseau.js';
import { svgCoupeAxe } from './reseaux/coupe-svg.js';
import { MODES_ACCROCHE, piedPerpendiculaire, accrocher, accrocherTrait, sourcesDesPlans, guidage, ecartsImplantation, classeDistance, nomPointAImplanter, csvImplantations } from './topo/accroche.js';
import {
  estLeveDirect,
  creerListeDeLevee,
  nommerListeDeLevee,
  leveDepuisFichier,
  creerLeveeDuDessin,
  synchroniserLeveeDuDessin,
  creerSurfaceDirecte,
  creerAutres,
  creerChantier,
  prochainNom,
  numeroStockLibre,
  nomsDuProjet,
  rolesPermis,
  ajouterPointDirect,
  annulerDernierPoint,
  nouvelleLigne,
  basculerFermeture,
  ligneEnCours,
  reprendreLigne,
  insertionEnCours,
  commencerInsertion,
  finirInsertion,
  resumeStock,
  pointsDeLaLevee,
} from './topo/leve-direct.js';
import { segmentCroise, supprimerSegment, ajouterPointExistant, horsDuContour, supprimerPointDuLevee, placeDuPoint, nomDeLigne, suitesLibres, creerLignesDepuisSuites, genreDeLigne, segmentDeLigneTouche } from './topo/lignes-levee.js';
import { retirerPointDuProjet, retirerPointDesMesures, texteUsages, usagesDuPoint } from './topo/retirer-point.js';
import { installerMesureDuree } from './outils/mesure-duree-ui.js';
import { regleToucheVolume, recepteurDisponible, ecouterRecepteur, choisirRecepteur, reconnecterRecepteur, deconnecterRecepteur, prendrePointRecepteur, consommerPointMoyen } from './android/pont.js';
import { correctionsTropAnciennes } from './topo/age-corrections.js';
import { centreDePoints, MAX_POINTS_CENTRE } from './topo/centre-points.js';
import { ICONES_LIGNE, chevron } from './outils/icones.js';
import { brancherCameraWindows } from './outils/camera-windows.js';
import { creerBarreDessin } from './plan/barre-dessin.js';
import { estSourisPc } from './outils/souris.js';
import { segmentLePlusProche } from './topo/plan-chantier.js';
import { correctionsDisponibles, lireReglagesCorrections, demarrerCorrections, arreterCorrections, estDansAppliAndroid, ecouterPositionTablette, estDansAppliWindows, estDansAppliBureau } from './android/pont.js';
import { EDITION_TEST } from './outils/mise-a-jour.js';
import { surveillerMiseAJourSite } from './outils/maj-site.js';
// 0.387.0 : version de test (Topo Android Test, Topo Tablette Windows Test, Topo Bureau Test) : marque « TEST » en haut,
// pour ne jamais la confondre avec la vraie appli sur le terrain (voir .marque-test dans style.css).
if (EDITION_TEST) {
  document.body.classList.add('edition-test');
  const marque = document.createElement('div');
  marque.className = 'marque-test';
  marque.textContent = 'TEST';
  document.body.append(marque);
  document.title = `${document.title} TEST`;
}
// 0.267.0 : appli Windows (Topo.exe) : marque sur la page pour sa mise en page (panneau de gauche à 50 %, voir fin de style.css).
// 0.540.0 (n° 206) : la mise en page « paysage » (marque appli-windows) suit la forme de l'écran (voir outils/orientation.js) ;
// le reste ci-dessous (bouton ⇄, caméra) dépend de l'appareil.
suivreOrientation(() => quandOrientationChange());
if (estDansAppliWindows()) {
  brancherCameraWindows(); // 0.273.0 : le bouton photo ouvre la caméra (pas l'explorateur de fichiers)
}
// 0.503.0 (n° 178) : marque des tablettes de terrain (pas Topo Bureau) : Réglages y est en plein écran, sans le plan.
// 0.540.0 (n° 206) : aussi Topo Android (en paysage, il prend la mise en page de la tablette Windows).
if (estDansAppliAndroid() && !estDansAppliBureau()) document.body.classList.add('tablette-windows');
if (estDansAppliAndroid() && !estDansAppliBureau()) {
  // 0.273.0 : bouton ⇄ d'Implanter › Point : inverse la cible (grande) et le plan (petit), voir « cible-inversee » dans style.css.
  // 0.540.0 (n° 206) : sur Topo Android aussi (montré seulement en paysage, voir style.css).
  const boutonInverser = document.createElement('button');
  boutonInverser.type = 'button';
  boutonInverser.className = 'bouton-inverser-cible';
  boutonInverser.textContent = '⇄';
  boutonInverser.title = 'Inverser la cible et le plan';
  boutonInverser.setAttribute('aria-label', 'Inverser la cible et le plan');
  boutonInverser.addEventListener('click', () => {
    document.body.classList.toggle('cible-inversee');
    // le plan change de taille : on le recadre sur le point
    window.dispatchEvent(new Event('resize'));
    document.dispatchEvent(new CustomEvent('cible-en-haut'));
  });
  document.body.appendChild(boutonInverser);
}
import { sortesDePhrases, lignesBatterie } from './topo/nmea-sortes.js';
import { laserDisponible, choisirLaser, deconnecterLaser, mesurerLaser, ecouterLaser } from './android/pont.js';
import { journalNmeaDisponible, demarrerJournalNmea, lireJournalNmea } from './android/pont.js';
import { peutConvertirDwg } from './android/pont.js';
import { recepteur2Disponible, ecouterRecepteur2, choisirRecepteur2, deconnecterRecepteur2, choisirModeCorrections2, lireReglagesCorrections2, demarrerCorrections2, arreterCorrections2 } from './android/pont.js';
import { creerNavigation } from './navigation/bande.js';
import { suivreOrientation, enPaysage } from './outils/orientation.js';
import { mesureRapide } from './topo/mesure-rapide.js';
import { titreStock, controleStock, roleStockPermis } from './topo/categories-stock.js';
import { enregistrerMesure, prochainNomMesure, couleurProchaineMesure, COULEURS_MESURES } from './topo/mesures-enregistrees.js';
import { gpsDeLaPhoto } from './import/exif-gps.js';
import { positionPhotoMn95 } from './topo/position-photo.js';
import { rangerMesureRapide } from './topo/mesure-rapide-levee.js';
import { htmlMesureRapide, nombreDePages } from './mesure-rapide/ecran.js';
import { creerReseaux } from './reseaux/reseaux.js';
import { creerAppliLaser } from './laser/appli.js';
import { ouvrirCalculatrice } from './calculatrice/appli.js';
import { rangerPointLaser, csvTestLaser } from './topo/laser-levee.js';
import { avertissementHorsZone } from './topo/zone-ge-vd.js';
import { nomFichierExport } from './outils/nom-fichier.js';
import { messagePdf, messageMauvaisBouton } from './topo/messages-fichier.js';
import { PREFIXE_IMPORT } from './topo/doublons.js';
import { htmlAnnotation, htmlBandeauAnnotation, dateHeure, ICONES_SOURCE } from './annotation/ecran.js';
import { htmlEncadreAnnotation } from './annotation/encadre.js';
import { lignesFichePoint, htmlFichePoint, htmlEditionPoint } from './plan/fiche-point.js';
import { calqueSousLeDoigt, calquesSousLeDoigt, appliquerGelIsolement, reafficherTousLesCalques, lignesDuCalque } from './topo/calque-sous-doigt.js';
import { ajouterAnnotation, trouverAnnotation, supprimerAnnotation, listesAnnotation, nettoyerRemarques, precisionSuffisante, estAnnotation, nomProposeAnnotation, dernierAnnotation, PRECISION_TABLETTE_DEPART } from './topo/annotation.js';
import { applisDisponibles, appliCourante } from './navigation/applis.js';
import { aAcces, appliquerReglages, estModeBase, lameActive, ouvrirReglages } from './reglages/reglages.js';
import { sonValidation, sonRefus, sonPerteFix, sonRetourFix, vibrer, piloterBip } from './outils/son.js';
import { rythmeBip } from './topo/bip.js';
import { ecartsControle, resultatControle, estControleReussi, controleNecessaire, lireTolerances, csvControles, ajouterPointsControle, delaiControleMs, lireDelaiControle, couleurImplantation, classeTolerance, TOLERANCES_PAR_DEFAUT } from './topo/controle.js';
import { noterAffichage, appliquerAffichage } from './projet/affichage-appareil.js';
import { listesDePoints, pointsDesListes, montrerListe, cacherListe, mesuresVisibles, couleursDesPoints, listeDesPoints, pointsDesImports, planDuCadastre, couleurDuCadastre, lierCadastres, listesCadastre, listesSurfacesImportees, COULEUR_CADASTRE, LISTE_CONTROLE, LISTE_MESURES } from './plan/listes-points.js';
import { calculerHelmert, planRecale, calageParAxes, echelleParDeuxPoints, recalerContenu } from './topo/recalage.js';
import { nomSuivant, nomPrecedent } from './topo/noms.js';
import { demanderCases, demanderChamps, demanderChoix, demanderTexte, demanderDossier } from './outils/choix.js';
import { accepterPlanComplique } from './outils/plan-complique.js';
import { demanderCode } from './outils/code.js';
import { genererDxfPlan, octetsDxf, hachuresSansReglages } from './export/dxf-recale.js';
import { dessinerPlansDxf } from './plan/dxf-canvas.js';
import { fabriquerPaquet, sansNumerosDeParcelles } from './export/paquet.js';
import { creerBarreRecalage, etapeAxes } from './recalage/barre.js';
import { creerBarreControlePlan } from './recalage/barre-controle.js';
import { resultatControlePlan } from './topo/controle-plan.js';
import { nomsEnDouble, sansDoublons, renommerDoublons } from './topo/doublons.js';
import { ajouterPointAjoute, nomPointAjoute, lireNombreTape, creerListeManuelle, nomListeManuelle } from './topo/points-ajoutes.js';
import { ouvrirFenetreListeManuelle } from './leve/fenetres-points.js';
import { ajouterTous } from './outils/bornes.js';
import { creerCrayonPlan } from './plan/crayon-plan.js';
let crayonPlan = null; // 0.534.0 (n° 199) : crayon en bas à gauche du plan de Lever (voir plan/crayon-plan.js)

// Écrans en attente d'être redessinés (0.126.0, voir afficherSiVisible) : nom → { element, fonction }.
const ecransEnAttente = new Map();
const estAffiche = (element) => !element || element.getClientRects().length > 0;

// --- État de l'application ---
let projet = creerProjet(); // projet ouvert
// 0.433.0 (n° 86) : objet et message des mails (affaire, projet, utilisateur, appareil).
reglerContexteMail(() => {
  const u = utilisateurActuel();
  const affaire = String(cartoucheActif(projet)?.affaire ?? '').trim();
  const app = appareilDuJournal();
  // Nom du projet sans le n° d'affaire (titreProjet = « affaire - lieu ») : le lieu, sinon le nom donné.
  const nom = String(projet.cartouche?.lieu || projet.nom || projet.nomAuto || '').trim();
  return { affaire, projet: nom, prefixe: affaire || nomDeFichierProjet(projet), utilisateur: u ? nomComplet(u) : '', abreviation: u?.abreviation ?? '', appareil: app?.nom ?? '', article: app?.article ?? '' };
});
let resumes = []; // liste des projets enregistrés (pour l'onglet Projet)
let partage = null; // partage des projets par Google Drive (voir partage/partage.js), créé plus bas
let dernierImport = null; // résultat du dernier import de points
let dernierPlan = null; // message du dernier import de plan DXF
let surfacesCalculees = new Map(); // id de surface -> triangles (résultat de calculerSurface)
let resultatsCalculs = new Map(); // id de calcul -> volume (résultat de calculerVolume)
let resultatsMesures = new Map(); // id de mesure -> longueurs, aires (résultat de calculerMesure)
let ongletContexte = 'projets'; // dernier onglet (hors plan) : décide de ce que montre le plan
let calculMontre = null; // id du calcul colorié sur le plan (bouton « Voir sur le plan »)
let fenetreCoupes = null; // 0.368.0 : fenêtre Coupe (créée plus bas, voir creerFenetreCoupes)
let fenetre3d = null; // 0.371.0 : fenêtre 3D (three.js, créée plus bas, voir creerFenetre3d)
let traceCoupe = null; // coupe en train d'être tracée sur le plan : { id, etape: 'debut' ou 'fin', debut }
// Calculs › Dessin : dessin en cours avec l'outil « pilote » (voir dessin/ecran.js), ou null :
// { dessinId, accroche (objet pris en touchant : 'point', 'sommet', 'milieu', 'ligne', 'centre', voir
// topo/accroche.js), direction (gisement en gon, ou null), distance (texte tapé), reference (d'où
// vient la direction : « vers b3 », « 30° à droite »…), angle (texte tapé, en degrés), tourne (degrés
// tournés depuis le prolongement du côté précédent, + = à droite : chaque clic ajoute l'angle),
// altitude (texte tapé : altitude du prochain sommet) }.
// Un toucher sur le plan donne le point de départ (aucun sommet), sinon la direction.
let pilote = null;
const modifications = historique.creerHistorique(); // pour Annuler / Rétablir
// Levé avec le récepteur (appli Android) : levé et stock en cours, rôle du prochain point.
const leveDirect = { stockId: null, role: 'contour' };
/**
 * 0.408.0 (demande n° 56) : rôle choisi pour le levé en cours (Contour, Ligne, Point), retenu par levé sur la tablette
 * (terrain.rolesLevees, 30 levés au plus) : revenir dans Lever, ou rouvrir l'appli, garde le dernier choix.
 */
function fixerRoleLeve(role) {
  leveDirect.role = role;
  leveDirect.roleDe = leveDirect.stockId;
  if (!leveDirect.stockId) return;
  const roles = { ...(terrain.rolesLevees ?? {}) };
  delete roles[leveDirect.stockId];
  roles[leveDirect.stockId] = role;
  terrain.rolesLevees = Object.fromEntries(Object.entries(roles).slice(-30));
  retenirReglagesTerrain();
}
// L'écran Lever ne sert plus qu'à l'application Lever (le Recollement et le Métré ont été supprimés en 0.212.0).
/** Famille d'un levé d'après sa nature. */
const familleDeNature = (nature) => (nature === 'annotation' ? 'annotation' : 'leve');
/** Sous-application de Lever (Stock / Terrain / Terrass. / Libre) d'après la nature d'un levé. */
const sousAppliDeNature = (nature) => (nature === 'stock' ? 'stock' : nature === 'autres' ? 'autres' : nature === 'chantier' ? 'chantier' : nature === 'terrassement' ? 'terrassement' : 'terrain');
// Delta du prochain point levé (0.139.0, Intermédiaire) : sens 'gauche' / 'droite' (selon le cap du GNSS),
// distance et Z tapés (texte) ; remis à zéro après chaque point enregistré (un seul point à la fois).
const deltaLeve = { sens: 'droite', distance: '', z: '', ouvert: false }; // ouvert : ligne de réglage montrée (bouton « Δ Delta »)
// Dernier cap du GNSS calculé (degrés), pour décaler le point au moment de l'enregistrer.
let dernierAzimut = null;

/** Delta tapé, en mètres : { lateral (+ = droite), z } ; un nombre mal tapé compte pour 0. */
function deltaEnMetres() {
  if (!aAcces('intermediaire')) return { lateral: 0, z: 0 };
  const lire = (texte) => {
    const n = Number(String(texte ?? '').replace(',', '.').trim());
    return Number.isFinite(n) ? n : 0;
  };
  const distance = Math.abs(lire(deltaLeve.distance));
  return { lateral: deltaLeve.sens === 'gauche' ? -distance : distance, z: lire(deltaLeve.z) };
}
let etatRecepteur = null; // dernier état reçu du récepteur (voir android/pont.js)
let etatRecepteur2 = null; // dernier état du 2e récepteur (essai à 2 RX2, guidage de lame)
// GPS de la tablette (APK, sans RX2 connecté) : { est, nord, precision } ou null ; seulement pour se localiser.
let positionTablette = null;
// Onglet Terrain : mode (Lever ou Contrôler) et réglages du contrôle, retenus sur l'appareil.
const CLE_TERRAIN = 'topo-terrain';
const terrain = {
  mode: 'lever',
  surfaceId: null,
  vueCoupes: 'perpendiculaire',
  demiLongueur: 5,
  exagerationCoupe: 1,
  cana: false, // 0.236.0 : réseaux dans les coupes d'Implanter › Surface (case « Cana »)
  sourceOrientation: 'rx2',
  libelleLigne: 'HT', // dernier libellé choisi pour une ligne de rupture
  libellePoint: 'TN', // et pour un point isolé (ou compté)
  libelleAire: 'ENR',
  // mode Implanter (surface, point, ligne…) ; 0.408.0 (n° 45) : « Point » au départ, puis le dernier choix de la tablette.
  implantation: 'point',
  altitudeVoulue: null, // mode Implanter « Altitude » : altitude tapée (m)
  bip: true, // 0.107.0 : bip-bip de hauteur (Implanter Altitude / Surface, Guidage)
  hauteurCanne: null, // 0.107.1 : hauteur de canne réglée dans Emlid Flow (m), seulement montrée (Expert la change)
  accroche: 'point', // implantation d'un point : point du projet, sommet, milieu, sur la ligne ou centre (voir topo/accroche.js)
  guidage: 'rx2', // guidage vers le point : 'rx2' (avance / droite selon le cap du RX2) ou 'nseo' (nord / est)
  accrocheLigne: 'trait', // implantation d'une ligne : 'trait' (ligne du plan DXF) ou une accroche de point
  // Implantation d'un talus (voir topo/talus.js) : derniers réglages, repris pour le talus suivant.
  talus: { horizontal: null, vertical: null, ligneEst: 'haut', cote: 'droite', longueur: null, terrainId: null, altitudeSurfaceId: null },
  // Guidage de lame à 2 RX2 (mode Lame, voir topo/lame.js) : surface suivie, gauche / droite inversés, tolérances (m).
  // Profil en long (0.73.0) : point de la lame ('gauche', 'milieu', 'droite'), longueur devant et derrière (m).
  // Machine (0.100.0) : 'grader' ou 'bull' (sens de la coupe, voir topo/lame.js sensCoupeLame).
  lame: { surfaceId: null, inverse: false, tolerances: { ...TOLERANCES_LAME }, machine: 'grader' },
  ...lireReglagesTerrain(),
};
// Levé chantier (0.175.0) : derniers choix (libellé, nature, mode d'altitude, forme, Ø, matériau…) gardés d'un point à l'autre.
terrain.chantier = { libelle: 'LIB', nature: 'EU', mode: '', forme: 'ronde', diametre: '', gaine: '', nombre: '1', profondeur: '', materiau: 'PVC', largeur: '', typeLeve: 'centre', remarque: '', autres: {}, raccordOuvert: '', raccordSens: '', raccordOuvrage: '', raccordPrincipale: '', raccordChute: '', raccordProf: '', raccordDiametre: '', raccordMateriau: '', ...terrain.chantier }; // 0.516.0 : raccord… = entrées / sorties d'une chambre
// 0.497.0 : un type renommé par la fiche du 10.12 (T → TUY…) : le choix gardé suit le nouveau nom.
if (ANCIENNES_ABREVIATIONS[terrain.chantier.libelle]) terrain.chantier.libelle = ANCIENNES_ABREVIATIONS[terrain.chantier.libelle];
// Orientation (0.90.1) : toujours le cap du GNSS (la direction de marche sert en secours, sans le dire).
terrain.sourceOrientation = 'rx2';
// Site sans récepteur : seulement le mode Lever (et Contrôle en consultation).
if (!recepteurDisponible()) terrain.mode = 'lever';
// Libellé « Aucun » (0.90.0) choisi à chaque démarrage de l'appli.
terrain.libelleLigne = '';
terrain.libellePoint = '';
terrain.libelleAire = '';
// Anciens réglages (avant 0.73.0) : le profil en long prend ses valeurs de départ.
// 0.144.0 : une seule coupe à la fois (l'ancien « Les 2 » devient « Perpendiculaire »).
if (terrain.vueCoupes !== 'axe') terrain.vueCoupes = 'perpendiculaire';
terrain.lame = { machine: 'grader', ...terrain.lame };
// 0.142.0 : outil à 1 GNSS (râteau, ou Bull à 1 récepteur) : nombre de GNSS du Bull et distances
// depuis le bas du mât jusqu'aux bords de chaque outil (m).
terrain.lame.recepteursBull = terrain.lame.recepteursBull === 1 ? 1 : 2;
terrain.lame.outils = { rateau: { gauche: 0, droite: 0, avant: 0, arriere: 0 }, bull: { gauche: 0, droite: 0, avant: 0, arriere: 0 }, ...(terrain.lame.outils ?? {}) };
// 0.151.0 : coupe Arr – Av des lames (Grader, Bull) : 1 m devant et 1 m derrière au départ.
terrain.lame.outils.grader ??= { avant: 1, arriere: 1, axe: 0 };
// 0.152.0 : vue du Guidage ('plan1' : plan + une coupe ; 'plan2' : plan + 2 coupes côte à côte ;
// 'coupes' : 2 coupes l'une sous l'autre, sans plan), coupe de la vue 'plan1' ('gd' ou 'long') et
// longueur des coupes au-delà de l'outil (m) : 1 m à gauche et à droite, 2 m devant et derrière.
terrain.lame.vue = ['plan1', 'plan2', 'coupes'].includes(terrain.lame.vue) ? terrain.lame.vue : 'plan2';
terrain.lame.coupeSeule = terrain.lame.coupeSeule === 'long' ? 'long' : 'gd';
terrain.lame.marges = { gauche: 1, droite: 1, devant: 2, derriere: 2, ...(terrain.lame.marges ?? {}) };
// 0.190.0 : échelle des coupes du Guidage : largeur (facteur appliqué aux marges) et hauteurs (×1 à ×3).
terrain.lame.zoomMarges = terrain.lame.zoomMarges ?? 1;
terrain.lame.exagerationCoupe = terrain.lame.exagerationCoupe ?? 1;
if (!(terrain.lame.outils.bull.avant > 0) && !(terrain.lame.outils.bull.arriere > 0)) terrain.lame.outils.bull = { ...terrain.lame.outils.bull, avant: 1, arriere: 1 };

/** Vrai si la machine choisie est guidée par un seul GNSS (râteau, ou Bull réglé sur 1 GNSS). */
function outilAUnGnss() {
  return terrain.lame.machine === 'rateau' || (terrain.lame.machine === 'bull' && terrain.lame.recepteursBull === 1);
}
// Implantation d'un point : point choisi en touchant le plan ({ est, nord, altitude, nom, mode }) et
// point à implanter en cours ({ id (point de la liste « À implanter », ou null), nom, est, nord, altitude }).
// Implantation d'une ligne : points choisis pour la faire (pointsLigne : [{ est, nord, altitude, nom }])
// et ligne en cours (ligne : { nom, sommets, segmentTouche, segment (n° ou null : toute la ligne),
// inverse, decalage (m, + à droite), altitudes: { debut, fin } (tapées, ou null) }).
// Talus : la ligne est implanter.ligne, ses réglages terrain.talus ; talusId : talus de « Mes talus »
// ouvert (ses changements y sont gardés), ou null.
// voirLigne (0.118.0) : case « Voir toute la ligne » du plan, décochée au départ et pour chaque nouvelle ligne.
// ligneAValider (0.137.0) : ligne touchée sur le plan, montrée en fiche, pas encore implantée (bouton « Implanter »).
const implanter = { choix: null, cible: null, pointsLigne: [], ligne: null, ligneAValider: false, talusId: null, voirLigne: false, ligneSuivie: null, choixLigneSuivie: false };
// Mode Contrôler (autocontrôle) : point de contrôle vers lequel on guide ({ id, nom, est, nord, altitude }) ou null.
const autocontrole = { cible: null };
const suiviOrientation = creerSuiviOrientation(terrain.sourceOrientation);
let capBoussoleTablette = null; // 0.322.0 : dernier cap de la boussole de la tablette (° ou null)

function lireReglagesTerrain() {
  try {
    return JSON.parse(localStorage.getItem(CLE_TERRAIN)) ?? {};
  } catch {
    return {};
  }
}

/** Mode de Terrain (Lever, Implanter = 'controler', Contrôle = 'autocontrole', Guidage = 'lame'), choisi dans la barre du bas. */
function choisirModeTerrain(mode) {
  editeurSurfaces.arreterModification();
  const permis = lameActive() ? ['controler', 'autocontrole', 'lame'] : ['controler', 'autocontrole'];
  terrain.mode = permis.includes(mode) ? mode : 'lever';
  retenirReglagesTerrain();
  if (terrain.mode === 'controler') montrerSurfaceControle();
  majBoutonsTerrain();
  recalculer();
}

function retenirReglagesTerrain() {
  try {
    localStorage.setItem(CLE_TERRAIN, JSON.stringify(terrain));
  } catch {
    // Mémoire du navigateur indisponible : les réglages ne seront simplement pas retenus.
  }
}

// --- Mise en page : onglets ---
// Projet (le chantier : levés importés, fichier projet), Terrain (Lever, Implanter, Contrôle, Guidage),
// Calculs (Volumes, Mesures, Dessin : un seul affiché à la fois) et Plan (en plein écran sur téléphone,
// toujours à droite sur ordinateur). On passe de l'un à l'autre par la bande du bas (0.156.0).
// Main ouverte (on a la main sur le projet), dessinée en traits comme les autres icônes.
const ICONE_MAIN = '<path d="M18 11V6a2 2 0 0 0-4 0v5" /><path d="M14 10V4a2 2 0 0 0-4 0v6" /><path d="M10 10.5V6a2 2 0 0 0-4 0v8" /><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />';

// 0.156.0 (demande du 08.11) : la barre du bas à 7 boutons est remplacée par la bande du bas
// (navigation/bande.js : bouton « application | sous-application », page Applications, roue des favoris).
if (!recepteurDisponible()) document.body.classList.add('sur-site');
// Bande du bas (créée juste après la page, voir « Bande du bas et page Applications »).
let navigation = null;
// Mesure rapide (0.158.0, dès Intermédiaire) : points choisis (jamais enregistrés tant qu'on ne touche pas
// « Enregistrer »), accroche du toucher, page de chaque tableau.
const mesureRapideEtat = { points: [], accroche: 'point', pages: { points: 0, cotes: 0 }, candidat: null, fermee: true, angles: true }; // angles : 0.214.0, coché au départ
// Ajout manuel d'un point en touchant le plan (voir plus bas « Édition Lever sur le site ») ; déclaré ici car afficherOnglet le lit.
const ajoutLevee = { actif: false, accroche: 'point', choix: null };
// Les parties de l'onglet Calculs (ce sont aussi les noms de leurs panneaux) : Volumes, Mesures /
// métrés, Dessin. Plus de « Surfaces » (0.77.0, demande du 27.10.2026) : tout se fait dans
// Terrain › Lever ; son panneau reste caché (l'éditeur garde le levé affiché et les triangles en trop).
const PARTIES_CALCULS = [
  ['volumes', 'Volumes'],
  ['dessin', 'Talus'], // 0.300.0 : Dessin supprimé (Plateformes) ; 0.301.0 : DAO supprimée ; reste le talus d'une surface
];
const boutonPartie = ([cle, titre]) => `<button type="button" data-partie="${cle}">${titre}</button>`;
const estPartieCalculs = (nom) => PARTIES_CALCULS.some(([cle]) => cle === nom);
let partieCalculs = 'volumes'; // dernière partie affichée dans Calculs

document.querySelector('#app').innerHTML = `
  <div class="mise-en-page">
    <div class="colonne-gauche">
      <section class="panneau panneau-projet" data-onglet="projets">
        <h2 class="titre-partie-projet"><button type="button" class="bouton-retour-partie" data-retour-menu aria-label="Retour au menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg></button><span id="titre-partie-projet">Contenu du projet</span></h2>
        <div id="projets"></div>
        <div class="onglets-projet" role="group" aria-label="Import et export">
          <button type="button" class="onglet-projet seulement-expert" data-onglet-projet="import" aria-pressed="false">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 10l5 5 5-5M4 21h16" /></svg>Import</button>
          <button type="button" class="onglet-projet" data-onglet-projet="export" aria-pressed="false">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M4 21h16" /></svg>Exporter</button>
        </div>
        <div id="nouveau-projet" class="nouveau-projet-page"></div>
        <div id="importer" hidden></div>
        <div id="exporter-projet" hidden></div>
        <div id="contenu-projet"></div>
        <div id="projets-suite"></div>
      </section>
      <section class="panneau" data-onglet="terrain">
        <h2 class="titre-page seulement-site" id="titre-terrain">Édition Lever</h2>
        <div id="leve-direct"></div>
      </section>
      <nav class="parties-calculs" aria-label="Calculs">
        <div class="groupe-surfaces-volumes">${boutonPartie(PARTIES_CALCULS[0])}</div>
        <div class="groupe-dessin seulement-expert">${boutonPartie(PARTIES_CALCULS[1])}</div>
      </nav>
      <section class="panneau" data-onglet="surfaces">
        <h2>Surfaces ${bulle('surfaces')}</h2>
        <p class="vide sans-points">Aucun point dans le projet.</p>
        <div id="surfaces"></div>
      </section>
      <section class="panneau" data-onglet="volumes">
        <h2>Volumes ${bulle('volumes')}</h2>
        <div id="volumes"></div>
      </section>
      <section class="panneau" data-onglet="mesures" hidden>
        <div id="mesures"></div>
      </section>
      <section class="panneau" data-onglet="dessin">
        <h2>Talus d'une surface ${bulle('dessin')}</h2>
        <div id="dessins" hidden></div><!-- 0.300.0 : Dessin supprimé (remplacé par Plateformes), gardé caché -->
        <div id="talus-surfaces" class="carte-section"></div>
      </section>
      <section class="panneau" data-onglet="mesure-rapide">
        <div id="mesure-rapide"></div>
      </section>
      <section class="panneau" data-onglet="test-laser">
        <div id="test-laser"></div>
      </section>
      <section class="panneau" data-onglet="annotation">
        <div id="annotation"></div>
      </section>
      <section class="panneau" data-onglet="reseaux">
        <div id="reseaux-ecran"></div>
      </section>
      <div id="barre-surfaces" class="barre-edition" hidden></div>
      <div id="barre-mesures" class="barre-edition" hidden></div>
    </div>
    <section class="panneau panneau-plan" data-onglet="plan">
      <div id="plan"></div>
      <div class="boutons-taille-plan">
        <button type="button" class="bouton-taille-plan" data-taille-plan="-1" aria-label="Réduire le plan">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
        </button>
        <button type="button" class="bouton-taille-plan" data-taille-plan="1" aria-label="Agrandir le plan">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>
    </section>
  </div>
  <nav class="bande-appli" id="bande-appli" aria-label="Applications"></nav>
`;

// --- Bande du bas et page Applications (0.156.0, demande du 08.11) ---

/** Nom d'une application à l'écran (sur le site, « Lever » s'appelle « Édition Lever »). */
const titreAppli = (appli) => {
  // Pages du projet (0.159.0) : le bouton porte le nom de la page (Projets, Import, Exporter, Contenu).
  if (appli?.cle === 'projet') return { ouvrir: 'Projets', import: 'Importer', export: 'Exporter', contenu: 'Contenu', points: 'Liste de points', plans: 'Plans', surfaces: 'Surfaces', archives: 'Archives' }[document.body.dataset.partieProjet] ?? 'Projet';
  return !recepteurDisponible() && appli?.titreSite ? appli.titreSite : (appli?.titre ?? '');
};

/** Boutons d'un écran lus comme sous-applications : [{ cle, titre, actif }]. */
function sousApplisDesBoutons(selecteur, cle, actif) {
  return [...document.querySelectorAll(selecteur)].map((b) => ({ cle: cle(b), titre: b.textContent.trim(), actif: actif(b) }));
}

/**
 * Sous-applications de l'application affichée : Implanter = Point / Ligne / Surface / Talus / Altitude,
 * Guidage = machine, Calculs = Volumes / Mesures / Dessin (0.157.0 : pas le rôle de Lever, il reste
 * sur l'écran). Lues sur les boutons de l'écran : le mode (Base, Intermédiaire, Expert) est donc respecté.
 */
function sousApplis() {
  const cle = appliCourante(document.body.dataset.onglet, modeTerrainAppli());
  if (cle === 'lever') {
    // 0.161.0 : Stock / Terrain / Libre = la nature du levé en cours (Base : seulement Libre).
    const actuelle = leveeEnCours() ? sousAppliDeNature(leveeEnCours().nature) : null;
    // 0.171.0 : simple information (la nature du levé en cours), le toucher ne fait rien (`info`).
    return sousApplisDeLever().map(([c, titre]) => ({ cle: c, titre, actif: c === actuelle, info: true }));
  }
  if (cle === 'implanter') return sousApplisDesBoutons('#leve-direct .choix-implantation-type .puce-choix', (b) => b.dataset.valeur, (b) => b.classList.contains('actif'));
  if (cle === 'guidage') return [['grader', 'Grader'], ['bull', 'Bull'], ['rateau', 'Râteau']].map(([c, titre]) => ({ cle: c, titre, actif: terrain.lame.machine === c }));
  if (cle === 'calculs') {
    return PARTIES_CALCULS.filter(([c]) => c !== 'dessin' || aAcces('expert')).map(([c, titre]) => ({ cle: c, titre, actif: partieCalculs === c }));
  }
  return [];
}

/** Sous-applications de Lever (0.161.0) : natures permises par le mode. */
// 0.492.0 (n° 158 / 160) : plus de natures dans Lever (un seul levé) ; le stock a son appli à lui (Stock).
function sousApplisDeLever() {
  return [];
}

/**
 * 0.492.0 (n° 160) : l'appli Stock (dès Intermédiaire) = l'écran de Lever pour les levés de stock (contour, lignes, points),
 * Lever = tous les autres levés. terrain.appliLevee dit laquelle des deux est ouverte.
 */
function appliStockOuverte() {
  return terrain.appliLevee === 'stock' && aAcces('intermediaire');
}
const estLeveeStock = (l) => (l?.nature ?? 'stock') === 'stock';
/** Vrai si ce levé va dans l'appli ouverte (Stock : les stocks ; Lever : les autres). */
const leveeDeLAppli = (l) => Boolean(l) && estLeveeStock(l) === appliStockOuverte();
/** Mode de Terrain pour la bande du bas : 'stock' quand l'appli Stock est ouverte. */
function modeTerrainAppli() {
  return terrain.mode === 'lever' && appliStockOuverte() ? 'stock' : terrain.mode;
}
/** Levés de l'appli ouverte (Lever ou Stock), du plus récent au plus ancien, pour la page d'ouverture. */
function leveesDeLAppli() {
  return [...surfacesLevees(), ...projet.autres.filter((a) => !estAnnotation(a) && estMontre(projet, a, 'autre'))]
    .filter((l) => familleDeNature(l.nature) === 'leve' && leveeDeLAppli(l))
    .map((l) => ({ id: l.id, nom: l.nom, jour: jourDuLeve(l.leveId), points: pointsDuLeve(l.leveId).length, nature: l.nature ?? 'stock', etiquette: l.etiquette ?? '', couleurEtiquette: couleurEtiquette(projet, l.etiquette) }))
    .reverse();
}

/**
 * Sous-application de Lever touchée : le levé le plus récent de cette nature devient le levé en cours ;
 * il n'y en a pas encore = on en crée un (fenêtre du nom, comme « + Nouveau »).
 */
function choisirNatureDeLever(sous) {
  const nature = (l) => sousAppliDeNature(l.nature);
  const levees = [...surfacesLevees(), ...projet.autres.filter((a) => estMontre(projet, a, 'autre'))].filter((l) => !estAnnotation(l) && nature(l) === sous);
  const choisie = levees.filter((l) => l.leveId === projet.leveActifId).at(-1) ?? levees.at(-1);
  if (choisie) {
    if (choisie.id !== leveDirect.stockId) choisirLevee(choisie.id);
    return;
  }
  if (refuserEnLectureSeule()) return;
  ajouterSurfaceLevee(sous);
  const nouvelle = leveeEnCours();
  if (!nouvelle) return;
  if (estModeBase()) return; // 0.408.0 (n° 48) : en Base, pas de fenêtre du nom (renommable avec ✎)
  demanderTexte({ titre: 'Nom du nouveau levé', valeur: nouvelle.nom, prefixe: prefixeDuNom(nouvelle) }).then((nom) => {
    if (nom && nom !== nouvelle.nom) {
      const suite = sansPrefixe(nom, prefixeDuNom(nouvelle));
      if (!suite) return;
      nouvelle.nom = avecPrefixe(suite, prefixeDuNom(nouvelle));
      nommerListeDeLevee(projet, nouvelle);
      modifie();
    }
  });
}

function choisirSousAppli(cle) {
  const appli = appliCourante(document.body.dataset.onglet, modeTerrainAppli());
  const conteneur = document.querySelector('#leve-direct');
  if (appli === 'lever') choisirNatureDeLever(cle);
  else if (appli === 'implanter') conteneur.querySelector(`.choix-implantation-type .puce-choix[data-valeur="${CSS.escape(cle)}"]`)?.click();
  else if (appli === 'guidage') {
    // Comme toucher la machine sur l'écran de choix (il est redessiné tout de suite).
    ecranLeve.revenirAuChoixMachine();
    conteneur.querySelector(`.grosse-machine[data-valeur="${CSS.escape(cle)}"]`)?.click();
  } else if (appli === 'calculs') afficherOnglet(cle);
}

/** Gros bouton de la zone du milieu : il touche le vrai bouton de l'écran (caché, voir body[data-relais]). */
function boutonDeBande(cle, titre, detail, desactive = false, court = null) {
  // 0.172.0 : `court` = texte du mode téléphone (voir .t-long / .t-court).
  const texte = court ? `<span class="t-long">${echapper(titre)}</span><span class="t-court">${echapper(court)}</span>` : echapper(titre);
  // 0.241.0 (audit, lot 4) : grisé mais touchable (aria-disabled) : un toucher dit pourquoi (voir raisonBoutonGrise).
  return `<button type="button" class="bouton-enreg-bande relais-${cle}" data-nav="action" data-cle="${cle}" ${desactive ? 'aria-disabled="true"' : ''}>
    <span>${texte}</span>${detail ? `<small>${echapper(detail)}</small>` : ''}</button>`;
}

// Vrais boutons de l'écran relayés par la zone du milieu (clé → sélecteur).
const RELAIS_BANDE = {
  prendre: '#leve-direct .cadre-prise .bouton-prendre',
  implanter: '#leve-direct [data-action="implanterChoix"].bouton-implanter, #leve-direct [data-action="implanterLigneChoisie"].bouton-implanter, #leve-direct [data-action="implanterPointsLigne"].bouton-implanter',
  enregistrer: '#leve-direct [data-action="enregistrerImplantation"]',
  // 0.242.0 : Réseaux › Créer : « Enregistrer le réseau » est dans la bande du bas.
  'enregistrer-reseau': '#reseaux-ecran [data-action="enregistrer-reseau"]',
  // 0.167.0 : Implanter › Altitude (bouton « Alti ici ») et Guidage (choix des lignes) sont dans la bande.
  'altitude-ici': '#leve-direct [data-action="prendreAltitudeIci"]',
  // 0.171.0 (maquette B) : L1 (bord G) et L2 (bord D) du Guidage : touchent les cases de l'écran (qui restent visibles).
  'ligne-guidage-0': '#leve-direct [data-action="choisirLignesGuidage"][data-valeur="0"]',
  'ligne-guidage-1': '#leve-direct [data-action="choisirLignesGuidage"][data-valeur="1"]',
  'renommer-levee': '#leve-direct .levee-en-cours .bouton-crayon-levee',
  'etiquette-levee': '#leve-direct .levee-en-cours [data-action="etiquetteLevee"]', // 0.496.0 (n° 169)
  // 0.162.0 : photo, Changer et + du levé en cours sont dans la bande (la rangée de l'écran est cachée).
  'photo-levee': '#leve-direct .levee-en-cours input[data-champ="photo-levee-globale"]',
  'changer-levee': '#leve-direct .levee-en-cours [data-action="changerLevee"]',
  'nouveau-levee': '#leve-direct .levee-en-cours [data-action="ouvrirChoixNature"]',
};
// Boutons de la bande qui ne cachent aucun bouton d'origine (body[data-relais] ne les note pas).
const RELAIS_SANS_CACHE = ['ligne-guidage-0', 'ligne-guidage-1', 'renommer-levee', 'etiquette-levee', 'photo-levee', 'changer-levee', 'nouveau-levee'];
const ICONE_PHOTO_BANDE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>';

/**
 * Zone du milieu de la bande (0.157.0 / 0.158.0, validé le 08.11) : un gros bouton qui touche le vrai
 * bouton de l'écran (mêmes contrôles, même touche volume −) :
 * - Lever (appli Android) : Enreg. Pts + nom du prochain point ;
 * - Implanter : « Implanter » + nom du point et altitude (ou nom de la ligne) quand un élément est choisi ;
 *   Point en guidage (dès Intermédiaire) : « Enregistrer l'implantation » ;
 * - Contrôle : « Enregistrer le contrôle » quand un point est visé ;
 * - Mesure rapide : voir mesureRapideBande ;
 * ailleurs rien : la bande s'efface. Note aussi quel bouton est relayé (body[data-relais]) pour cacher l'original.
 */
function infoAppli() {
  const html = contenuBande();
  const relais = [...html.matchAll(/data-cle="([a-z-]+)"/g)].map((m) => m[1]).find((cle) => !RELAIS_SANS_CACHE.includes(cle));
  if (relais) document.body.dataset.relais = relais;
  else delete document.body.dataset.relais;
  document.body.classList.toggle('levee-en-bande', html.includes('levee-bande'));
  // 0.167.0 : le choix de la surface est dans la bande : la liste de l'écran est cachée (elle sert de relais).
  document.body.classList.toggle('surface-en-bande', html.includes('data-nav-champ="surface-'));
  return html;
}

/**
 * 0.167.0 (demande du 09.11) : choix de la surface dans la bande, à la manière de « Levé en cours » : petit titre,
 * puis le nom de la surface choisie en ambre (liste déroulante). Les options sont lues sur la vraie liste de l'écran
 * (cachée) ; un choix la change (champDepuisBande).
 */
function selecteurSurfaceBande(champ, titre) {
  const liste = document.querySelector(`#leve-direct select[data-champ="${champ}"]`);
  if (!liste) return '';
  const options = [...liste.options].map((o) => `<option value="${echapper(o.value)}" ${o.selected ? 'selected' : ''}>${echapper(o.textContent.trim())}</option>`).join('');
  // 0.170.0 : la liste (transparente) couvre tout le bloc, flèche ronde comprise : un toucher n'importe où l'ouvre.
  const choisie = [...liste.options].find((o) => o.selected) ?? liste.options[0];
  return `<div class="levee-bande surface-bande"><span class="titre-levee-bande">${titre}</span>
    <span class="valeur-liste-bande">${echapper(choisie?.textContent.trim() ?? '')}</span>
    <select class="liste-bande" data-nav-champ="${champ}" aria-label="${titre}">${options}</select></div>`;
}

/** Un choix fait dans la bande : on le reporte sur le vrai champ de l'écran (mêmes contrôles). */
function champDepuisBande(cle, valeur) {
  const champ = document.querySelector(`#leve-direct [data-champ="${cle}"]`);
  if (!champ) return;
  champ.value = valeur;
  champ.dispatchEvent(new Event('change', { bubbles: true }));
}

function contenuBande() {
  const cle = appliCourante(document.body.dataset.onglet, modeTerrainAppli());
  const trouver = (relais) => document.querySelector(RELAIS_BANDE[relais]);
  if (cle === 'lever' || cle === 'stock') { // 0.492.0 : l'appli Stock a la même bande que Lever
    // 0.162.0 : « Levé en cours : nom ✎ », puis photo / Changer / + dans la bande ; Enreg. Pts (appli Android)
    // est un gros bouton fixe au-dessus de la bande, à droite.
    const levee = leveeEnCours();
    const petit = (cleBouton, contenu, titre) => {
      const vrai = trouver(cleBouton);
      return `<button type="button" class="petit-bouton-levee" data-nav="action" data-cle="${cleBouton}" title="${titre}" aria-label="${titre}" ${!vrai || vrai.disabled ? 'disabled' : ''}>${contenu}</button>`;
    };
    // 0.196.0 (maquette B du 10.11) : un seul cadre (liseré et fond de « Levé en cours ») qui réunit photo | Levé en cours | « + ».
    const bloc = levee
      ? `<div class="cadre-levee">
          ${trouver('photo-levee') && aAcces('intermediaire') ? petit('photo-levee', ICONE_PHOTO_BANDE, 'Photo de tout le levé') : ''}
          <div class="levee-bande levee-choix"><span class="rang-titre-levee"><span class="titre-levee-bande">Levé en cours</span>${trouver('etiquette-levee') ? `<button type="button" class="etiquette-du-leve etiquette-bande ${levee.etiquette ? '' : 'sans-etiquette'}" style="--couleur-etiquette: ${couleurEtiquette(projet, levee.etiquette)}" data-nav="action" data-cle="etiquette-levee" title="Étiquette du levé" aria-label="Étiquette du levé : ${echapper(levee.etiquette || 'aucune')} (changer)">${echapper(levee.etiquette || 'Étiquette')}</button>` : ''}</span>
          <button type="button" class="nom-levee-bande" data-nav="action" data-cle="renommer-levee" title="Renommer">${echapper(levee.nom)} ✎</button>
          ${trouver('changer-levee') ? `<button type="button" class="fleche-levee-bande" data-nav="action" data-cle="changer-levee" title="Changer de levé" aria-label="Changer de levé" ${trouver('changer-levee').disabled ? 'disabled' : ''}>${chevron()}</button>` : ''}</div>
          ${trouver('nouveau-levee') ? petit('nouveau-levee', '+', 'Nouveau levé') : ''}
        </div>`
      : '';
    const prendre = trouver('prendre');
    const enreg = prendre ? boutonDeBande('prendre', estDansAppliWindows() ? 'Enreg.' : 'Enreg. (Vol. −)', document.querySelector('#leve-direct .cadre-prise [data-champ="nom-point"]')?.value ?? '', prendre.disabled, 'Enreg.') : '';
    return bloc || enreg ? `<div class="zone-levee">${bloc}${enreg}</div>` : '';
  }
  if (cle === 'implanter') {
    if (trouver('implanter')) {
      // 0.445.0 (n° 90) : Topo Tablette Windows / Topo Bureau : le plan reste en grand, le gros bouton donne les coordonnées.
      const windows = enPaysage(); // 0.540.0 (n° 206) : paysage, quel que soit l'appareil
      if (implanter.ligneAValider && implanter.ligne) {
        if (!windows) return boutonDeBande('implanter', 'Implanter', implanter.ligne.nom);
        const sommets = sommetsDeLaLigne();
        let longueur = 0;
        for (let i = 1; i < sommets.length; i++) longueur += Math.hypot(sommets[i].est - sommets[i - 1].est, sommets[i].nord - sommets[i - 1].nord);
        const debut = sommets[0];
        const detail = [`${formaterNombre(longueur)} m`, debut ? `Début E ${formaterNombre(debut.est)} · N ${formaterNombre(debut.nord)}` : ''].filter(Boolean).join(' · ');
        return boutonDeBande('implanter', 'Implanter la ligne', detail);
      }
      if (!implanter.ligne && implanter.pointsLigne.length >= 2) return boutonDeBande('implanter', 'Implanter', `${implanter.pointsLigne.length} points`);
      const nom = document.querySelector('#leve-direct [data-champ="nom-implantation"]')?.value.trim() || implanter.choix?.nom || '';
      const altitude = document.querySelector('#leve-direct [data-champ="altitude-implantation"]')?.value.trim() ?? '';
      if (windows && implanter.choix) {
        const c = implanter.choix;
        const detail = [`E ${formaterNombre(c.est)}`, `N ${formaterNombre(c.nord)}`, altitude ? `H ${altitude}` : ''].filter(Boolean).join(' · ');
        return boutonDeBande('implanter', nom ? `Implanter ${nom}` : 'Implanter', detail);
      }
      return boutonDeBande('implanter', 'Implanter', [nom, altitude ? `H ${altitude}` : ''].filter(Boolean).join(' · '));
    }
    // 0.167.0 : Surface : la surface choisie ; Altitude : le champ « altitude voulue » et « Alti ici ».
    if (terrain.implantation === 'surface') {
      const surface = selecteurSurfaceBande('surface-controle', 'Surface');
      return surface ? `<div class="zone-levee">${surface}</div>` : '';
    }
    if (terrain.implantation === 'altitude') {
      const champ = document.querySelector('#leve-direct [data-champ="altitude-voulue"]');
      const ici = trouver('altitude-ici');
      if (!champ || !ici) return '';
      return `<div class="zone-levee"><div class="levee-bande altitude-bande"><span class="titre-levee-bande">Altitude voulue</span>
        <input type="text" inputmode="decimal" class="champ-bande" data-nav-champ="altitude-voulue" value="${echapper(champ.value)}" placeholder="ex. 412.350" aria-label="Altitude voulue" /></div>
        <button type="button" class="bouton-enreg-bande relais-altitude-ici" data-nav="action" data-cle="altitude-ici" ${ici.disabled ? 'disabled' : ''}><span>${ICONES_LIGNE.repere} Alti ici</span></button></div>`;
    }
    const enregistrer = trouver('enregistrer');
    if (enregistrer && terrain.implantation === 'point' && implanter.cible) {
      // 0.162.0 : nom du point, E / N en tout petit et Z s'il existe dans la bande ; petit bouton « Enr. »
      // (dès Intermédiaire) à droite.
      const c = implanter.cible;
      const detail = `E ${formaterNombre(c.est)} · N ${formaterNombre(c.nord)}${c.altitude != null ? ` · Z ${formaterNombre(c.altitude)}` : ''}`;
      return `<div class="zone-cible-bande"><div class="cible-bande"><b>${echapper(c.nom ?? '')}</b><small>${echapper(detail)}</small></div>
        ${aAcces('intermediaire') ? `<button type="button" class="bouton-enreg-bande petit relais-enregistrer" data-nav="action" data-cle="enregistrer" title="Enregistrer l'implantation" aria-label="Enregistrer l'implantation" ${enregistrer.disabled ? 'aria-disabled="true"' : ''}><span>Enreg.</span></button>` : ''}</div>`;
    }
    // 0.242.0 (audit, lot 3) : Ligne / Talus en guidage : la bande dit ce qu'on guide et porte « Enreg. » (comme pour un point).
    if (enregistrer && ['ligne', 'talus'].includes(terrain.implantation) && implanter.ligne && !implanter.ligneAValider) {
      const l = implanter.ligne;
      const titre = terrain.implantation === 'talus' ? 'Talus' : 'Ligne';
      return `<div class="zone-cible-bande"><div class="cible-bande"><b>${echapper(l.nom ?? titre)}</b><small>${titre} en guidage</small></div>
        ${aAcces('intermediaire') ? `<button type="button" class="bouton-enreg-bande petit relais-enregistrer" data-nav="action" data-cle="enregistrer" title="Enregistrer" aria-label="Enregistrer" ${enregistrer.disabled ? 'aria-disabled="true"' : ''}><span>Enreg.</span></button>` : ''}</div>`;
    }
    // 0.239.0 : Point / Ligne / Talus sans choix : même barre que Surface et Altitude (liseré, zone à droite), au lieu d'un bouton qui flotte.
    const attente = { ligne: ['Ligne', 'touche une ligne'], talus: ['Talus', 'touche la ligne du talus'] }[terrain.implantation] ?? ['Point', 'touche un point'];
    return `<div class="zone-levee"><div class="levee-bande surface-bande bande-attente"><span class="titre-levee-bande">${attente[0]}</span>
      <span class="valeur-liste-bande">— ${attente[1]} —</span></div></div>`;
  }
  if (cle === 'guidage') {
    // 0.167.0 : la surface à suivre (plus « levé à suivre ») et le choix des lignes (Expert) dans la bande.
    const surface = selecteurSurfaceBande('surface-lame', 'Surface à suivre');
    if (!surface) return '';
    // 0.171.0 (maquette B) : L1 (violet, bord G) et L2 (orange, bord D) : toucher = choisir la ligne sur le plan.
    const placeEnChoix = lignesGuidage.choix;
    const boutonLigne = (place) => {
      if (!trouver(`ligne-guidage-${place}`)) return '';
      const choisie = lignesGuidage.liste.some((l) => l.place === place);
      return `<button type="button" class="bouton-enreg-bande petit relais-ligne-guidage place-${place} ${placeEnChoix === place ? 'actif' : ''}" data-nav="action" data-cle="ligne-guidage-${place}" title="Choisir la ligne L${place + 1} (bord ${place === 0 ? 'gauche' : 'droit'}) sur le plan"><span>L${place + 1}${choisie ? ' ✓' : ''}</span></button>`;
    };
    // 0.188.0 : L1 / L2 ne sont plus répétés dans la bande (seulement dans l'écran du Guidage).
    return `<div class="zone-levee">${surface}</div>`;
  }
  if (cle === 'controle') {
    const enregistrer = trouver('enregistrer');
    return enregistrer && autocontrole.cible ? boutonDeBande('enregistrer', 'Enregistrer le contrôle', autocontrole.cible.nom, enregistrer.disabled, 'Enreg.') : '';
  }
  if (cle === 'reseaux') return trouver('enregistrer-reseau') ? boutonDeBande('enregistrer-reseau', 'Enregistrer le réseau', '', false, 'Enreg.') : '';
  if (cle === 'mesure') return mesureRapideBande();
  if (cle === 'annotation') return annotationBande();
  return '';
}

/** Bouton de la zone du milieu touché. */
function agirDepuisBande(cle) {
  if (cle.startsWith('mesure-')) {
    agirMesureRapide(cle);
    return;
  }
  if (cle.startsWith('annotation-')) {
    agirAnnotation(cle);
    return;
  }
  const vrai = document.querySelector(RELAIS_BANDE[cle]);
  if (vrai?.disabled && ['prendre', 'implanter', 'enregistrer'].includes(cle)) {
    afficherMessage(raisonBoutonGrise(cle), 4000);
    return;
  }
  vrai?.click();
}

/** 0.241.0 : pourquoi « Enreg. » / « Implanter » / « Enr. » est grisé (dit au toucher). */
function raisonBoutonGrise(cle) {
  const e = etatRecepteur;
  if (!e?.connecte) return 'Enregistrement impossible : récepteur non connecté.';
  if (!e.recu) return 'Enregistrement impossible : en attente de la position du récepteur.';
  if (e.raison) return `Enregistrement impossible : ${e.raison}`;
  if (!e.autorise) return `Enregistrement impossible : ${causeRefusGnss(e) ?? 'récepteur pas prêt'}.`; // 0.408.0 (n° 50) : la vraie cause
  if (cle === 'prendre') return 'Enregistrement impossible : aucun levé en cours.';
  return 'Enregistrement impossible : choisis d\'abord un point ou une ligne à implanter.';
}

// --- Mesure rapide (0.158.0, dès Intermédiaire, demande du 08.11, formules validées) ---
// Points touchés sur le plan (accroche) ou pris au GNSS (bouton de la bande), résultats en direct sur le
// plan et sous le plan ; rien d'enregistré sauf « Enregistrer » (levé libre « LV-Mesures rapides »).
// 0.159.0 : la barre d'accroche d'Implanter (icônes), puis Libre et GNSS (lever au récepteur, appli Android).
const ACCROCHES_MESURE_EN_PLUS = {
  libre: ['Libre', 'Libre : l\'endroit touché, sans altitude', '<path d="M12 3v6M12 15v6M3 12h6M15 12h6" /><circle class="repere" cx="12" cy="12" r="2.5" />'],
  perpendiculaire: ['Perp.', 'Perpendiculaire (Expert) : touche une ligne, le point est le pied de la perpendiculaire depuis le dernier point', '<path d="M3 19h18M8 19V6" /><path d="M8 14h5v5" /><circle class="repere" cx="8" cy="5" r="2" />'],
  gnss: ['GNSS', 'Lever au récepteur : « ＋ Point » en bas', '<path d="M8.5 3.2a5 5 0 0 1 7 0" /><ellipse class="repere" cx="12" cy="9" rx="6" ry="2.6" /><path d="M6 9v1.4a6 2.6 0 0 0 12 0V9M12 13v9" />'],
};
// 0.484.0 (n° 156, réponse A « souris seulement ») : à la souris (Topo Web, Topo Bureau), les accroches objet de la Mesure
// rapide sont celles de Plans de chantier (plusieurs allumées à la fois + Ortho N S E O / Repère / angle, plan/barre-dessin.js) ;
// Centre pts, Manuel et GNSS restent des boutons à part (un seul choisi). Tablettes (Android, Topo Tablette Windows) : rien ne change.
const sourisPc = () => estSourisPc();
const MODES_UNIQUES_MESURE = ['centrepts', 'manuel', 'gnss'];
const objetsMesurePc = () => sourisPc() && !MODES_UNIQUES_MESURE.includes(mesureRapideEtat.accroche);
const barreMesure = creerBarreDessin({
  message: (t, d) => afficherMessage(t, d),
  apres: () => afficherMesureRapide(),
  modes: () => ['point', 'sommet', 'milieu', 'ligne', 'croisement', 'centre', ...(aAcces('expert') ? ['perpendiculaire'] : [])],
});
const accrochesMesure = () => (sourisPc() ? accrochesMesureTablette().filter(([cle]) => MODES_UNIQUES_MESURE.includes(cle)) : accrochesMesureTablette());
const accrochesMesureTablette = () => [
  ...MODES_ACCROCHE.map((cle) => [cle, ...ACCROCHES[cle]]),
  ['centrepts', ...ACCROCHES.centrepts], // 0.214.0 : centre de 2 ou 3 points (la Mesure rapide est dès Intermédiaire)
  // 0.162.0 : « Perp. » (Expert) : le 2e point est le pied de la perpendiculaire menée du 1er point sur la ligne touchée.
  ...(aAcces('expert') ? [['perpendiculaire', ...ACCROCHES_MESURE_EN_PLUS.perpendiculaire]] : []),
  // 0.162.2 (demande du 08.11) : la loupe « Manuel » remplace « Libre » (point visé sans altitude).
  ['manuel', ...ACCROCHES.manuel],
  ...(recepteurDisponible() ? [['gnss', ...ACCROCHES_MESURE_EN_PLUS.gnss]] : []),
];

// Accroche « Centre pts » (0.214.0) : points touchés (2 ou 3), pour Implanter › Point et la Mesure rapide.
const centrePts = { points: [] };
const centrePtsVider = () => { centrePts.points = []; };
/** Centre en cours : { est, nord, altitude } (arrondi au mm) ou null (moins de 2 points). */
function centrePtsCalcule() {
  const r = centreDePoints(centrePts.points);
  if (!r.ok) return null;
  const mm = (v) => Math.round(v * 1000) / 1000;
  return { est: mm(r.est), nord: mm(r.nord), altitude: r.altitude != null ? mm(r.altitude) : null };
}
/** Vrai si l'accroche « Centre pts » est celle de l'écran de travail (Mesure rapide ou Implanter › Point). */
function centrePtsActif() {
  return (mesureRapideActive() && mesureRapideEtat.accroche === 'centrepts')
    || (ongletContexte === 'terrain' && enImplantationDePoint() && terrain.accroche === 'centrepts' && aAcces('intermediaire'));
}
/**
 * Toucher un point pour le centre : un point du projet, sinon un sommet ou un point du plan DXF. Renvoie le centre { est, nord, altitude }
 * quand on a 2 ou 3 points, 'attente' après le 1er point, ou null (refus : message donné).
 */
function toucherCentrePoints(position, tolerance) {
  if (centrePts.points.length >= MAX_POINTS_CENTRE) {
    afficherMessage(`Centre pts : ${MAX_POINTS_CENTRE} points au maximum (touche ← pour recommencer)`, 3500);
    return null;
  }
  const trouve = accrocher('point', position, tolerance, { lignes: [], cercles: [], points: pointsDuProjet() })
    ?? accrocher('sommet', position, tolerance, avecToutesLesLignes('sommet', sourcesDesPlans(plansAccrochables(), position, tolerance)));
  if (!trouve) {
    afficherMessage('Centre pts : aucun point ni sommet sous le doigt', 3000);
    return null;
  }
  if (centrePts.points.some((q) => Math.hypot(q.est - trouve.est, q.nord - trouve.nord) < 0.0005)) {
    afficherMessage('Centre pts : ce point est déjà pris', 3000);
    return null;
  }
  centrePts.points.push({ est: trouve.est, nord: trouve.nord, altitude: trouve.altitude ?? null, nom: trouve.nom ?? '' });
  if (centrePts.points.length < 2) {
    afficherMessage('Centre pts : point 1 pris, touche le 2e (et un 3e pour le centre du cercle)', 3500);
    return 'attente';
  }
  const resultat = centreDePoints(centrePts.points);
  if (!resultat.ok) {
    centrePts.points.pop();
    afficherMessage(`Centre pts : ${resultat.raison}`, 3500);
    return null;
  }
  return centrePtsCalcule();
}

/** Vrai quand la Mesure rapide est l'écran de travail (le plan lui envoie ses touchers). */
function mesureRapideActive() {
  return ongletContexte === 'mesure-rapide' && aAcces('intermediaire');
}

/** Redessine l'écran (sous le plan), le plan et la bande. */
/** 0.540.0 (n° 206) : on a tourné la tablette : la mise en page change, on redessine ce qui en dépend. */
function quandOrientationChange() {
  ecranLeve?.redessiner?.();
  if (document.body.dataset.onglet === 'mesure-rapide') afficherMesureRapide();
  navigation?.mettreAJour?.();
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

function afficherMesureRapide() {
  const mesure = mesureRapide(mesureRapideEtat.points, { fermee: mesureRapideEtat.fermee });
  for (const [cle, n] of [['points', mesure.points.length], ['cotes', mesure.cotes.length]]) {
    mesureRapideEtat.pages[cle] = Math.min(mesureRapideEtat.pages[cle], nombreDePages(n) - 1);
  }
  if (mesureRapideEtat.accroche === 'libre') mesureRapideEtat.accroche = 'manuel';
  if (mesureRapideEtat.accroche === 'objets' && !sourisPc()) mesureRapideEtat.accroche = 'sommet'; // 0.484.0 : tablette
  document.querySelector('#mesure-rapide').innerHTML = htmlMesureRapide({
    mesure, accroche: mesureRapideEtat.accroche, accroches: accrochesMesure(), pages: mesureRapideEtat.pages,
    barre: sourisPc() ? barreMesure.html() : '', // 0.484.0 (n° 156)
    centre: mesureRapideEtat.accroche === 'centrepts' ? { points: centrePts.points.length, pret: centrePtsCalcule() != null } : null, manuel: { candidat: Boolean(mesureRapideEtat.candidat), zoom: terrain.zoomLoupe ?? 4 }, fermee: mesureRapideEtat.fermee, afficherAngles: mesureRapideEtat.angles, accrochesOuvertes: Boolean(mesureRapideEtat.accrochesOuvertes),
    enregistrees: projet.mesuresRapides ?? [], ouverteId: mesureRapideEtat.ouverteId ?? null, enCoursId: mesureRapideEtat.enCoursId ?? null,
    repliable: enPaysage(), replie: Boolean(mesureRapideEtat.replie), // 0.465.0 (n° 138)
  });
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
  navigation?.mettreAJour();
}

/** Ajoute un point à la mesure (les tableaux passent à leur dernière page). */
function ajouterPointMesure(point) {
  const mm = (valeur) => Math.round(valeur * 1000) / 1000;
  mesureRapideEtat.points.push({ nom: point.nom ?? '', est: mm(point.est), nord: mm(point.nord), altitude: point.altitude != null ? mm(point.altitude) : null });
  const mesure = mesureRapide(mesureRapideEtat.points, { fermee: mesureRapideEtat.fermee });
  mesureRapideEtat.pages = { points: nombreDePages(mesure.points.length) - 1, cotes: nombreDePages(mesure.cotes.length) - 1 };
  vibrer(30);
  afficherMesureRapide();
}

/** Toucher du plan : le point accroché (point du projet, sommet, milieu…) ou, en « Libre », l'endroit touché. */
function toucherPourMesureRapide(position, tolerance) {
  const accroche = mesureRapideEtat.accroche;
  if (objetsMesurePc() && barreMesure.attendRepere()) { // 0.484.0 : « Repère » de l'Ortho : la ligne touchée donne l'angle
    const lignes = avecToutesLesLignes('croisement', sourcesDesPlans(plansAccrochables(), position, tolerance)).lignes;
    barreMesure.choisirRepere(segmentLePlusProche(lignes, [position.est, position.nord], tolerance));
    return;
  }
  if (accroche === 'gnss') {
    afficherMessage('Accroche GNSS : touche « ＋ Point » en bas', 3000);
    return;
  }
  // 0.214.0 : centre de 2 ou 3 points ; « ✓ Ajouter le centre » l'ajoute à la mesure.
  if (accroche === 'centrepts') {
    if (toucherCentrePoints(position, tolerance)) afficherMesureRapide();
    return;
  }
  // « Manuel » : toucher le plan y pose la loupe ; « Ajouter ce point » l'ajoute à la mesure.
  if (accroche === 'manuel' || accroche === 'libre') {
    plan.loupe.placerSur(position.est, position.nord);
    return;
  }
  const r = pointAccrocheMesure(position, tolerance);
  if (r.message) {
    afficherMessage(r.message, 3000);
    return;
  }
  ajouterPointMesure(r.point);
}

/**
 * Point que prend la Mesure rapide à cet endroit, selon l'accroche (0.415.0 : commun au toucher, à la visée à la souris
 * et aux poignées) : { point: { nom, est, nord, altitude } } ou { message } (rien trouvé). Accroches sans point
 * (GNSS, Manuel, Centre pts) : { message: '' }. avant : point d'avant (perpendiculaire), le dernier par défaut.
 */
function pointAccrocheMesure(position, tolerance, avant = mesureRapideEtat.points.at(-1)) {
  const accroche = mesureRapideEtat.accroche;
  if (['gnss', 'centrepts', 'manuel', 'libre'].includes(accroche)) return { message: '' };
  if (objetsMesurePc()) { // 0.484.0 (n° 156) : accroches de la bande (plusieurs à la fois) puis Ortho, comme Plans de chantier
    const src = avecToutesLesLignes('croisement', sourcesDesPlans(plansAccrochables(), position, tolerance));
    const a = barreMesure.point({ position, tolerance, points: pointsDuProjet(), sources: src, dernier: avant ?? null });
    // 0.505.0 (n° 180, Intermédiaire) : à la souris, rien d'accroché (ou aucune accroche allumée) : le point est pris sous le clic.
    if (!a && aAcces('intermediaire')) return { point: { nom: '', est: position.est, nord: position.nord, altitude: null }, texte: 'Libre' };
    if (!a) return { message: barreMesure.accroches().size ? 'Rien à accrocher sous la souris (accroches allumées)' : 'Aucune accroche allumée : touchez Point, Sommet… en haut de la Mesure rapide' };
    const texte = a.nom || { point: 'Point', sommet: 'Sommet', milieu: 'Milieu', ligne: 'Sur ligne', croisement: 'Croisement', centre: 'Centre', perpendiculaire: 'Perpendiculaire', ortho: 'Ortho' }[a.mode] || '';
    return { point: { nom: a.nom ?? '', est: a.est, nord: a.nord, altitude: a.altitude ?? null }, texte };
  }
  if (accroche === 'perpendiculaire') {
    if (!avant) return { message: 'Perpendiculaire : pose d\'abord un premier point (autre accroche)' };
    const pied = piedPerpendiculaire(avant, position, tolerance, avecToutesLesLignes('croisement', sourcesDesPlans(plansAccrochables(), position, tolerance)).lignes);
    return pied ? { point: { nom: '', est: pied.est, nord: pied.nord, altitude: pied.altitude ?? null }, texte: 'Perpendiculaire' } : { message: 'Aucune ligne sous le doigt' };
  }
  const sources = accroche === 'point' ? { lignes: [], cercles: [], points: pointsDuProjet() } : sourcesDesPlans(plansAccrochables(), position, tolerance);
  const trouve = accrocher(accroche, position, tolerance, avecToutesLesLignes(accroche, sources));
  if (!trouve) {
    const quoi = { point: 'Aucun point du projet', sommet: 'Aucun sommet', milieu: 'Aucune ligne', ligne: 'Aucune ligne', croisement: 'Aucun croisement de lignes', centre: 'Aucun cercle' }[accroche];
    return { message: `${quoi} sous le doigt` };
  }
  const nom = accroche === 'point' ? trouve.nom : '';
  const texte = nom || { sommet: 'Sommet', milieu: 'Milieu', ligne: 'Sur ligne', croisement: 'Croisement', centre: 'Centre' }[accroche] || '';
  return { point: { nom, est: trouve.est, nord: trouve.nord, altitude: trouve.altitude ?? null }, texte };
}

/**
 * 0.449.0 (n° 99, essai pas OK : « ajoute l'accroche objet pour le point d'arc ») : le point de passage d'un arc s'accroche
 * d'abord selon l'accroche choisie ; si elle ne trouve rien (ou si c'est GNSS, Libre, Manuel, Centre pts), il prend tout seul
 * l'objet le plus utile sous le doigt : sommet, croisement, centre de cercle, milieu, point du projet, puis sur une ligne.
 */
function pointAccrocheArc(position, tolerance, avant) {
  const r = pointAccrocheMesure(position, tolerance, avant);
  if (r.point) return r;
  const sources = sourcesDesPlans(plansAccrochables(), position, tolerance);
  for (const sorte of ['sommet', 'croisement', 'centre', 'milieu', 'point', 'ligne']) {
    const source = sorte === 'point' ? { lignes: [], cercles: [], points: pointsDuProjet() } : avecToutesLesLignes(sorte, sources);
    const trouve = accrocher(sorte, position, tolerance, source);
    if (trouve) {
      const nom = sorte === 'point' ? trouve.nom : '';
      const texte = nom || { sommet: 'Sommet', milieu: 'Milieu', ligne: 'Sur ligne', croisement: 'Croisement', centre: 'Centre' }[sorte];
      return { point: { nom, est: trouve.est, nord: trouve.nord, altitude: trouve.altitude ?? null }, texte };
    }
  }
  return { message: '' };
}

/** 0.415.0 (demande n° 70) : visée à la souris en Mesure rapide (undefined ailleurs : pas de croix). 0.449.0 : arc = accroche objet. */
function survolMesureRapide(position, tolerance, options = {}) {
  if (reseauxActif() && !options.arc) return reseaux.viser(position, tolerance); // 0.455.0 (n° 128)
  if (!mesureRapideActive()) return undefined;
  if (options.arc) {
    const r = pointAccrocheArc(position, tolerance, null);
    return r.point ? { est: r.point.est, nord: r.point.nord, texte: r.texte } : null;
  }
  if (mesureRapideEtat.accroche === 'gnss') return undefined;
  const r = pointAccrocheMesure(position, tolerance);
  return r.point ? { est: r.point.est, nord: r.point.nord, texte: r.texte } : null;
}

/**
 * 0.415.0 (demande n° 70, « comme les dessins ») : poignées de la Mesure rapide : glisser un point le déplace (accroché
 * selon l'accroche, sinon là où on lâche) ; « + » au milieu d'un côté ajoute un point entre les deux.
 */
function poigneesMesureRapide() {
  if (!mesureRapideActive() || mesureRapideEtat.points.length === 0) return null;
  const mm = (v) => Math.round(v * 1000) / 1000;
  const placer = (ici, tolerance, avant) => {
    const r = tolerance != null ? pointAccrocheMesure(ici, tolerance, avant) : {};
    return r.point ?? { nom: '', est: ici.est, nord: ici.nord, altitude: null };
  };
  const fini = () => {
    const mesure = mesureRapide(mesureRapideEtat.points, { fermee: mesureRapideEtat.fermee });
    mesureRapideEtat.pages = { points: Math.min(mesureRapideEtat.pages.points, nombreDePages(mesure.points.length) - 1), cotes: Math.min(mesureRapideEtat.pages.cotes, nombreDePages(mesure.cotes.length) - 1) };
    afficherMesureRapide();
  };
  return {
    points: mesureRapideEtat.points,
    ferme: mesureRapideEtat.fermee,
    arcs: true, // 0.429.0 (n° 99) : « + » maintenu = arc
    quandDeplacer: (i, ici, tolerance) => {
      const p = placer(ici, tolerance, mesureRapideEtat.points[i - 1]);
      const arc = mesureRapideEtat.points[i]?.arc; // 0.429.0 : l'arc qui part de ce point reste
      mesureRapideEtat.points[i] = { nom: p.nom ?? '', est: mm(p.est), nord: mm(p.nord), altitude: p.altitude != null ? mm(p.altitude) : null, ...(arc ? { arc } : {}) };
      fini();
    },
    // 0.429.0 (n° 99) : « + » maintenu puis glissé (ou poignée ronde d'un arc) : le côté i → i + 1 devient un arc qui passe par
    // le point lâché ; lâché presque sur la droite (à moins de 1 % de la longueur du côté) : le côté redevient droit.
    quandCourber: (i, ici, tolerance) => {
      const pts = mesureRapideEtat.points;
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if (!a || !b) return;
      const r = tolerance != null ? pointAccrocheArc(ici, tolerance, a) : {}; // 0.449.0 : accroche objet
      const p = r.point ?? { nom: '', est: ici.est, nord: ici.nord, altitude: null };
      const corde = Math.hypot(b.est - a.est, b.nord - a.nord);
      const ecartDroite = corde > 0 ? Math.abs((b.est - a.est) * (p.nord - a.nord) - (b.nord - a.nord) * (p.est - a.est)) / corde : 0;
      const droit = corde === 0 || ecartDroite < corde * 0.01;
      pts[i] = { ...a, arc: droit ? undefined : { est: mm(p.est), nord: mm(p.nord) } };
      if (droit) afficherMessage('Côté redevenu droit', 2000);
      vibrer(30);
      fini();
    },
    quandInserer: (i, ici, tolerance) => {
      // 0.429.0 : un point ajouté sur un arc le coupe en deux côtés droits.
      if (mesureRapideEtat.points[i - 1]?.arc) mesureRapideEtat.points[i - 1] = { ...mesureRapideEtat.points[i - 1], arc: undefined };
      const p = placer(ici, tolerance, mesureRapideEtat.points[i - 1]);
      mesureRapideEtat.points.splice(i, 0, { nom: p.nom ?? '', est: mm(p.est), nord: mm(p.nord), altitude: p.altitude != null ? mm(p.altitude) : null });
      vibrer(30);
      fini();
    },
  };
}

/**
 * Bande du bas de la Mesure rapide (appli Android, accroche GNSS) : « ＋ Point », prêt en RTK fixe
 * avec l'inclinaison prête (validé le 08.11 : seulement le fixe).
 */
function mesureRapideBande() {
  const n = mesureRapideEtat.points.length;
  const dernier = mesureRapideEtat.points.at(-1);
  const gnss = recepteurDisponible() && mesureRapideEtat.accroche === 'gnss';
  const pret = Boolean(etatRecepteur?.connecte && etatRecepteur.recu && etatRecepteur.position && etatRecepteur.qualite === 4 && etatRecepteur.inclinaisonPrete);
  // 0.171.0 : Retirer (nom du dernier point ; « Annuler » avant la 0.408.0), Tout effacer (« RAZ » avant la 0.408.0), Export (qui propose aussi d'enregistrer dans le levé), puis tout à droite
  // « ＋ Point (Vol −) » = le point GNSS. 0.435.0 (n° 103) : « Enreg. » (enregistrer la mesure, dès 2 points) est
  // dans la bande ; son petit texte = le nom de la mesure enregistrée qu'on modifie.
  const enCours = mesureRapideEtat.enCoursId ? (projet.mesuresRapides ?? []).find((m) => m.id === mesureRapideEtat.enCoursId) : null;
  const bouton = (cle, classe, titre, detail = '', desactive = false, court = null) => `<button type="button" class="bouton-bande-mesure ${classe}" data-nav="action" data-cle="${cle}" ${desactive ? 'disabled' : ''}>
      <span>${court ? `<span class="t-long">${echapper(titre)}</span><span class="t-court">${echapper(court)}</span>` : echapper(titre)}</span>${detail ? `<small>${echapper(detail)}</small>` : ''}</button>`;
  return `<div class="boutons-bande-mesure">
    ${bouton('mesure-annuler', 'annuler', '↶ Retirer', dernier ? (dernier.nom || `point ${n}`) : '', n === 0)}
    ${bouton('mesure-raz', 'raz', 'Tout effacer', '', n === 0)}
    ${bouton('mesure-export', 'export', 'Export', '', n === 0)}
    ${bouton('mesure-enreg', 'enreg-mesure', 'Enreg.', enCours ? enCours.nom : '', n < 2)}
    ${gnss ? bouton('mesure-gnss', 'relais-mesure-gnss', (estDansAppliWindows() ? '＋ Point' : '＋ Point (Vol −)'), pret ? '' : causeCourteRefusGnss(etatRecepteur), !pret, '＋ Point') : ''}
  </div>`;
}

/** Retire le dernier point de la mesure. */
function annulerDernierPointMesure() {
  mesureRapideEtat.points.pop();
  // 0.429.0 (n° 99) : l'arc du côté vers le point retiré n'a plus de sens.
  const dernier = mesureRapideEtat.points.at(-1);
  if (dernier?.arc) mesureRapideEtat.points[mesureRapideEtat.points.length - 1] = { ...dernier, arc: undefined };
  afficherMesureRapide();
}

/** Remise à zéro de la mesure. */
/** 0.408.0 (n° 52) : « Tout effacer » (l'ancien « RAZ ») demande avant de vider la mesure. */
async function remettreMesureAZero() {
  const n = mesureRapideEtat.points.length;
  if (n > 0) {
    const choix = await demanderChoix({ titre: `Effacer ${n > 1 ? `les ${n} points` : 'le point'} de la mesure ?`, boutons: [{ cle: 'oui', texte: 'Tout effacer', principal: true }, { cle: 'non', texte: 'Garder' }] });
    if (choix !== 'oui') return;
  }
  centrePtsVider();
  mesureRapideEtat.points = [];
  mesureRapideEtat.enCoursId = null; // 0.416.0 : on n'est plus en train de modifier une mesure enregistrée
  mesureRapideEtat.fermee = true;
  mesureRapideEtat.pages = { points: 0, cotes: 0 };
  afficherMesureRapide();
}

function agirMesureRapide(cle) {
  if (cle === 'mesure-annuler') return annulerDernierPointMesure();
  if (cle === 'mesure-raz') return remettreMesureAZero();
  if (cle === 'mesure-export') return exporterMesureRapide();
  if (cle === 'mesure-enreg') return enregistrerMesureDansProjet();
  if (cle !== 'mesure-gnss') return undefined;
  // 0.214.0 : point moyen d'une mesure de durée (déjà vérifié à chaque lecture), sinon la position en direct.
  const moyen = consommerPointMoyen();
  const position = moyen ?? (etatRecepteur?.connecte && etatRecepteur.recu ? etatRecepteur.position : null);
  if (!moyen && (!position || etatRecepteur.qualite !== 4 || !etatRecepteur.inclinaisonPrete)) {
    refuser(`Point GNSS refusé : ${causeRefusGnss(etatRecepteur) ?? 'récepteur pas prêt'}`);
    return undefined;
  }
  if (!moyen && correctionsTropAnciennes(etatRecepteur.ageCorrections)) {
    refuser(`Point GNSS refusé : corrections trop anciennes (${Math.round(etatRecepteur.ageCorrections)} s, 2 s au plus)`);
    return undefined;
  }
  ajouterPointMesure({ est: position.est, nord: position.nord, altitude: position.altitude ?? null });
  return undefined;
}

// --- Annotation (0.177.0, Intermédiaire et Expert, demande du 09.11 ; bandeau comme Lever : 0.179.0) ---
// Un point posé sur le plan (loupe), pris au récepteur (GNSS) ou au GPS de la tablette (précision 3 m au plus, réglable),
// avec un nom (ID tapé, « Annot-n » au départ), une remarque et des photos (dessin possible dessus). Rangé dans la
// liste du jour « Annot-AAAAMMJJ » (voir topo/annotation.js). Bandeau fixe en bas : photo | ↶ | ID + remarque | Enreg. point.
const annotationEtat = {
  mode: null, // 'loupe' quand « Manuel » est choisi dans la bande
  position: null, // position prise { est, nord, altitude, source, precision }, ou null
  nom: '', // ID tapé ('' = nom proposé)
  remarque: '',
  photos: [], // photos du prochain point (pas encore rangées)
  fiche: null, // point enregistré rouvert { nom, est, nord, altitude, source, precision, remarques }
  reglages: false,
  tri: 'recent', // 'recent' | 'ancien'
};

/** Vrai quand l'Annotation est l'écran de travail. */
function annotationActive() {
  return ongletContexte === 'annotation' && aAcces('intermediaire');
}

const precisionTabletteMax = () => terrain.precisionTablette ?? PRECISION_TABLETTE_DEPART;
const arrondirMm = (valeur) => Math.round(valeur * 1000) / 1000;

/** Texte et état du GPS de la tablette (précision en direct). */
function etatTabletteAnnotation() {
  if (!positionTablette) return { ok: false, texte: 'Pas de position GPS de la tablette' };
  const precision = positionTablette.precision;
  const ok = precisionSuffisante(precision, precisionTabletteMax());
  return { ok, texte: `Précision ±${Number.isFinite(precision) ? formaterNombre(precision) : '?'} m · ${ok ? 'assez précis' : `il faut ${formaterNombre(precisionTabletteMax())} m ou mieux`}` };
}

/** Précision du GPS de la tablette mise à jour sans redessiner l'écran (5 fois par seconde) ; la bande suit. */
function majPrecisionAnnotation() {
  if (!annotationActive()) return;
  const texte = document.querySelector('#annotation [data-champ="precision-tablette"]');
  const etat = etatTabletteAnnotation();
  if (texte && texte.textContent !== etat.texte) texte.textContent = etat.texte;
  navigation?.mettreAJour();
}

/** Pourquoi le bouton GNSS est grisé (texte court), ou '' s'il est utilisable. */
function raisonGnssAnnotation() {
  if (!recepteurDisponible()) return 'Topo Android';
  if (!etatRecepteur?.connecte) return 'non connecté';
  if (!etatRecepteur.recu || !etatRecepteur.position) return 'pas de position';
  if (etatRecepteur.qualite !== 4) return 'pas en RTK fixe';
  if (!etatRecepteur.inclinaisonPrete) return 'incl. non prête';
  return '';
}

/** Pourquoi le bouton GPS tablette est grisé (texte court), ou '' s'il est utilisable. */
function raisonTabletteAnnotation() {
  if (!recepteurDisponible()) return 'Topo Android';
  if (!positionTablette) return 'pas de GPS';
  const precision = positionTablette.precision;
  if (!precisionSuffisante(precision, precisionTabletteMax())) return `±${Number.isFinite(precision) ? Math.ceil(precision) : '?'} m, ${precisionTabletteMax()} m voulu`;
  return '';
}

/**
 * Bande du bas d'Annotation (0.178.0) : trois boutons à droite du bouton d'application, Manuel / GNSS / GPS tablette
 * (grisés avec la raison écrite dessous quand ils ne sont pas utilisables). Enreg. point est dans le bandeau.
 */
function annotationBande() {
  const bouton = (cle, classe, titre, raison, icone = '') => `<button type="button" class="bouton-bande-mesure ${classe}" data-nav="action" data-cle="${cle}" ${raison ? 'disabled' : ''} aria-pressed="${classe.includes('actif')}">
      <span>${icone}${echapper(titre)}</span>${raison ? `<small>${echapper(raison)}</small>` : ''}</button>`;
  return `<div class="boutons-bande-mesure boutons-bande-annotation">
    ${bouton('annotation-manuel', annotationEtat.mode === 'loupe' ? 'manuel actif' : 'manuel', 'Manuel', '', ICONES_SOURCE.loupe)}
    ${bouton('annotation-gnss', annotationEtat.mode === 'gnss' ? 'gnss actif' : 'gnss', 'GNSS', raisonGnssAnnotation(), ICONES_SOURCE.gnss)}
    ${bouton('annotation-tablette', annotationEtat.mode === 'tablette' ? 'tablette actif' : 'tablette', 'GPS tablette', raisonTabletteAnnotation(), ICONES_SOURCE.tablette)}
  </div>`;
}

/** Bouton de la bande touché : Manuel (loupe), GNSS ou GPS tablette. */
function agirAnnotation(cle) {
  lireBandeauAnnotation();
  // 0.322.0 : le mode actif est toujours connu (loupe / gnss / tablette) et une position prise autrement est oubliée :
  // « Enreg. point » ne montre jamais « GNSS » quand on est en Manuel (retour du 26.11).
  const source = { 'annotation-manuel': 'loupe', 'annotation-gnss': 'gnss', 'annotation-tablette': 'tablette' }[cle];
  if (!source) return;
  if (annotationEtat.position?.source !== source) annotationEtat.position = null;
  annotationEtat.mode = source;
  if (cle === 'annotation-manuel') afficherAnnotation();
  else {
    if (cle === 'annotation-gnss') prendreGnssAnnotation();
    else prendreTabletteAnnotation();
    afficherAnnotation(); // le mode actif est montré même si la prise est refusée
  }
}

/** Recopie l'ID et la remarque tapés dans le bandeau (avant tout redessin). */
function lireBandeauAnnotation() {
  const nom = document.querySelector('#annotation [data-champ="nom-annotation"]');
  const remarque = document.querySelector('#annotation [data-champ="remarque-annotation"]');
  if (nom) annotationEtat.nom = nom.value;
  if (remarque) annotationEtat.remarque = remarque.value;
}

/** Nom proposé pour le prochain point (« Annot-n »). */
const nomProposeAffiche = () => nomProposeAnnotation(projet, nomsDuProjet(projet));

/** Recopie les remarques tapées dans la fiche du point rouvert. */
function lireFicheAnnotation() {
  const fiche = annotationEtat.fiche;
  const champs = [...document.querySelectorAll('#annotation [data-champ="remarque"]')];
  if (fiche && champs.length > 0) fiche.remarques = champs.map((c) => c.value);
}

/** Photos du point rouvert (celles de sa liste). */
function photosDeLaFicheAnnotation() {
  const fiche = annotationEtat.fiche;
  if (!fiche) return [];
  return (trouverAnnotation(projet, fiche.nom)?.liste.photos ?? []).filter((p) => p.point === fiche.nom);
}

function afficherAnnotation() {
  // Triées par date : la plus récente d'abord (ou l'ancienne d'abord, bouton « Trier par date »).
  const sens = annotationEtat.tri === 'recent' ? -1 : 1;
  const liste = listesAnnotation(projet).flatMap((l) => (projet.leves.find((v) => v.id === l.leveId)?.points ?? []).map((p) => ({ l, p })))
    .sort((a, b) => sens * String(a.p.annotation?.le ?? '').localeCompare(String(b.p.annotation?.le ?? ''))).map(({ l, p }) => ({
      nom: p.nom, source: p.annotation?.source, remarques: p.annotation?.remarques?.length ?? 0, date: dateHeure(p.annotation?.le),
      photos: (l.photos ?? []).filter((ph) => ph.point === p.nom).length, premiere: p.annotation?.remarques?.[0] ?? '', dossiers: sousDossiersEffectifs(projet, l, 'autre').join(', '),
    }));
  const dernier = dernierAnnotation(projet);
  // 0.242.0 (audit, lot 3) : fiche ouverte = le bandeau « nom / remarque / Enreg. point » se cache (il couvrait les boutons de la fiche).
  document.body.classList.toggle('fiche-annotation-ouverte', Boolean(annotationEtat.fiche));
  document.querySelector('#annotation').innerHTML = `${htmlAnnotation({
    mode: annotationEtat.mode, fiche: annotationEtat.fiche, photos: photosDeLaFicheAnnotation(),
    manuel: { zoom: terrain.zoomLoupe ?? 4 },
    tablette: { ...etatTabletteAnnotation(), maximum: precisionTabletteMax() }, liste, reglages: annotationEtat.reglages, tri: annotationEtat.tri,
  })}${htmlBandeauAnnotation({
    nom: annotationEtat.nom, remarque: annotationEtat.remarque, photos: annotationEtat.photos.length,
    position: annotationEtat.position, dernier: dernier?.nom ?? '', mode: annotationEtat.mode,
  })}`;
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
  navigation?.mettreAJour();
}

/** Annotation la plus proche du toucher (à « tolerance » mètres au plus), ou null. */
function annotationSousLeDoigt(position, tolerance) {
  let meilleure = null;
  let distanceMin = Math.max(tolerance ?? 0, 0);
  for (const liste of listesAnnotation(projet)) {
    for (const point of projet.leves.find((l) => l.id === liste.leveId)?.points ?? []) {
      const distance = Math.hypot(point.est - position.est, point.nord - position.nord);
      if (distance <= distanceMin) {
        distanceMin = distance;
        meilleure = point;
      }
    }
  }
  return meilleure;
}

/** Position du prochain point (mode Loupe : à chaque doigt levé ; GNSS / Tablette : au toucher du bouton). */
function poserPositionAnnotation({ est, nord, altitude, source, precision }) {
  const avant = annotationEtat.position;
  annotationEtat.position = { est: arrondirMm(est), nord: arrondirMm(nord), altitude: altitude != null ? arrondirMm(altitude) : null, source, precision: precision ?? null };
  // Redessin seulement si le bouton Enreg. point change (première position, ou autre façon de la prendre).
  if (!avant || avant.source !== source) {
    lireBandeauAnnotation();
    afficherAnnotation();
  }
}

function prendreGnssAnnotation() {
  // 0.214.0 : point moyen d'une mesure de durée, sinon la position en direct (corrections de 2 s au plus).
  const moyen = consommerPointMoyen();
  const position = moyen ?? (etatRecepteur?.connecte && etatRecepteur.recu ? etatRecepteur.position : null);
  if (!moyen && (!position || etatRecepteur.qualite !== 4 || !etatRecepteur.inclinaisonPrete)) {
    refuser(`Point GNSS refusé : ${causeRefusGnss(etatRecepteur) ?? 'récepteur pas prêt'}`);
    return;
  }
  if (!moyen && correctionsTropAnciennes(etatRecepteur.ageCorrections)) {
    refuser(`Point GNSS refusé : corrections trop anciennes (${Math.round(etatRecepteur.ageCorrections)} s, 2 s au plus)`);
    return;
  }
  vibrer(30);
  poserPositionAnnotation({ est: position.est, nord: position.nord, altitude: position.altitude ?? null, source: 'gnss', precision: moyen?.precisionH ?? etatRecepteur.precisionH ?? null });
}

function prendreTabletteAnnotation() {
  if (!positionTablette) {
    refuser('Pas de position GPS de la tablette');
    return;
  }
  if (!precisionSuffisante(positionTablette.precision, precisionTabletteMax())) {
    refuser(`GPS de la tablette trop imprécis (±${formaterNombre(positionTablette.precision)} m) : ${formaterNombre(precisionTabletteMax())} m ou mieux`);
    return;
  }
  vibrer(30);
  poserPositionAnnotation({ est: positionTablette.est, nord: positionTablette.nord, altitude: null, source: 'tablette', precision: positionTablette.precision });
}

/** « Enreg. point » du bandeau : le point (ID, remarque, photos, position prise) entre dans la liste du jour. */
function enregistrerAnnotation() {
  if (refuserEnLectureSeule()) return;
  lireBandeauAnnotation();
  const position = annotationEtat.position;
  if (!position) {
    refuser('Prends d\'abord une position (Manuel, GNSS ou GPS tablette)');
    return;
  }
  const resultat = ajouterAnnotation(projet, { ...position, appareil: nomDeLAppareil(), nom: annotationEtat.nom, remarques: [annotationEtat.remarque], photos: annotationEtat.photos }, nomsDuProjet(projet));
  if (resultat.erreur) {
    refuser(resultat.erreur);
    return;
  }
  vibrer(40);
  afficherMessage(`${resultat.point.nom} enregistré`);
  Object.assign(annotationEtat, { position: null, nom: '', remarque: '', photos: [] });
  modifie();
  afficherAnnotation();
}

/** ↶ : efface le dernier point enregistré (avec ses remarques et photos : demande avant s'il en a). */
async function effacerDernierAnnotation() {
  const dernier = dernierAnnotation(projet);
  if (!dernier || refuserEnLectureSeule()) return;
  const trouve = trouverAnnotation(projet, dernier.nom);
  const contenu = (dernier.annotation?.remarques?.length ?? 0) > 0 || (trouve?.liste.photos ?? []).some((p) => p.point === dernier.nom);
  if (contenu) {
    const choix = await demanderChoix({ titre: `Effacer ${dernier.nom} ?`, texte: 'Le point, ses remarques et ses photos seront enlevés.', boutons: [{ cle: 'oui', texte: 'Effacer', principal: true }, { cle: 'non', texte: 'Garder' }] });
    if (choix !== 'oui') return;
  }
  supprimerAnnotation(projet, dernier.nom);
  if (annotationEtat.fiche?.nom === dernier.nom) annotationEtat.fiche = null;
  afficherMessage(`${dernier.nom} effacé`);
  modifie();
  afficherAnnotation();
}

/** Après une photo : l'éditeur de dessin s'ouvre tout de suite (cercle, flèche, trait) ; fermé sans dessin, la photo reste telle quelle. */
async function dessinerSurPhoto(photo) {
  const dessins = await ouvrirEditeurDessin(photo, photo.dessins ?? []);
  if (dessins?.length > 0) photo.dessins = dessins;
}

/** Photos prises avec l'appareil du bandeau : rangées avec le prochain point, après le dessin éventuel. */
async function ajouterPhotosBandeauAnnotation(fichiers) {
  if (fichiers.length === 0) return;
  lireBandeauAnnotation();
  afficherMessage('Préparation de la photo…', null);
  const erreurs = [];
  const prises = [];
  for (const fichier of fichiers) {
    try {
      prises.push(await preparerPhoto(fichier));
    } catch (erreur) {
      erreurs.push(`${fichier.name} : ${erreur.message}`);
    }
  }
  if (erreurs.length > 0) afficherMessage(`Photo refusée. ${erreurs.join(' ; ')}`, 8000);
  else afficherMessage(`${prises.length} photo(s) prise(s)`);
  for (const photo of prises) {
    annotationEtat.photos.push(photo);
    afficherAnnotation();
    await dessinerSurPhoto(photo);
  }
  afficherAnnotation();
}

/**
 * 0.416.0 (demande n° 78) : « Photo GPS » : la position GPS écrite dans la photo (EXIF) devient la position du prochain
 * point (MN95 par les formules approchées de swisstopo, ~1 m ; le GPS du téléphone est à quelques mètres), le plan s'y
 * centre et la photo va avec le point ; « Enreg. point » l'enregistre comme les autres.
 */
async function importerPhotoGpsAnnotation(fichier) {
  let octets;
  try {
    octets = new Uint8Array(await fichier.arrayBuffer());
  } catch {
    afficherMessage(`Photo illisible : ${fichier.name}`, 5000);
    return;
  }
  const position = positionPhotoMn95(gpsDeLaPhoto(octets));
  if (position.erreur) {
    afficherMessage(`${fichier.name} : ${position.erreur} (activer la localisation de l'appareil photo, ou placer le point en Manuel)`, 7000);
    return;
  }
  poserPositionAnnotation({ ...position, altitude: null, source: 'photo', precision: null });
  plan.cadrerSur([{ est: position.est - 20, nord: position.nord - 20 }, { est: position.est + 20, nord: position.nord + 20 }]);
  await ajouterPhotosBandeauAnnotation([fichier]);
  lireBandeauAnnotation();
  afficherAnnotation();
}

/** Encadré posé sur le plan quand on touche une annotation (nom, date, remarques, photos). */
function fermerEncadreAnnotation() {
  document.querySelector('#encadre-annotation-plan')?.remove();
}
function montrerEncadreAnnotation(nom) {
  const trouve = trouverAnnotation(projet, nom);
  fermerEncadreAnnotation();
  if (!trouve) return;
  const { point, liste } = trouve;
  const boite = document.createElement('div');
  boite.id = 'encadre-annotation-plan';
  boite.innerHTML = htmlEncadreAnnotation({
    nom, date: dateHeure(point.annotation?.le), remarques: point.annotation?.remarques ?? [],
    photos: (liste.photos ?? []).filter((p) => p.point === nom),
  });
  const zone = document.querySelector('.panneau-plan')?.getBoundingClientRect();
  boite.style.cssText = `position: fixed; z-index: 40; left: 8px; right: 8px; bottom: ${Math.max(8, window.innerHeight - (zone?.bottom ?? window.innerHeight) + 34)}px; top: 8px; display: flex; justify-content: center; align-items: flex-end; pointer-events: none;`;
  boite.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('[data-action]');
    if (!bouton) return;
    if (bouton.dataset.action === 'fermer-encadre') fermerEncadreAnnotation();
    else if (bouton.dataset.action === 'photo-encadre') montrerPhoto(bouton.dataset.id);
    else if (bouton.dataset.action === 'modifier-encadre') {
      fermerEncadreAnnotation();
      if (ongletContexte !== 'annotation') afficherOnglet('annotation');
      ouvrirAnnotation(nom);
    }
  });
  document.body.append(boite);
}

/**
 * 0.225.0 (Intermédiaire) : Plan › Geler / Isoler. On touche des éléments du plan (orange ; retoucher = retirer),
 * puis « Valider » : Geler cache leurs calques, Isoler ne garde que leurs calques. « Tout réafficher » : sans toucher.
 */
const selectionCalques = { mode: null, elements: [] };
function fermerBarreSelectionCalques() {
  document.querySelector('#barre-selection-calques')?.remove();
  selectionCalques.mode = null;
  selectionCalques.elements = [];
  plan.definirSelectionCalques(false, []);
}
function choisirCalques(mode) {
  fermerFichePoint();
  fermerBarreSelectionCalques();
  if (!aAcces('intermediaire')) return;
  if (mode === 'reafficher') {
    const remis = reafficherTousLesCalques(projet.plansDxf ?? []);
    affichageModifie();
    afficherMessage(remis > 0 ? `${remis} calque${remis > 1 ? 's' : ''} réaffiché${remis > 1 ? 's' : ''}` : 'Tous les calques sont déjà affichés', 3000);
    return;
  }
  selectionCalques.mode = mode;
  plan.definirSelectionCalques(true, []);
  const boite = document.createElement('div');
  boite.id = 'barre-selection-calques';
  const zone = document.querySelector('.panneau-plan')?.getBoundingClientRect();
  boite.style.cssText = `position: fixed; z-index: 40; left: 8px; right: 8px; bottom: ${Math.max(8, window.innerHeight - (zone?.bottom ?? window.innerHeight) + 34)}px; top: 8px; display: flex; justify-content: center; align-items: flex-end; pointer-events: none;`;
  boite.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('[data-action]');
    if (!bouton) return;
    if (selectionCalques.mode === 'touche' && actionCalqueTouche(bouton)) return;
    if (bouton.dataset.action === 'valider-calques' && selectionCalques.elements.length > 0) {
      const caches = appliquerGelIsolement(projet.plansDxf ?? [], selectionCalques.elements, selectionCalques.mode);
      const texte = selectionCalques.mode === 'geler' ? 'gelé' : 'isolé';
      fermerBarreSelectionCalques();
      affichageModifie();
      afficherMessage(`Calques ${texte}s (${caches} masqué${caches > 1 ? 's' : ''}) · Plan › ↺ Tout réafficher pour les remettre`, 5000);
    } else if (bouton.dataset.action === 'annuler-calques') fermerBarreSelectionCalques();
  });
  // 0.473.0 (n° 141) : « Autre… » = choix libre de la couleur du calque touché.
  boite.addEventListener('change', (evenement) => {
    const champ = evenement.target.closest('[data-couleur-libre]');
    if (champ && selectionCalques.mode === 'touche') colorerCalqueTouche(champ.value);
  });
  document.body.append(boite);
  majBarreSelectionCalques();
}

// 0.473.0 (n° 141, maquette A1) : Plan › « Calque touché » : on touche un trait d'un plan, une petite fenêtre montre son calque :
// couleur du calque (tous ses objets), Isoler, Geler, Masquer. Réglages d'affichage seulement (le fichier DXF ne change pas).
/** Calque du projet (projet.plansDxf) de l'élément touché, ou null. */
function calqueDuToucher(trouve) {
  return projet.plansDxf?.find((p) => p.id === trouve?.planId)?.calques?.[trouve.calque] ?? null;
}
/** Couleur choisie pour le calque touché : pour tous ses objets (forcee, voir dxf-canvas.js). */
function colorerCalqueTouche(couleur) {
  const calque = calqueDuToucher(selectionCalques.elements[0]);
  if (!calque || !/^#[0-9a-f]{6}$/i.test(couleur)) return;
  calque.couleur = couleur;
  calque.forcee = true;
  modifie();
  majBarreSelectionCalques();
}
/** Un bouton de la fenêtre du calque touché ; vrai s'il a été traité. */
function actionCalqueTouche(bouton) {
  const action = bouton.dataset.action;
  const trouve = selectionCalques.elements[0];
  if (action === 'annuler-calques') {
    fermerBarreSelectionCalques();
    return true;
  }
  if (action === 'couleur-calque') {
    colorerCalqueTouche(bouton.dataset.couleur);
    return true;
  }
  if (!trouve || !['isoler-calque', 'geler-calque', 'masquer-calque'].includes(action)) return false;
  if (action === 'masquer-calque') {
    const calque = calqueDuToucher(trouve);
    if (calque) calque.visible = false;
  } else appliquerGelIsolement(projet.plansDxf ?? [], [trouve], action === 'isoler-calque' ? 'isoler' : 'geler');
  fermerBarreSelectionCalques();
  affichageModifie();
  afficherMessage(messageCalqueTouche(trouve.calqueNom, action), 4000);
  return true;
}
function majBarreSelectionCalques() {
  const boite = document.querySelector('#barre-selection-calques');
  if (!boite) return;
  // 0.476.0 (n° 124) : même fenêtre que dans Plans de chantier, Plateformes et Métré (plan/fenetre-calques.js).
  boite.innerHTML = htmlFenetreCalques({ mode: selectionCalques.mode, elements: selectionCalques.elements, couleur: calqueDuToucher(selectionCalques.elements[0])?.couleur });
}
/** Un toucher du plan pendant le choix : ajoute l'élément le plus proche, ou le retire s'il est déjà choisi. */
function toucherSelectionCalques(position, tolerance) {
  const trouve = calqueSousLeDoigt(plansDuProjet(), position, tolerance);
  if (!trouve) return;
  // 0.473.0 (n° 141) : « Calque touché » = un seul élément à la fois ; toucher un autre trait change de calque.
  if (selectionCalques.mode === 'touche') {
    selectionCalques.elements = [trouve];
    plan.definirSelectionCalques(true, [trouve.forme]);
    majBarreSelectionCalques();
    return;
  }
  const deja = selectionCalques.elements.findIndex((e) => e.cle === trouve.cle);
  if (deja >= 0) selectionCalques.elements.splice(deja, 1);
  else selectionCalques.elements.push(trouve);
  plan.definirSelectionCalques(true, selectionCalques.elements.map((e) => e.forme));
  majBarreSelectionCalques();
}

/** Ferme la fiche d'un point touché sur le plan (0.220.0). */
function fermerFichePoint() {
  document.querySelector('#fiche-point-plan')?.remove();
  fermerChoixSousLeDoigt();
}

// 0.475.0 (n° 149, maquette B1) : plusieurs éléments sous le doigt (points très proches, point posé sur un trait d'un plan) :
// une petite liste près du doigt pour choisir ce qu'on ouvre (fiche du point, ou fenêtre du calque dès Intermédiaire).
// Un seul élément : sa fiche s'ouvre tout de suite, comme avant. Rien n'est modifié.
let surlignageChoix = false;
function fermerChoixSousLeDoigt() {
  document.querySelector('#choix-sous-doigt')?.remove();
  if (surlignageChoix && !selectionCalques.mode) plan.definirSelectionCalques(false, []);
  surlignageChoix = false;
}
// 0.476.0 (n° 124) : pastilles des dossiers d'un plan dans le menu Plan des applis plein écran (même menu que Lever) :
// les toucher ouvre la même fenêtre de cases que dans Lever.
document.addEventListener('click', (ev) => {
  const cible = ev.target.closest?.('.pastilles-chantier [data-dossiers-de]');
  if (cible) choisirDossiersDeLElement(cible.dataset.dossiersDe);
});
// Toucher ailleurs que dans la liste la ferme.
document.addEventListener('pointerdown', (ev) => {
  const boite = document.querySelector('#choix-sous-doigt');
  if (boite && !boite.contains(ev.target)) fermerChoixSousLeDoigt();
}, true);
/** Éléments sous le doigt : [{ genre: 'point' | 'calque', point?, trouve?, nom, detail, forme }] (points en double retirés). */
function elementsSousLeDoigt(point, sousLeDoigt) {
  const vus = new Set();
  const elements = [];
  for (const p of sousLeDoigt?.tous?.length ? sousLeDoigt.tous : point ? [point] : []) {
    const cle = `${p.nom}|${p.est}|${p.nord}`;
    if (vus.has(cle)) continue;
    vus.add(cle);
    const liste = projet.leves.find((l) => l.points.some((q) => q.nom === p.nom && q.est === p.est && q.nord === p.nord));
    const detail = liste?.nom ?? (p.annotation ? 'Annotation' : 'Point');
    elements.push({ genre: 'point', point: p, nom: p.nom || 'Point sans nom', detail, bulle: `Point ${p.nom || 'sans nom'} · ${detail}`, forme: { type: 'point', est: p.est, nord: p.nord } });
  }
  // 0.477.0 (n° 149, « pas dxf et autres ? ») : aussi tous les calques des plans touchés (DXF, cadastre…), même sans point.
  if (sousLeDoigt?.terrain && aAcces('intermediaire')) {
    for (const trouve of calquesSousLeDoigt(plansDuProjet(), sousLeDoigt.terrain, sousLeDoigt.tolerance)) {
      elements.push({ genre: 'calque', trouve, ...textesCalque(trouve, plansDuProjet().find((x) => x.id === trouve.planId)), forme: trouve.forme });
    }
  }
  return elements.slice(0, 8);
}
/** La fenêtre « Calque touché » (0.473.0), déjà réglée sur cet élément (trouve : voir calqueSousLeDoigt). */
function ouvrirCalqueTouche(trouve) {
  choisirCalques('touche');
  selectionCalques.elements = [trouve];
  plan.definirSelectionCalques(true, [trouve.forme]);
  majBarreSelectionCalques();
}
/** Un point touché sur le plan : sa fiche, ou le choix s'il y a plusieurs éléments. Vrai si quelque chose s'est ouvert. */
function toucherPointDuPlan(point, sousLeDoigt) {
  fermerChoixSousLeDoigt();
  if (raccordementPlan && toucherPourRaccorder(point)) return true; // 0.517.0 (n° 185) : « Raccorder sur le plan »
  if (posePiece && toucherPourPiece(sousLeDoigt)) return true; // 0.520.0 (n° 188) : « Poser une pièce »
  if (insertionSurPlan) { // 0.539.0 (n° 203) : « Point entre 2 points » : on touche le segment
    toucherPourInsertion(sousLeDoigt);
    return true;
  }
  if (regleAToucher && toucherPointEtiquette(point)) return true; // 0.506.0 (n° 179) : « Toucher des points »
  const elements = elementsSousLeDoigt(point, sousLeDoigt);
  // Un seul élément : la fiche du point ; un calque seul : à la souris (0.478.0, n° 149), la fenêtre « Calque touché » ;
  // au doigt, rien (comme avant).
  if (elements.length === 1 && elements[0].genre === 'calque' && sousLeDoigt?.souris) {
    ouvrirCalqueTouche(elements[0].trouve);
    return true;
  }
  if (elements.length < 2) return montrerFichePoint(point);
  fermerFichePoint();
  const couleur = { point: '#e8590c', calque: '#16a34a' };
  const boite = document.createElement('div');
  boite.id = 'choix-sous-doigt';
  boite.className = 'choix-sous-doigt';
  boite.setAttribute('role', 'dialog');
  boite.setAttribute('aria-label', `${elements.length} éléments ici`);
  boite.innerHTML = `<div class="entete-choix-sous-doigt"><strong>${elements.length} éléments ici</strong>
      <button type="button" class="fermer-encadre-annotation" data-action="fermer-choix" aria-label="Fermer">×</button></div>
    ${elements.map((e, i) => `<button type="button" class="ligne-choix-sous-doigt" data-choix="${i}">
      <i class="ico-choix-sous-doigt" style="background:${couleur[e.genre]}">${e.genre === 'point' ? 'P' : 'C'}</i>
      <span class="texte-choix-sous-doigt"><b>${echapper(e.nom)}</b><small>${echapper(e.detail)}</small></span><span class="fleche-choix-sous-doigt">›</span></button>`).join('')}`;
  // Près du doigt (à droite et en dessous), sans sortir de l'écran.
  const x = sousLeDoigt?.ecran?.x ?? window.innerWidth / 2;
  const y = sousLeDoigt?.ecran?.y ?? window.innerHeight / 2;
  boite.style.left = '0px';
  boite.style.top = '0px';
  document.body.append(boite);
  const l = boite.offsetWidth;
  const h = boite.offsetHeight;
  boite.style.left = `${Math.max(8, Math.min(x + 14, window.innerWidth - l - 8))}px`;
  boite.style.top = `${Math.max(8, Math.min(y + 14 + h > window.innerHeight - 8 ? y - 14 - h : y + 14, window.innerHeight - h - 8))}px`;
  const surligner = (i) => {
    surlignageChoix = true;
    plan.definirSelectionCalques(false, [elements[i].forme]);
  };
  boite.addEventListener('pointerover', (ev) => {
    const ligne = ev.target.closest('[data-choix]');
    if (ligne) surligner(Number(ligne.dataset.choix));
  });
  boite.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-action="fermer-choix"]')) return fermerChoixSousLeDoigt();
    const ligne = ev.target.closest('[data-choix]');
    if (!ligne) return;
    const e = elements[Number(ligne.dataset.choix)];
    fermerChoixSousLeDoigt();
    if (e.genre === 'point') {
      montrerFichePoint(e.point);
      surligner(Number(ligne.dataset.choix));
      return;
    }
    ouvrirCalqueTouche(e.trouve);
  });
  return true;
}

/**
 * 0.220.0 : toucher un point sur le plan (sans autre geste en cours) ouvre sa fiche (coordonnées, date, précisions, PDOP…) ;
 * toucher le plan ailleurs la ferme. Renvoie vrai si la fiche est ouverte.
 */
function montrerFichePoint(point) {
  fermerFichePoint();
  if (!point) return false;
  const liste = projet.leves.find((l) => l.points.some((p) => p.nom === point.nom && p.est === point.est && p.nord === point.nord));
  const boite = document.createElement('div');
  boite.id = 'fiche-point-plan';
  // 0.249.0 (Expert, demande du 16.11) : un point devient point de contrôle (copie : le point reste dans sa liste) depuis sa fiche, et l'inverse.
  const dejaControle = projet.pointsControle.find((p) => p.nom === point.nom && p.est === point.est && p.nord === point.nord);
  const controle = aAcces('expert') && !point.annotation ? (dejaControle ? 'retirer' : liste || point.nom ? 'ajouter' : null) : null;
  // 0.377.0 (demande du 30.11, Expert) : « ✎ Modifier » un point d'une liste (altitude ; attributs du levé chantier).
  const modifiable = aAcces('expert') && Boolean(liste) && !point.annotation;
  // 0.517.0 (n° 185, Expert) : chambre ou arrivée / sortie : bouton « Fiche de la chambre ».
  const chambre = aAcces('expert') && chantierDuPoint(point) ? chambreDuPoint(point) : null;
  // 0.520.0 (n° 187, tous les modes) : photos du point (celles du levé qui portent son nom) et « Photo » après coup.
  const proprietaire = liste && !point.annotation ? [...projet.surfaces, ...projet.autres].find((o) => o.leveId === liste.id) ?? null : null;
  const photos = proprietaire ? { liste: (proprietaire.photos ?? []).filter((ph) => ph.point === point.nom).map((ph) => ({ id: ph.id, nord: Boolean(ph.nord), image: ph.image })), ajouter: true } : null;
  // 0.534.0 (n° 199, tous les modes) : chambre avec arrivées / sorties (cachées sur le plan) : son schéma dans la fiche.
  const leveChantier = chantierDuPoint(point);
  const donneesSchema = leveChantier && chambreDuPoint(point) === point.nom ? donneesEditeurChambre(leveChantier, point.nom) : null;
  const schema = donneesSchema?.raccords.length ? svgSchemaChambre(donneesSchema) : '';
  boite.innerHTML = htmlFichePoint({ nom: point.nom, liste: liste?.nom ?? '', lignes: lignesFichePoint(point), controle, modifiable, chambre, photos, schema });
  // 0.538.0 (n° 201, R25) : le message vert (« Point … pris ») ne couvre plus la fiche et son schéma : il part tout de suite.
  const messageOk = document.querySelector('#message-flottant.message-ok');
  if (messageOk) messageOk.hidden = true;
  let edition = null; // saisie en cours (libellé changé = formulaire refait)
  const montrerEdition = () => {
    const libelles = lireLibellesChantier();
    const libelle = point.chantier ? libelleChantier(edition?.libelle ?? point.chantier.libelle, libelles) : null;
    const natures = libelle ? naturesDuType(libelle, lireNaturesChantier()) : [];
    const vu = edition ? { ...point, etiquette: edition.etiquette ?? point.etiquette, chantier: { ...point.chantier, ...edition } } : point;
    boite.innerHTML = htmlEditionPoint({ nom: point.nom, liste: liste?.nom ?? '', point: vu, libelle, libelles, natures });
  };
  const lireEdition = () => Object.fromEntries([...boite.querySelectorAll('[data-edition]')].map((c) => [c.dataset.edition, c.value]));
  boite.addEventListener('change', async (evenement) => {
    if (evenement.target.dataset?.champ === 'photo-fiche') {
      const fichiers = [...(evenement.target.files ?? [])];
      if (!fichiers.length || !proprietaire || refuserEnLectureSeule()) return;
      await ajouterPhotos(proprietaire, fichiers, { point: point.nom, dessiner: proprietaire.nature === 'chantier' });
      if (document.querySelector('#fiche-point-plan') === boite) montrerFichePoint(point);
      return;
    }
    if (evenement.target.dataset?.edition === 'libelle') {
      edition = { ...lireEdition() };
      montrerEdition();
    }
  });
  const zone = document.querySelector('.panneau-plan')?.getBoundingClientRect();
  boite.style.cssText = `position: fixed; z-index: 40; left: 8px; right: 8px; bottom: ${Math.max(8, window.innerHeight - (zone?.bottom ?? window.innerHeight) + 34)}px; top: 8px; display: flex; justify-content: center; align-items: flex-end; pointer-events: none;`;
  boite.addEventListener('click', (evenement) => {
    if (evenement.target.closest('[data-action="fermer-fiche"]')) fermerFichePoint();
    const voirPhoto = evenement.target.closest('[data-action="voir-photo-fiche"]');
    if (voirPhoto) {
      montrerPhoto(voirPhoto.dataset.id);
      return;
    }
    if (evenement.target.closest('[data-action="chambre-editer"]')) {
      fermerFichePoint();
      ouvrirEditeur(chantierDuPoint(point), chambre);
      return;
    }
    if (evenement.target.closest('[data-action="chambre-fiche"]')) {
      fermerFichePoint();
      ouvrirChambres(chantierDuPoint(point), chambre);
      return;
    }
    if (evenement.target.closest('[data-action="modifier-fiche"]')) {
      if (refuserEnLectureSeule()) return;
      edition = null;
      montrerEdition();
      return;
    }
    if (evenement.target.closest('[data-action="annuler-edition"]')) {
      montrerFichePoint(point);
      return;
    }
    if (evenement.target.closest('[data-action="enregistrer-edition"]')) {
      if (refuserEnLectureSeule()) return;
      const r = modifierPoint(point, lireEdition(), point.chantier ? (a) => libelleChantier(a) : null);
      if (r.erreur) {
        afficherMessage(`Modification refusée : ${r.erreur}`, 4000);
        return;
      }
      const i = liste.points.indexOf(liste.points.find((p) => p.nom === point.nom && p.est === point.est && p.nord === point.nord));
      if (i < 0) return;
      liste.points[i] = r.point;
      afficherMessage(`Point ${point.nom} modifié`, 2500, { ok: true });
      modifie();
      montrerFichePoint(r.point);
      return;
    }
    const bouton = evenement.target.closest('[data-action="controle-fiche"]');
    if (bouton) {
      if (refuserEnLectureSeule()) return;
      if (bouton.dataset.valeur === 'retirer') {
        if (dejaControle) retirerPointControleConfirme(dejaControle.id);
      } else {
        const refus = ajouterAuxPointsControle([{ nom: point.nom, est: point.est, nord: point.nord, altitude: point.altitude ?? null }]);
        if (refus) afficherMessage(refus.erreur, 4000);
      }
      fermerFichePoint();
    }
  });
  document.body.append(boite);
  return true;
}

/** Ouvre la fiche d'un point d'annotation déjà enregistré (remarques et photos modifiables). */
function ouvrirAnnotation(nom) {
  const trouve = trouverAnnotation(projet, nom);
  if (!trouve) return;
  lireBandeauAnnotation();
  lireFicheAnnotation();
  const { point } = trouve;
  annotationEtat.fiche = {
    nom, est: point.est, nord: point.nord, altitude: point.altitude ?? null,
    source: point.annotation?.source, precision: point.annotation?.precision ?? null,
    remarques: [...(point.annotation?.remarques ?? [])],
  };
  afficherAnnotation();
}

function enregistrerFicheAnnotation() {
  if (refuserEnLectureSeule()) return;
  lireBandeauAnnotation();
  lireFicheAnnotation();
  const fiche = annotationEtat.fiche;
  if (!fiche) return;
  const trouve = trouverAnnotation(projet, fiche.nom);
  if (trouve) trouve.point.annotation.remarques = nettoyerRemarques(fiche.remarques);
  afficherMessage(`${fiche.nom} modifié`);
  annotationEtat.fiche = null;
  modifie();
  afficherAnnotation();
}

async function supprimerFicheAnnotation() {
  const fiche = annotationEtat.fiche;
  if (!fiche || refuserEnLectureSeule()) return;
  const choix = await demanderChoix({ titre: `Supprimer ${fiche.nom} ?`, texte: 'Le point, ses remarques et ses photos seront enlevés.', boutons: [{ cle: 'oui', texte: 'Supprimer', principal: true }, { cle: 'non', texte: 'Garder' }] });
  if (choix !== 'oui') return;
  supprimerAnnotation(projet, fiche.nom);
  annotationEtat.fiche = null;
  modifie();
  afficherAnnotation();
}

/** Photos ajoutées à la fiche d'un point rouvert (rangées tout de suite dans sa liste, avec le dessin). */
async function ajouterPhotosFicheAnnotation(fichiers) {
  const fiche = annotationEtat.fiche;
  if (!fiche || fichiers.length === 0 || refuserEnLectureSeule()) return;
  lireBandeauAnnotation();
  lireFicheAnnotation();
  afficherMessage('Préparation de la photo…', null);
  const erreurs = [];
  for (const fichier of fichiers) {
    try {
      const photo = { ...(await preparerPhoto(fichier)), point: fiche.nom };
      const trouve = trouverAnnotation(projet, fiche.nom);
      if (trouve) trouve.liste.photos = [...(trouve.liste.photos ?? []), photo];
      afficherAnnotation();
      await dessinerSurPhoto(photo);
    } catch (erreur) {
      erreurs.push(`${fichier.name} : ${erreur.message}`);
    }
  }
  if (erreurs.length > 0) afficherMessage(`Photo refusée. ${erreurs.join(' ; ')}`, 8000);
  else afficherMessage(`${fichiers.length} photo(s) ajoutée(s)`);
  modifie();
  afficherAnnotation();
}

function enleverPhotoAnnotation(id) {
  lireBandeauAnnotation();
  lireFicheAnnotation();
  const fiche = annotationEtat.fiche;
  if (!fiche || refuserEnLectureSeule()) return;
  const trouve = trouverAnnotation(projet, fiche.nom);
  if (trouve) trouve.liste.photos = (trouve.liste.photos ?? []).filter((p) => p.id !== id);
  modifie();
  afficherAnnotation();
}

document.querySelector('#annotation').addEventListener('click', (evenement) => {
  const bouton = evenement.target.closest('button[data-action]');
  if (!bouton || bouton.disabled) return;
  const action = bouton.dataset.action;
  if (action === 'basculer-reglages-annotation') {
    lireBandeauAnnotation();
    lireFicheAnnotation();
    annotationEtat.reglages = !annotationEtat.reglages;
    afficherAnnotation();
  } else if (action === 'deplacer-loupe-annotation') {
    const [dx, dy] = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] }[bouton.dataset.valeur] ?? [0, 0];
    plan.loupe.deplacerDe(dx, dy);
  } else if (action === 'zoom-loupe-annotation') {
    terrain.zoomLoupe = Number(bouton.dataset.valeur) || 4;
    plan.loupe.changerZoom(terrain.zoomLoupe);
    lireBandeauAnnotation();
    lireFicheAnnotation();
    afficherAnnotation();
  } else if (action === 'ajouter-remarque') {
    lireFicheAnnotation();
    annotationEtat.fiche?.remarques.push('');
    afficherAnnotation();
    document.querySelector('#annotation [data-champ="remarque"]:last-of-type')?.focus();
  } else if (action === 'enregistrer-annotation') enregistrerAnnotation();
  else if (action === 'enregistrer-fiche-annotation') enregistrerFicheAnnotation();
  else if (action === 'effacer-dernier-annotation') effacerDernierAnnotation();
  else if (action === 'fermer-annotation') {
    annotationEtat.fiche = null;
    lireBandeauAnnotation();
    afficherAnnotation();
  } else if (action === 'supprimer-annotation') supprimerFicheAnnotation();
  else if (action === 'ouvrir-annotation') ouvrirAnnotation(bouton.dataset.nom);
  else if (action === 'trier-annotation') {
    lireBandeauAnnotation();
    lireFicheAnnotation();
    annotationEtat.tri = annotationEtat.tri === 'recent' ? 'ancien' : 'recent';
    afficherAnnotation();
  } else if (action === 'voir-photo-annotation') montrerPhoto(bouton.dataset.id);
  else if (action === 'enlever-photo-annotation') enleverPhotoAnnotation(bouton.dataset.id);
});
document.querySelector('#annotation').addEventListener('change', (evenement) => {
  const precision = evenement.target.closest('input[data-champ="precision-tablette-max"]');
  if (precision) {
    const valeur = Number(String(precision.value).replace(',', '.'));
    terrain.precisionTablette = Number.isFinite(valeur) && valeur > 0 ? Math.min(valeur, 50) : PRECISION_TABLETTE_DEPART;
    retenirReglagesTerrain();
    lireBandeauAnnotation();
    afficherAnnotation();
    return;
  }
  // 0.416.0 (demande n° 78) : photo importée placée sur le plan à sa position GPS.
  const photoGps = evenement.target.closest('input[data-champ="photo-gps-annotation"]');
  if (photoGps) {
    const fichier = photoGps.files[0];
    photoGps.value = '';
    if (fichier) importerPhotoGpsAnnotation(fichier);
    return;
  }
  const bandeau = evenement.target.closest('input[data-champ="photo-annotation-bandeau"]');
  if (bandeau) {
    const fichiers = [...bandeau.files];
    bandeau.value = '';
    ajouterPhotosBandeauAnnotation(fichiers);
    return;
  }
  const champ = evenement.target.closest('input[data-champ="photo-annotation"]');
  if (!champ) return;
  const fichiers = [...champ.files];
  champ.value = '';
  ajouterPhotosFicheAnnotation(fichiers);
});
// ID et remarque tapés : gardés au fur et à mesure (rien n'est redessiné pendant la frappe).
document.querySelector('#annotation').addEventListener('input', (evenement) => {
  const nom = evenement.target.closest('[data-champ="nom-annotation"]');
  if (nom) annotationEtat.nom = nom.value;
  else if (evenement.target.closest('[data-champ="remarque-annotation"]')) annotationEtat.remarque = evenement.target.value;
});

// --- Réseaux (0.235.0, Expert, test) : voir reseaux/reseaux.js ---
/** Vrai quand l'application Réseaux est l'écran de travail (le plan lui envoie ses touchers). */
function reseauxActif() {
  return ongletContexte === 'reseaux' && aAcces('expert');
}

/** Polyligne du plan (DXF) sous le doigt : ses sommets { est, nord, altitude }, ou null. */
function ligneDuPlanSousLeDoigt(position, tolerance) {
  const trouve = accrocherTrait(position, tolerance, sourcesDesPlans(plansAccrochables(), position, tolerance).lignes);
  return trouve ? trouve.sommets : null;
}

/** Point du projet, sinon sommet du plan, sous le doigt : { est, nord }, ou null. */
function pointDuPlanSousLeDoigt(position, tolerance) {
  const parPoint = accrocher('point', position, tolerance, { points: pointsDuProjet(), lignes: [], cercles: [] });
  if (parPoint) return parPoint;
  return accrocher('sommet', position, tolerance, avecToutesLesLignes('sommet', sourcesDesPlans(plansAccrochables(), position, tolerance)));
}

// Test laser (0.269.0, Expert) : écran dans laser/appli.js ; ici seulement l'enregistrement et l'export.
const appliLaser = creerAppliLaser({
  conteneur: document.querySelector('#test-laser'),
  lireEtat: () => etatRecepteur,
  message: (texte, duree, options) => afficherMessage(texte, duree, options),
  enregistrerPoint: (point) => {
    if (refuserEnLectureSeule()) return null;
    const resultat = rangerPointLaser(projet, point, nomsDuProjet(projet));
    if (resultat.erreur) {
      alert(`Point non enregistré : ${resultat.erreur}.`);
      return null;
    }
    afficherMessage(`Point ${resultat.point.nom} enregistré dans « ${resultat.levee.nom} »`, 4000, { ok: true });
    modifie();
    return resultat.point.nom;
  },
  laser: { disponible: laserDisponible, choisir: choisirLaser, deconnecter: deconnecterLaser, mesurer: mesurerLaser },
  exporterCsv: (lignes) => {
    if (lignes.length === 0) return;
    const nom = `${nomFichierExport(nomDeFichierProjet(projet), 'test-laser')}.csv`;
    enregistrerFichier(new Blob([csvTestLaser(lignes)], { type: 'text/csv' }), nom);
  },
});

// Laser en Bluetooth (0.270.0) : l'APK envoie son état et ses mesures à l'écran Test laser.
if (laserDisponible()) ecouterLaser((e) => appliLaser.recevoirEtatLaser(e), (m) => appliLaser.recevoirMesure(m));

// 0.484.0 (n° 156, réponse A) : Réseaux › Point par point à la souris : accroches et Ortho de Plans de chantier.
const barreReseau = creerBarreDessin({
  message: (t, d) => afficherMessage(t, d),
  apres: () => reseaux.afficher(),
  modes: ['point', 'sommet', 'milieu', 'ligne', 'croisement', 'centre', 'perpendiculaire'],
});
const barreSourisReseau = {
  html: () => barreReseau.html(), clic: (b) => barreReseau.clic(b), changer: (c) => barreReseau.changer(c), attendRepere: () => barreReseau.attendRepere(),
  choisirRepere: (position, tolerance) => {
    const lignes = avecToutesLesLignes('croisement', sourcesDesPlans(plansAccrochables(), position, tolerance)).lignes;
    barreReseau.choisirRepere(segmentLePlusProche(lignes, [position.est, position.nord], tolerance));
  },
};
const reseaux = creerReseaux({
  barreSouris: () => (sourisPc() ? barreSourisReseau : null),
  conteneur: document.querySelector('#reseaux-ecran'),
  projet: () => projet,
  modifie: () => modifie(),
  majPlan: () => {
    envoyerImplantationAuPlan();
    plan.rafraichirImplantation();
  },
  message: (texte, duree) => afficherMessage(texte, duree),
  vibrer: (ms) => vibrer(ms),
  // 0.414.0 (n° 66) : le terrain Swisstopo est proposé même caché sur le plan (surface de référence par défaut).
  surfaces: () => projet.surfaces.filter((s) => (estMontre(projet, s, 'surface') || s.type === 'swisstopo') && trianglesDeSurface(s.id).length > 0).map((s) => ({ id: s.id, nom: s.nom, type: s.type })),
  trianglesDe: (id) => trianglesDeSurface(id),
  altitudeDe: (id) => altitudeDeSurface(id),
  // 0.262.0 : maquettes IFC affichées, coupées en travers ou le long du réseau.
  ifcSurCoupe: (debut, fin) => objetsIfcSurCoupe(projet.plansDxf, debut, fin),
  ifcLeLong: (sommets) => objetsIfcLeLong(projet.plansDxf, sommets),
  ligneSousLeDoigt: ligneDuPlanSousLeDoigt,
  pointSousLeDoigt: pointDuPlanSousLeDoigt,
  // 0.266.0 : barre d'accroches du mode « Point par point » et mode « Par calque » (toutes les lignes du calque touché).
  accrocherSous: (mode, position, tolerance, dernier = null) => {
    if (sourisPc()) { // 0.484.0 (n° 156) : à la souris, accroches de la bande (plusieurs) puis Ortho, comme Plans de chantier
      const src = avecToutesLesLignes('croisement', sourcesDesPlans(plansAccrochables(), position, tolerance));
      const a = barreReseau.point({ position, tolerance, points: pointsDuProjet(), sources: src, dernier });
      if (!a && aAcces('intermediaire')) return { nom: '', est: position.est, nord: position.nord, altitude: null }; // 0.505.0 (n° 180) : sous le clic
      return a ? { nom: a.nom ?? '', est: a.est, nord: a.nord, altitude: a.altitude ?? null } : null;
    }
    const sources = mode === 'point' ? { points: pointsDuProjet(), lignes: [], cercles: [] } : sourcesDesPlans(plansAccrochables(), position, tolerance);
    return accrocher(mode, position, tolerance, avecToutesLesLignes(mode, sources));
  },
  // 0.455.0 (n° 128) : visée à la souris : calque sous la souris, puis ses lignes (lues une fois par calque visé).
  calqueSous: (position, tolerance) => calqueSousLeDoigt(plansAccrochables(), position, tolerance),
  lignesDe: (planId, calque) => lignesDuCalque(plansAccrochables().find((p) => p.id === planId), calque),
  lignesDuCalqueSous: (position, tolerance) => {
    const plans = plansAccrochables();
    const trouve = calqueSousLeDoigt(plans, position, tolerance);
    if (!trouve) return null;
    return { calque: trouve.calqueNom, lignes: lignesDuCalque(plans.find((p) => p.id === trouve.planId), trouve.calque) };
  },
  implanter: (ligne) => implanterUnReseau(ligne),
  reseauxLeves: () => reseauxEtChambresDesLeves().reseaux, // 0.543.0 (n° 202) : réseaux des levés chantier, montrés tels quels
  apresAffichage: () => navigation?.mettreAJour(),
});

document.querySelector('#mesure-rapide').addEventListener('click', (evenement) => {
  // 0.484.0 (n° 156) : boutons Accroche / Ortho de la barre de la souris
  const bb = evenement.target.closest('.barre-dessin-mesure button');
  if (bb) {
    if (bb.dataset.accroche && !objetsMesurePc()) {
      mesureRapideEtat.accroche = 'objets';
      mesureRapideEtat.candidat = null;
      centrePtsVider();
      if (barreMesure.accroches().has(bb.dataset.accroche)) return afficherMesureRapide();
    }
    if (barreMesure.clic(bb)) return;
  }
  const bouton = evenement.target.closest('button[data-action]');
  if (!bouton || bouton.disabled) return;
  const action = bouton.dataset.action;
  if (action === 'basculer-accroches-mesure') {
    mesureRapideEtat.accrochesOuvertes = !mesureRapideEtat.accrochesOuvertes;
    afficherMesureRapide();
  } else if (action === 'basculer-repli-mesure') {
    // 0.465.0 (n° 138) : bandeau replié / déplié (Topo Tablette Windows) ; le plan reprend la place.
    mesureRapideEtat.replie = !mesureRapideEtat.replie;
    afficherMesureRapide();
    window.dispatchEvent(new Event('resize'));
  } else if (action === 'ajouter-centre-mesure') {
    const centre = centrePtsCalcule();
    if (centre) {
      centrePtsVider();
      ajouterPointMesure({ nom: '', ...centre });
    }
  } else if (action === 'basculer-angles-mesure') {
    mesureRapideEtat.angles = !mesureRapideEtat.angles;
    afficherMesureRapide();
  } else if (action === 'basculer-ferme-mesure') {
    mesureRapideEtat.fermee = !mesureRapideEtat.fermee;
    mesureRapideEtat.pages.cotes = nombreDePages(mesureRapide(mesureRapideEtat.points, { fermee: mesureRapideEtat.fermee }).cotes.length) - 1;
    afficherMesureRapide();
  } else if (action === 'accroche-mesure') {
    mesureRapideEtat.accroche = bouton.dataset.valeur;
    mesureRapideEtat.candidat = null;
    centrePtsVider();
    afficherMesureRapide();
    mettreAJourToucheVolume();
  } else if (action === 'ajouter-manuel-mesure' && mesureRapideEtat.candidat) {
    const { est, nord } = mesureRapideEtat.candidat;
    mesureRapideEtat.candidat = null;
    ajouterPointMesure({ est, nord, altitude: null });
  } else if (action === 'deplacer-loupe-mesure') {
    const [dx, dy] = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] }[bouton.dataset.valeur] ?? [0, 0];
    plan.loupe.deplacerDe(dx, dy);
  } else if (action === 'zoom-loupe-mesure') {
    terrain.zoomLoupe = Number(bouton.dataset.valeur) || 4;
    plan.loupe.changerZoom(terrain.zoomLoupe);
    afficherMesureRapide();
  } else if (action === 'page-mesure') {
    mesureRapideEtat.pages[bouton.dataset.tableau] += Number(bouton.dataset.sens);
    afficherMesureRapide();
  } else if (action === 'enregistrer-mesure') enregistrerMesureDansProjet(); // (ancien bouton du panneau, 0.435.0 : dans la bande)
  else if (action === 'ouvrir-mesure-enregistree') {
    mesureRapideEtat.ouverteId = mesureRapideEtat.ouverteId === bouton.dataset.id ? null : bouton.dataset.id;
    afficherMesureRapide();
  } else if (action === 'modifier-mesure-enregistree') modifierMesureEnregistree(bouton.dataset.id);
  else if (action === 'supprimer-mesure-enregistree') supprimerMesureEnregistree(bouton.dataset.id);
});
// 0.416.0 (demande n° 77) : nom et couleur d'une mesure enregistrée.
document.querySelector('#mesure-rapide').addEventListener('change', (evenement) => {
  const champ = evenement.target;
  if (barreMesure.changer(champ)) { // 0.484.0 (n° 156) : angle tapé de l'Ortho
    if (!objetsMesurePc()) mesureRapideEtat.accroche = 'objets';
    return;
  }
  const m = (projet.mesuresRapides ?? []).find((x) => x.id === champ.dataset.id);
  if (!m || refuserEnLectureSeule()) return;
  if (champ.dataset.champ === 'nom-mesure-enregistree') {
    const nom = champ.value.trim().slice(0, 40);
    if (!nom) { afficherMessage('Le nom ne peut pas être vide', 3000); afficherMesureRapide(); return; }
    m.nom = nom;
  } else if (champ.dataset.champ === 'couleur-mesure-enregistree' && /^#[0-9a-f]{6}$/i.test(champ.value)) m.couleur = champ.value;
  else return;
  modifie();
  afficherMesureRapide();
});

/**
 * 0.416.0 (demande n° 77) : « Enreg. » : la mesure en cours va dans le projet (« Mesure N », ou remplace celle qu'on
 * modifie) ; elle se voit ensuite dans Mesure rapide (plan + liste) et dans Exporter. La mesure en cours est vidée.
 */
async function enregistrerMesureDansProjet() {
  if (refuserEnLectureSeule()) return;
  if (mesureRapideEtat.points.length < 2) { afficherMessage('Mesure non enregistrée : il faut au moins 2 points', 3500); return; }
  // 0.435.0 (n° 103) : une nouvelle mesure demande son nom et sa couleur (proposés : « Mesure N » et la couleur suivante) ;
  // une mesure enregistrée qu'on a reprise (« ✎ Modifier ») garde les siens.
  const liste = projet.mesuresRapides ?? [];
  let choix = {};
  if (!liste.some((m) => m.id === mesureRapideEtat.enCoursId)) {
    const reponse = await demanderDossier({ titre: 'Enregistrer la mesure', nom: prochainNomMesure(liste), couleur: couleurProchaineMesure(liste), couleurs: COULEURS_MESURES, quoi: 'de la mesure' });
    if (!reponse) return;
    choix = { nom: reponse.nom, couleur: reponse.couleur };
  }
  const r = enregistrerMesure(projet.mesuresRapides ?? [], { id: mesureRapideEtat.enCoursId, points: mesureRapideEtat.points, fermee: mesureRapideEtat.fermee, ...choix });
  if (r.erreur) { afficherMessage(`Mesure non enregistrée : ${r.erreur}`, 3500); return; }
  projet.mesuresRapides = r.liste;
  modifie();
  afficherMessage(`« ${r.mesure.nom} » enregistrée`, 3000);
  centrePtsVider();
  mesureRapideEtat.points = [];
  mesureRapideEtat.enCoursId = null;
  mesureRapideEtat.fermee = true;
  mesureRapideEtat.pages = { points: 0, cotes: 0 };
  afficherMesureRapide();
}

/** « ✎ Modifier » : les points de la mesure enregistrée deviennent la mesure en cours (« Enreg. » la remplace). */
async function modifierMesureEnregistree(id) {
  const m = (projet.mesuresRapides ?? []).find((x) => x.id === id);
  if (!m) return;
  if (mesureRapideEtat.points.length && mesureRapideEtat.enCoursId !== id) {
    const choix = await demanderChoix({ titre: 'La mesure en cours n\'est pas enregistrée', boutons: [{ cle: 'oui', texte: `Modifier « ${m.nom} » quand même`, principal: true }, { cle: 'non', texte: 'Garder la mesure en cours' }] });
    if (choix !== 'oui') return;
  }
  mesureRapideEtat.points = m.points.map((p) => ({ ...p }));
  mesureRapideEtat.fermee = m.fermee !== false;
  mesureRapideEtat.enCoursId = id;
  mesureRapideEtat.pages = { points: 0, cotes: 0 };
  afficherMesureRapide();
}

/** « ✕ Supprimer » une mesure enregistrée (demandé avant). */
async function supprimerMesureEnregistree(id) {
  const m = (projet.mesuresRapides ?? []).find((x) => x.id === id);
  if (!m || refuserEnLectureSeule()) return;
  const choix = await demanderChoix({ titre: `Supprimer « ${m.nom} » ?`, boutons: [{ cle: 'oui', texte: 'Supprimer', principal: true }, { cle: 'non', texte: 'Garder' }] });
  if (choix !== 'oui') return;
  projet.mesuresRapides = projet.mesuresRapides.filter((x) => x.id !== id);
  if (mesureRapideEtat.enCoursId === id) mesureRapideEtat.enCoursId = null;
  modifie();
  afficherMesureRapide();
}

/** « Enregistrer » : la mesure va dans le levé libre « LV-Mesures rapides » (points MR-n-…, ligne fermée dès 3 points). */
function enregistrerMesureRapide() {
  if (mesureRapideEtat.points.length === 0 || refuserEnLectureSeule()) return;
  const resultat = rangerMesureRapide(projet, mesureRapideEtat.points, nomsDuProjet(projet), { fermee: mesureRapideEtat.fermee });
  if (resultat.erreur) {
    alert(`Mesure non enregistrée : ${resultat.erreur}.`);
    return;
  }
  afficherMessage(`Mesure enregistrée dans « ${resultat.levee.nom} » (points MR-${resultat.numero}-…)`, 4000);
  modifie();
}

/**
 * Fond du croquis du PDF (0.159.0, demande du 08.11) : la photo aérienne swisstopo (WMS, réseau) et / ou
 * les plans DXF affichés, dessinés à l'échelle du croquis, en une image JPEG (data URL), ou null.
 */
async function fondDuCroquisMesure(mesure, { photo, plans }) {
  const { cadreDuCroquis, LARGEUR_CROQUIS, HAUTEUR_CROQUIS } = await import('./export/mesure-rapide.js');
  const { zone, estCentre, nordCentre } = cadreDuCroquis(mesure.points);
  const pixelsParMm = 6; // environ 150 dpi
  const largeur = Math.round(LARGEUR_CROQUIS * pixelsParMm);
  const hauteur = Math.round(HAUTEUR_CROQUIS * pixelsParMm);
  const toile = document.createElement('canvas');
  toile.width = largeur;
  toile.height = hauteur;
  const ctx = toile.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, largeur, hauteur);
  if (photo) {
    try {
      const { adresseMorceau } = await import('./export/geotiff.js');
      const reponse = await fetch(adresseMorceau(zone.estMin, zone.nordMin, zone.estMax, zone.nordMax, largeur, hauteur));
      if (!reponse.ok) throw new Error(`swisstopo a répondu ${reponse.status}`);
      // 0.166.0 : la photo garde la transparence réglée dans Fond (sur le blanc du papier).
      ctx.globalAlpha = plan.opacitePhoto() ?? 1;
      ctx.drawImage(await createImageBitmap(await reponse.blob()), 0, 0, largeur, hauteur);
      ctx.globalAlpha = 1;
    } catch (erreur) {
      afficherMessage(`Photo swisstopo non chargée (réseau ?) : PDF sans photo. ${erreur.message ?? ''}`, 6000);
    }
  }
  if (plans) {
    // plans : liste des plans à dessiner (0.420.0), ou vrai = ceux affichés
    const visibles = Array.isArray(plans) ? plans : plansDuProjet().filter((p) => p.visible !== false);
    const vue = { estCentre, nordCentre, echelle: largeur / (zone.estMax - zone.estMin), largeur, hauteur, rotation: 0 };
    const toilePlans = document.createElement('canvas');
    dessinerPlansDxf(toilePlans, visibles, vue, 1);
    // 0.166.0 : plans DXF à 80 % de transparence (20 % d'opacité) ; plans cochés dans Exporter (0.420.0) : 60 %.
    ctx.globalAlpha = Array.isArray(plans) ? 0.6 : 0.2;
    ctx.drawImage(toilePlans, 0, 0);
    ctx.globalAlpha = 1;
  }
  return toile.toDataURL('image/jpeg', 0.85);
}

/**
 * « Exporter » : PDF (croquis + tableaux) ou DXF (points, lignes, textes).
 * 0.404.0 (demande n° 39, étape 2) : dans la fenêtre Exporter commune (catégorie « Mesures rapides »). Fond du croquis
 * du PDF : « Photo aérienne swisstopo » (Fond du plan) ; « Enregistrer dans le levé » reste dans la petite fenêtre.
 */
/**
 * Élément de la fenêtre Exporter pour une mesure rapide (celle en cours, ou une enregistrée : 0.416.0, demande n° 77) :
 * PDF (croquis + tableaux) et DXF. titre : écrit sur le PDF.
 */
function elementMesureRapide({ id, nom, points, fermee, defaut }) {
  const mesure = mesureRapide(points, { fermee });
  return {
    id,
    nom,
    detail: `${mesure.points.length} point${mesure.points.length > 1 ? 's' : ''}`,
    defaut,
    prefixeDxf: 'MR',
    fabriquer: {
      pdf: async ({ selection }) => {
        const { pdfMesureRapide } = await import('./export/mesure-rapide.js');
        // 0.420.0 (demande n° 95) : plans DXF cochés aussi en fond du croquis.
        const plansFond = plansDuProjet().filter((p) => selection.has(p.id));
        const fond = selection.has('fond:photo') || plansFond.length ? await fondDuCroquisMesure(mesure, { photo: selection.has('fond:photo'), plans: plansFond }) : null;
        return pdfMesureRapide({ mesure, fond, titre: `${id === 'mesure-rapide:en-cours' ? 'Mesure rapide' : nom} · ${titreProjet(projet)}`, cartouche: { affaire: cartoucheActif(projet).affaire ?? '', date: new Date().toLocaleDateString('fr-CH'), dessinePar: dessineParRetenu() } });
      },
      dxf: async () => (await import('./export/mesure-rapide.js')).dxfMesureRapide(mesure),
    },
  };
}

function exporterMesureRapide() {
  if (mesureRapideEtat.points.length === 0) return;
  const element = elementMesureRapide({ id: 'mesure-rapide:en-cours', nom: 'Mesure en cours', points: mesureRapideEtat.points, fermee: mesureRapideEtat.fermee, defaut: true });
  ouvrirExporter({
    format: 'pdf',
    ids: [element.id],
    extras: { mesures: [element] },
    // 0.171.0 : « Enregistrer dans le levé » (avant : bouton « Enreg. » de la bande, pris par le point GNSS).
    boutonsEnPlus: [{ titre: 'Enregistrer dans le levé', detail: 'LV-Mesures rapides (points MR-n)', faire: enregistrerMesureRapide }],
  });
}

// Pages du projet (0.159.0, demande du 08.11) : il n'y a plus d'application « Projet » ; chaque bouton
// de l'encadré du projet (page Applications) ouvre sa page à part : la liste des projets (« Changer »),
// Import, Exporter ou le contenu du projet (body[data-partie-projet], le reste de l'onglet est caché).
const TITRES_PARTIES_PROJET = { ouvrir: 'Projets', nouveau: 'Nouveau projet', import: 'Importer', export: 'Exporter', contenu: 'Contenu du projet', points: 'Liste de points', plans: 'Plans', surfaces: 'Surfaces importées', archives: 'Archives' };
const PAGES_CONTENU = ['points', 'plans', 'surfaces', 'archives'];
// 0.197.0 : bouton « liste » des tuiles : les catégories de points montrées (Lever : tous les levés de terrain).
const CATEGORIES_TUILES = {
  lever: ['libre', 'stock', 'terrain', 'terrassement', 'chantier'],
  mesure: ['libre'],
  annotation: ['annotation'],
  controle: ['controle'],
};

/** Page du projet : 'ouvrir' (liste des projets), 'import', 'export' ou une page du contenu ('points', 'plans', 'surfaces', 'archives'). */
function ouvrirPartieProjet(quoi) {
  if (quoi === 'contenu') quoi = 'points'; // ancien nom
  if (PAGES_CONTENU.includes(quoi)) ecranImport?.choisirVue(quoi);
  afficherOnglet('projets', { partie: quoi });
  if (quoi === 'ouvrir') {
    // La page « Ouvrir projet » (liste, dossiers, + Nouveau) de l'écran Projet.
    if (!document.querySelector('.panneau-projet')?.classList.contains('page-gestion-projets')) {
      document.querySelector('#projets [data-action="panneau"][data-panneau="projets"]')?.click();
    }
  } else montrerOngletProjet(PAGES_CONTENU.includes(quoi) || quoi === 'nouveau' ? null : quoi);
  window.scrollTo(0, 0);
}

/**
 * Sous-applications écrites en petit sur les tuiles de la page Applications (toucher = ouvrir
 * l'application dessus) ; toucher le reste de la tuile ouvre la dernière sous-application utilisée.
 */
function sousApplisDe(cle) {
  if (cle === 'lever') return sousApplisDeLever();
  if (cle === 'implanter') {
    return [['point', 'Point'], ['ligne', 'Ligne'], ['surface', 'Surface'], ['altitude', 'Altitude'], ...(aAcces('expert') ? [['talus', 'Talus']] : [])];
  }
  if (cle === 'guidage') return [['grader', 'Grader'], ['bull', 'Bull'], ['rateau', 'Râteau']];
  if (cle === 'calculs') return PARTIES_CALCULS.filter(([c]) => c !== 'dessin' || aAcces('expert')).map(([c, titre]) => [c, titre.replace(' / métrés', '')]);
  return [];
}

/** Ouvre une application (tuile, sous-application d'une tuile, ou bulle de la roue des favoris). */
function ouvrirAppli(cle, sous = null, depuisMenu = false) {
  fenetreReglages?.fermer?.();
  const modes = { lever: 'lever', stock: 'lever', implanter: 'controler', controle: 'autocontrole', guidage: 'lame' };
  if (cle === 'lever' || cle === 'stock') {
    // 0.492.0 (n° 158 / 160) : chaque ouverture de Lever (ou de Stock) montre la liste de ses levés et « + Nouveau ».
    terrain.appliLevee = cle;
    // 0.538.0 (n° 201, R28) : revenir dans Lever (ou Stock) sans avoir fermé l'appli rouvre le levé en cours et le
    // dernier type. Seule la 1re ouverture depuis le lancement de Topo montre la liste des levés, sans type choisi
    // (0.509.0 : il faut alors le choisir pour enregistrer).
    if (!appliLeveeOuverte.has(cle)) {
      appliLeveeOuverte.add(cle);
      leveChoisiDans.delete(cleOuvertureLeve());
      if (cle === 'lever') terrain.chantier.libelle = '';
    } else {
      // Lever et Stock gardent chacun leur levé : on reprend celui de cette appli (s'il est toujours dans le projet).
      const repris = dernierLeveDe.get(`${projet.id}:${cle}`);
      if (repris && repris !== leveDirect.stockId && [...projet.surfaces, ...(projet.autres ?? [])].some((s) => s.id === repris)) leveDirect.stockId = repris;
    }
  }
  if (modes[cle]) {
    // Guidage (0.153.0) : on revient toujours au choix de la machine, comme avant avec l'onglet.
    if (cle === 'guidage') ecranLeve?.revenirAuChoixMachine();
    choisirModeTerrain(modes[cle]);
    afficherOnglet('terrain');
  } else if (cle === 'calculs') afficherOnglet(sous ?? 'calculs');
  else if (cle === 'plan') afficherOnglet('plan');
  else if (cle === 'mesure') afficherOnglet('mesure-rapide');
  else if (cle === 'annotation') afficherOnglet('annotation');
  else if (cle === 'reseaux') afficherOnglet('reseaux');
  else if (cle === 'laser') afficherOnglet('test-laser');
  else if (cle === 'materiel') ouvrirMateriel();
  else if (cle === 'calage') ouvrirCalage();
  else if (cle === 'comparer') ouvrirComparateur();
  else if (cle === 'plans-chantier') ouvrirPlansChantier();
  else if (cle === 'plateformes') ouvrirPlateformes();
  else if (cle === 'metre') ouvrirMetre();
  else if (cle === 'planning') ouvrirPlanningChantier();
  else if (cle === 'calculatrice') ouvrirCalculatrice();
  else if (cle === 'recepteur') document.dispatchEvent(new CustomEvent('ouvrir-recepteur', { detail: { retourMenu: depuisMenu } }));
  if (sous && cle !== 'calculs') {
    // L'écran vient d'être dessiné : on touche sa sous-application (au besoin à l'image suivante).
    choisirSousAppli(sous);
    requestAnimationFrame(() => {
      if (!sousApplis().find((s) => s.cle === sous)?.actif) choisirSousAppli(sous);
    });
  }
}

/** 0.161.0 : « 3 levés · 2 DXF · 1 surface » en petit sous Import / Exporter / Contenu (ce qui est à zéro n'est pas écrit). */
function comptesDuProjet() {
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const surfaces = projet.surfaces.filter((s) => estSurfaceFichier(s)).length;
  return [
    projet.leves.length > 0 ? pluriel(projet.leves.length, 'levé') : '',
    (projet.plansDxf ?? []).some((p) => !estPlanIfc(p)) ? `${projet.plansDxf.filter((p) => !estPlanIfc(p)).length} DXF` : '',
    (projet.plansDxf ?? []).some(estPlanIfc) ? `${projet.plansDxf.filter(estPlanIfc).length} IFC` : '',
    surfaces > 0 ? pluriel(surfaces, 'surface') : '',
  ].filter(Boolean).join(' · ');
}

/** 0.161.0 : en petit sous le nom d'une tuile (Contrôle : date du dernier contrôle réussi du projet). */
function detailDeTuile(cle) {
  if (cle !== 'controle') return '';
  const dernier = projet.controles.filter(estControleReussi).map((c) => new Date(c.le)).filter((d) => !Number.isNaN(d.getTime())).sort((a, b) => b - a)[0];
  if (!dernier) return 'Aucun contrôle';
  return `Dernier : ${dernier.toLocaleDateString('fr-CH')} ${dernier.toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit' })}`;
}

navigation = creerNavigation(document.querySelector('#bande-appli'), {
  comptes: comptesDuProjet,
  detailTuile: detailDeTuile,
  // 0.195.0 : bouton « liste » des tuiles Lever, Annotation, Contrôle… : le tableau « Points » avec leur catégorie.
  categorieListe: (cle) => CATEGORIES_TUILES[cle] ?? null,
  ouvrirListe: (cle) => {
    const categories = CATEGORIES_TUILES[cle];
    if (!categories) return;
    ecranImport.choisirCategories(categories);
    ouvrirPartieProjet('points');
  },
  applis: () => applisDisponibles({ avecRecepteur: recepteurDisponible(), aAcces, dansAppli: estDansAppliAndroid() && !estDansAppliBureau() && !estDansAppliWindows() }) // 0.320.14 : Topo Tablette (Windows, avec souris) montre aussi Plans de chantier, Plateformes, Comparer, Matériel
    // Ordinateur et tablette en largeur : le plan est toujours à droite, pas besoin de sa tuile.
    .filter((a) => a.cle !== 'plan' || !window.matchMedia('(min-width: 900px)').matches),
  courante: () => appliCourante(document.body.dataset.onglet, modeTerrainAppli()),
  titre: titreAppli,
  sousApplis,
  choisirSousAppli,
  info: infoAppli,
  ouvrirAppli,
  projet: () => ({
    titre: document.querySelector('#titre-projet')?.textContent ?? 'Projet',
    detail: document.querySelector('#etat')?.textContent ?? '',
  }),
  partieProjet: ouvrirPartieProjet,
  // 0.251.0 : puces « Tout / Terrassement / Canalo… » de l'encadré du projet.
  sousDossiers: () => donneesSousDossiers(),
  choisirSousDossier: (nom) => choisirSousDossier(nom),
  nouveauSousDossier: async () => {
    const nom = await creerDossierDuProjet();
    if (!nom) return;
    choisirSousDossier(nom);
  },
  // 0.272.3 : appui long sur la puce d'un dossier réservé au projet (Expert) : changer sa couleur ou le supprimer.
  modifierSousDossier: (nom) => modifierDossierDuProjet(nom),
  sousApplisDe,
  reglages: () => ouvrirFenetreReglages(),
  // 0.216.0 : carte de tous les projets (bouton à gauche de « Changer »).
  carteProjets: () => ouvrirCarteDesProjets(),
  // La page Applications s'ouvre par-dessus tout : la page des réglages se ferme.
  avantPage: () => fenetreReglages?.fermer?.(),
  fermerAppli: estDansAppliAndroid() && typeof window.AppliAndroid.fermerAppli === 'function' ? () => fermerAppli() : null,
  // 0.415.0 (demande n° 74) : « Réduire » (Topo Android et Topo Tablette Windows ; Topo Bureau a sa fenêtre normale).
  reduireAppli: estDansAppliAndroid() && !estDansAppliBureau() && typeof window.AppliAndroid.reduireAppli === 'function' ? () => window.AppliAndroid.reduireAppli() : null,
  importPermis: () => aAcces('expert'),
  agir: agirDepuisBande,
  choisir: champDepuisBande,
  changerProjet: () => ouvrirPartieProjet('ouvrir'),
  get nouveauProjet() {
    return aAcces('intermediaire') ? () => creerNouveauProjet() : null;
  },
  message: (texte) => afficherMessage(texte, 4000),
  vibrer: () => vibrer(40),
});
// Lever, Implanter… redessinent leurs boutons (rôle, Point / Ligne…) : la bande suit (une fois par image au plus).
let bandePrevue = false;
new MutationObserver(() => {
  if (bandePrevue) return;
  bandePrevue = true;
  requestAnimationFrame(() => {
    bandePrevue = false;
    navigation.mettreAJour();
  });
}).observe(document.querySelector('#leve-direct'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'disabled'] });
// Le nom du prochain point tapé suit dans le bouton Enreg. Pts de la bande.
document.querySelector('#leve-direct').addEventListener('input', () => navigation.mettreAJour());

/**
 * Affiche un onglet ('projets', 'terrain', 'plan') ou une partie de Calculs ('surfaces',
 * 'volumes', 'mesures' ; 'calculs' : la dernière partie affichée). Sur ordinateur, le plan reste
 * toujours visible à droite.
 */
// État du contrôle d'un plan (voir plus bas « Contrôle d'un plan », 0.218.0) : déclaré ici car afficherOnglet le lit.
const controlePlan = { planId: null, accroche: 'sommet', pointPlan: null, resultat: null, onglet: null };
function afficherOnglet(demande, { partie = null } = {}) {
  const ongletAvant = document.body.dataset.onglet; // Annotation : on sait qu'on la quitte
  const nom = demande === 'calculs' ? partieCalculs : demande;
  // 0.159.0 : l'onglet Projet n'est plus montré en entier : une de ses pages (voir ouvrirPartieProjet) ;
  // demandé sans page (après l'ouverture d'un projet…), c'est la page Applications qui s'ouvre.
  if (nom === 'projets') {
    document.body.dataset.partieProjet = partie ?? 'contenu';
    const titre = document.querySelector('#titre-partie-projet');
    if (titre) titre.textContent = TITRES_PARTIES_PROJET[partie ?? 'contenu'];
  }
  // 0.239.0 : la barre « Contrôler le plan » disparaît pour de bon quand on change d'écran (le plan reste « à contrôler » dans la liste des plans).
  if (controlePlan.planId && controlePlan.onglet && nom !== controlePlan.onglet) abandonnerControlePlan();
  // Drive : on travaille sur le projet de départ (fenêtre de démarrage) : il est comparé à Drive.
  if (nom !== 'projets' && !sansProjetPourLInstant) partage?.choixFait();
  // Ajout manuel (0.120.0) : on le quitte en changeant de page (le plan en fait partie).
  if (ajoutLevee.actif && nom !== 'terrain' && nom !== 'plan') arreterAjout();
  if (estPartieCalculs(nom)) partieCalculs = nom;
  const entreDansCalculs = (nom === 'volumes' || nom === 'mesures') && !['volumes', 'mesures', 'dessin'].includes(ongletContexte);
  for (const panneau of document.querySelectorAll('.panneau[data-onglet]')) {
    panneau.classList.toggle('actif', panneau.dataset.onglet === nom);
  }
  for (const bouton of document.querySelectorAll('.parties-calculs button')) {
    bouton.classList.toggle('actif', bouton.dataset.partie === nom);
  }
  document.body.dataset.onglet = nom;
  navigation?.fermer();
  majBoutonsTerrain();
  if (nom !== 'plan' && nom !== 'dessin') pilote = null;
  // Annotation (0.180.3) : en quittant l'application, la loupe « Manuel » disparaît (sinon elle recouvre le plan).
  if (ongletAvant !== nom) fermerEncadreAnnotation();
  if (ongletAvant === 'annotation' && nom !== 'annotation') {
    annotationEtat.mode = null;
    plan.loupe.cacher();
    loupeImplantation = false;
  }
  if (nom !== 'plan' && nom !== ongletContexte) {
    // Triangles en trop (Terrain › Lever) : on arrête en quittant l'onglet.
    if (ongletContexte === 'terrain') editeurSurfaces.arreterModification();
    // Les mesures sont à part : on ne modifie pas une surface (ou une coupe) et une mesure en même temps.
    if (nom === 'mesures') {
      editeurSurfaces.arreterModification();
      if (traceCoupe) arreterTrace();
    } else {
      ecranMesures.arreterModification();
    }
    ongletContexte = nom;
    if (nom !== 'terrain') piloterBip(null);
    recalculer();
  }
  // 0.208.0 / 0.214.0 : le plan n'est pâli autour du travail que dans le Terrain ; dans l'application Plan (qui garde le
  // contexte d'avant) et ailleurs il est normal, et il le redevient en revenant dans le Terrain.
  // 0.460.0 (demande du 08.12) : plus de plan pâli (transparent) autour de ce qu'on implante : tout reste net.
  plan.palirAutour(null);
  mettreAJourToucheVolume();
  rattraperEcrans();
  // 0.126.0 : le suivi de la position revient tout seul dans Terrain ; Calculs cadre sur le volume.
  plan.retourAutomatiqueDuSuivi(ongletContexte === 'terrain' && nom !== 'plan');
  plan.autoriserRecentrageAuto(nom !== 'plan'); // 0.214.0 : pas de recentrage automatique dans l'application Plan
  if (entreDansCalculs) cadrerSurCalculs();
  if (nom === 'mesure-rapide') afficherMesureRapide();
  if (nom === 'annotation') afficherAnnotation();
  if (nom === 'reseaux') reseaux.afficher();
  if (nom === 'test-laser') appliLaser.afficher();
  else if (ongletAvant === 'test-laser') appliLaser.arreter();
  navigation?.mettreAJour();
  window.scrollTo(0, 0);
  if (nom === 'projets' && !partie) navigation?.ouvrirPage();
}

/**
 * Calculs › Volumes ou Mesures (0.126.0) : le plan cadre sur le volume montré (ou le premier),
 * sinon sur tous les points affichés, au lieu de suivre la position du GNSS.
 */
function cadrerSurCalculs() {
  const calcul = projet.calculs.find((c) => c.id === calculMontre) ?? projet.calculs[0];
  const surfaces = calcul ? [calcul.surface1Id, calcul.surface2Id].map((id) => projet.surfaces.find((s) => s.id === id)).filter(Boolean) : [];
  let coins = surfaces.flatMap((s) => (estImportee(s) ? (s.points ?? []) : pointsDuLeve(s.leveId)));
  if (coins.length === 0) coins = pointsAffiches ?? [];
  if (coins.length > 0) plan.cadrerSur(coins, 10, { libre: true });
}
/** Mode de Terrain en cours noté sur la page (body.dataset.modeTerrain) et bouton de la bande du bas à jour. */
function majBoutonsTerrain() {
  const dansTerrain = document.body.dataset.onglet === 'terrain';
  // Site (0.124) : le titre de la page suit le mode (Édition Lever ou Contrôle).
  const titreTerrain = document.querySelector('#titre-terrain');
  if (titreTerrain) titreTerrain.textContent = terrain.mode === 'autocontrole' ? 'Contrôle' : 'Édition Lever';
  if (dansTerrain) document.body.dataset.modeTerrain = terrain.mode;
  else delete document.body.dataset.modeTerrain;
  navigation?.mettreAJour();
  crayonPlan?.synchroniser(); // 0.534.0 (n° 199)
}
document.querySelector('.parties-calculs').addEventListener('click', (evenement) => {
  const bouton = evenement.target.closest('button[data-partie]');
  if (bouton) afficherOnglet(bouton.dataset.partie);
});
installerAide(document.querySelector('#bouton-aide'));
// Toucher le projet ouvert (en-tête) : on va à l'onglet Projet.
// 0.159.0 : toucher le nom du projet (en-tête) ouvre la page Applications (encadré du projet en haut).
document.querySelector('#entete-projet').addEventListener('click', () => navigation.ouvrirPage());
// Pages Import / Exporter / Contenu / Nouveau : « ← » à gauche du titre = retour au menu (0.161.0).
document.querySelector('.titre-partie-projet').addEventListener('click', (evenement) => {
  if (evenement.target.closest('[data-retour-menu]')) navigation.ouvrirPage();
});
// Page « Ouvrir projet » : sa flèche ← ramène à la page Applications (il n'y a plus de page Projet entière).
document.querySelector('#projets').addEventListener('click', (evenement) => {
  if (document.body.dataset.partieProjet === 'ouvrir' && evenement.target.closest('.entete-page-projets .bouton-retour-partie[data-panneau="projets"]')) navigation.ouvrirPage();
});

// Réglages de cet appareil (roue ⚙) : mode Base / Intermédiaire / Expert, mode téléphone, bulles d'aide, nom de l'appareil.
appliquerReglages();
// Les barres de l'en-tête (1 verte = Base, 2 jaunes = Intermédiaire, 3 rouges = Expert) ouvrent aussi les réglages.
document.querySelector('#bouton-mode').addEventListener('click', () => ouvrirFenetreReglages());
// Fenêtre des réglages ouverte (pour y redessiner l'état du partage Drive), ou null.
/** Carte des projets (0.216.0, Base) : les projets de cet appareil et de Drive, placés à leur centre sur le fond swisstopo. */
function ouvrirCarteDesProjets() {
  // 0.419.0 (n° 93) : seulement les projets que l'utilisateur peut ouvrir (comme « Ouvrir projet »).
  const projets = projetsPermis(projetsReunis(resumes, partage ? { etat: partage.etat, appareil: partage.appareil() } : null, 'date'));
  navigation?.fermer();
  const carte = ouvrirCarteProjets(projets, {
    ouvertId: projet.id,
    appareilId: partage?.appareil().id ?? null,
    quandOuvrir: (p) => (p.local ? actionsProjet.ouvrirProjet(p.id) : actionsProjet.ouvrirDrive(p.drive.dossierId)),
  });
  // La liste de Drive est relue à l'ouverture : « 🔒 ouvert sur xxx » est à jour, la carte se redessine.
  if (partage?.etat.connecte) {
    partage.rafraichirListe().then(() => carte.miseAJour(projetsPermis(projetsReunis(resumes, { etat: partage.etat, appareil: partage.appareil() }, 'date')))).catch(() => {});
  }
}

/**
 * Matériel (0.274.0, Expert, site seulement) : page plein écran à part (materiel/appli.js) ; « ← » ramène à la
 * page Applications. Les projets connus (appareil et Drive) servent à relier chantiers et projets.
 */
function ouvrirMateriel() {
  fenetreReglages?.fermer?.();
  navigation?.fermer();
  ouvrirPageMateriel({
    materiel: partage?.materiel ?? null,
    nomsProjets: async () => [...new Set([
      ...(await stockage.listerProjets()).map(titreProjet),
      ...(partage?.etat.projetsDrive ?? []).map((p) => p.titre).filter(Boolean),
    ])],
    projetsDrive: () => ({ connecte: Boolean(partage?.etat.connecte), projets: partage?.etat.connecte ? partage.etat.projetsDrive ?? [] : [] }),
    quandRetour: () => navigation.ouvrirPage(),
    message: (texte, duree, options) => afficherMessage(texte, duree, options),
    enregistrer: enregistrerFichier,
    // 0.481.0 (n° 151) : nouveau chantier dans Matériel = projet vide « n° - nom » sur cet appareil (sans points ni plans).
    creerProjetVide: async (numero, nom) => {
      const nouveau = creerProjet();
      nouveau.cartouche.affaire = numero;
      nouveau.cartouche.lieu = nom;
      await stockage.enregistrerProjet(completerProjet(nouveau));
      await rafraichirListe();
      return titreProjet(nouveau);
    },
  }).catch((erreur) => afficherMessage(`Matériel : ${erreur.message}`, 8000));
}

/**
 * Calage de plans (0.278.0, Expert, site et Topo Bureau) : page plein écran à part (calage/appli.js). Le plan calé
 * est rangé dans le projet comme un plan importé (dossier choisi, Drive) ; « ← » ramène à la page Applications.
 */
function ouvrirCalage({ depart = null } = {}) {
  fenetreReglages?.fermer?.();
  navigation?.fermer();
  ouvrirPageCalage({
    projet,
    // 0.309.0 : « deja-cale » = ouverte par Importer › Plan DXF (plan déjà en MN95, sans référence).
    depart,
    // Contrôle avec les points levés (0.218.0, barre sur le plan) d'un plan de la liste des plans calés.
    controlerPlan: (id) => commencerControlePlan(id),
    // remplace (0.280.0, nouvel indice) : id du plan calé qu'il remplace (même id, même dossier, couleur et affichage).
    // Tablettes Android (0.285.0) : version simple sur place (points du projet, sans nettoyage ni indices).
    // 0.308.0 : Topo Tablette (Windows) a la version complète, comme le site et Topo Bureau (DWG par ODA s'il est installé).
    // 0.385.0 : Intermédiaire = la version simple partout (plan reçu, caler sur les points du projet ou la canne, enregistrer).
    simple: (estDansAppliAndroid() && !estDansAppliBureau() && !estDansAppliWindows()) || !aAcces('expert'),
    // Canne GNSS (0.385.0) : position du récepteur (mêmes règles qu'un point levé) comme point de la référence.
    prendreGnss: recepteurDisponible() ? () => prendrePointRecepteur() : null,
    // modifier(faire) (0.283.0) : change le projet (afficher un indice, …) sauf en lecture seule.
    modifier: (faire) => {
      if (lectureSeule()) {
        refuserEnLectureSeule();
        return false;
      }
      faire();
      modifie();
      return true;
    },
    // conserve (0.283.0, nouvel indice) : id de l'indice d'avant, GARDÉ dans le projet (caché, marqué archive) ; le
    // nouveau prend son dossier, sa couleur et son affichage. remplace : mise à jour sur place (vérification après coup).
    ajouterPlan: (plan, { remplace = null, conserve = null } = {}) => {
      if (lectureSeule()) {
        refuserEnLectureSeule();
        return null;
      }
      const precedent = conserve ? projet.plansDxf.find((p) => p.id === conserve) : null;
      if (precedent) {
        const { sousDossiers, couleur, transparence, visible } = precedent;
        const groupe = precedent.calage?.groupe ?? precedent.id;
        precedent.calage = { ...precedent.calage, groupe };
        const range = { ...plan, id: nouvelIdentifiant(), sousDossiers, ...(couleur !== undefined ? { couleur } : {}), ...(transparence !== undefined ? { transparence } : {}), ...(visible !== undefined ? { visible } : {}), calage: { ...plan.calage, groupe } };
        projet.plansDxf.push(range);
        // L'indice d'avant va dans les Archives (restaurable, « Afficher cet indice » dans Calage de plans).
        const { archive } = archiver(projet, 'plan', precedent.id);
        if (archive) archive.nom = `${precedent.nom} (indice ${precedent.calage.indice ?? '?'})`;
        modifie();
        return range;
      }
      const ancien = remplace ? projet.plansDxf.find((p) => p.id === remplace) : null;
      if (ancien) {
        const { id, sousDossiers, couleur, transparence, visible } = ancien;
        const range = { ...plan, id, sousDossiers, ...(couleur !== undefined ? { couleur } : {}), ...(transparence !== undefined ? { transparence } : {}), ...(visible !== undefined ? { visible } : {}) };
        projet.plansDxf[projet.plansDxf.indexOf(ancien)] = range;
        modifie();
        return range;
      }
      const range = { ...plan, id: nouvelIdentifiant() };
      projet.plansDxf.push(range);
      modifie();
      return range;
    },
    // Points du projet qui peuvent servir de référence (0.284.0) : levés (bornes, axes implantés relevés), à implanter, contrôle.
    points: () => {
      const vus = new Set();
      return [...projet.leves.flatMap((l) => l.points), ...projet.aImplanter, ...projet.pointsControle].filter((p) => {
        const cle = `${p.nom}|${p.est}|${p.nord}`;
        if (vus.has(cle)) return false;
        vus.add(cle);
        return Number.isFinite(p.est) && Number.isFinite(p.nord);
      });
    },
    // Dossiers du projet proposés à la création d'un plan (TER., CANA…) et dossier choisi en ce moment.
    dossiers: () => lireSousDossiers(projet).map((d) => d.nom),
    dossierDepart: () => { const c = sousDossierChoisi(); return c && c !== SANS_SOUS_DOSSIER ? c : ''; },
    quandRetour: () => navigation.ouvrirPage(),
    message: (texte, duree, options) => afficherMessage(texte, duree, options),
  });
}

/**
 * Comparer des PDF (0.282.0, Expert, site et Topo Bureau) : page plein écran à part (comparateur/appli.js) ; les
 * comparaisons sont rangées dans le projet (projet.comparaisons, PDF dans pdf-<id>.json.gz sur Drive).
 */
function ouvrirComparateur() {
  fenetreReglages?.fermer?.();
  navigation?.fermer();
  ouvrirPageComparateur({
    projet,
    modifie: () => modifie(),
    qui: () => appareilDuJournal().utilisateur || appareilDuJournal().nom || '',
    enregistrer: enregistrerFichier,
    quandRetour: () => navigation.ouvrirPage(),
    message: (texte, duree, options) => afficherMessage(texte, duree, options),
  });
}

/**
 * Plans de chantier (0.286.0, Expert, site et Topo Bureau) : page plein écran à part (plans-chantier/appli.js) ;
 * installation de chantier, phasage, circulation dessinés sur les plans du projet, rangés dans projet.plansChantier.
 */
function ouvrirPlansChantier() {
  fenetreReglages?.fermer?.();
  navigation?.fermer();
  ouvrirPagePlansChantier({
    projet: () => projet, // relu à chaque fois : Drive ou l'Annuler général peuvent remplacer le projet
    modifie: () => modifie(),
    plans: () => plansDuProjet(),
    points: () => pointsDuProjet(),
    // 0.299.0 : points par liste (choisir les listes montrées, noms des points)
    listesPoints: () => [
      ...projet.leves.filter((l) => estMontre(projet, l, 'leve')).map((l) => ({ id: l.id, nom: l.nom, points: l.points })),
      { id: '__implanter', nom: 'À implanter', points: projet.aImplanter },
      { id: '__controle', nom: 'Points de contrôle', points: projet.pointsControle },
    ].filter((l) => l.points?.length),
    // 0.289.0 : surfaces du projet en fond (bords des triangles), enregistrer le PDF / DXF, auteur du cartouche.
    surfaces: () => projet.surfaces.filter((s) => estMontre(projet, s, 'surface')).map((s) => ({ id: s.id, nom: s.nom, type: s.type, triangles: trianglesDeSurface(s.id) })).filter((s) => s.triangles.length > 0),
    enregistrer: enregistrerFichier,
    auteur: () => abreviationActuelle() || appareilDuJournal().utilisateur || appareilDuJournal().nom || '', // 0.407.0 : l'abréviation (MGO)
    lectureSeule: () => lectureSeule(),
    quandRetour: () => navigation.ouvrirPage(),
    message: (texte, duree, options) => afficherMessage(texte, duree, options),
    // 0.370.0 : coupes de la fenêtre Coupe, à poser sur une feuille (cadre « coupe du projet »).
    coupesProjet: () => projet.coupes.filter((c) => c.debut && c.fin).map((c) => fenetreCoupes?.pourPdf(c) ?? { ...c, profils: profilsDeCoupe(c) }),
    outilsPlan, // 0.383.0 : bouton « 3D » : la fenêtre 3D commune, dans la page
    ouvrirExporter: (reglage) => ouvrirExporter(reglage), // 0.404.0 : PDF / DXF dans la fenêtre Exporter commune
  });
}

/**
 * Plateformes (0.300.0, Expert, site et Topo Bureau) : page plein écran à part (plateformes/appli.js) ; les plateformes
 * sont rangées dans projet.plateformes et deviennent des surfaces du projet (type 'plateforme', mises à jour par la page).
 */
function ouvrirPlateformes() {
  fenetreReglages?.fermer?.();
  navigation?.fermer();
  ouvrirPagePlateformes({
    projet: () => projet,
    modifie: () => {
      modifie();
      editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
    },
    plans: () => plansDuProjet(),
    points: () => pointsDuProjet(),
    surfaces: () => projet.surfaces.filter((s) => s.type !== 'plateforme' && estMontre(projet, s, 'surface') && trianglesDeSurface(s.id).length > 0).map((s) => ({ id: s.id, nom: s.nom })),
    trianglesDeSurface: (id) => trianglesDeSurface(id),
    lectureSeule: () => lectureSeule(),
    quandRetour: () => navigation.ouvrirPage(),
    message: (texte, duree, options) => afficherMessage(texte, duree, options),
    outilsPlan, // 0.377.0 : Coupe et 3D communes, ouvertes dans la page
  });
}

// 0.377.0 : Coupe et 3D (fenêtres communes du plan) ouvertes depuis une page plein écran (Plateformes) : la fenêtre se met
// dans la page (une page modale bloque ce qui est derrière), le tracé d'une coupe se fait sur le plan de la page, et les
// surfaces montrées sont celles de la page. contexteOutils = { parent, commencerTrace, arreterTrace, traceEnCours, idsSurfaces }.
let contexteOutils = null;
const outilsPlan = {
  entrer(contexte) {
    contexteOutils = contexte;
  },
  sortir() {
    if (fenetreCoupes?.estOuverte?.()) fenetreCoupes.fermer();
    if (fenetre3d?.estOuverte?.()) fenetre3d.fermer();
    contexteOutils = null;
  },
  ouvrirCoupe: (id) => fenetreCoupes.ouvrir(id),
  ouvrir3d: () => fenetre3d.ouvrir(),
  rafraichir: () => {
    fenetreCoupes?.rafraichir?.();
    fenetre3d?.rafraichir?.();
  },
};
/**
 * 0.383.0 : plans de chantier de la fenêtre 3D (Intermédiaire) : { chantiers: [{ id, pc, objets }], bib }. Depuis la page
 * Plans de chantier : son plan et sa phase ; sinon les plans de chantier montrés sur le plan (menu « Plan »).
 */
function chantiersPour3d() {
  if (!aAcces('intermediaire')) return {};
  let chantiers;
  if (contexteOutils?.chantier) chantiers = [contexteOutils.chantier()].filter((c) => c?.pc);
  else if (contexteOutils) chantiers = [];
  else chantiers = preparerPlansChantier((projet.plansChantier ?? []).filter((pc) => dansAffaire(projet, pc, 'planChantier')), lireChoixPlansChantier(projet.id)).dessin;
  if (!chantiers.length) return {};
  // 0.421.0 (demande n° 83) : une zone se pose sur la surface choisie (onglet 3D), sinon sur la surface Swisstopo du projet.
  const solDeZone = (id) => {
    const s = id ? projet.surfaces.find((x) => x.id === id) : projet.surfaces.find((x) => x.type === 'swisstopo');
    return s ? altitudeDeSurface(s.id) : null;
  };
  return { chantiers, bib: contexteOutils?.bib?.() ?? bibliothequePlansChantier(projet.symboles, () => fenetre3d?.rafraichir?.()), solDeZone };
}

/** Surfaces des fenêtres Coupe et 3D : celles de la page (contexteOutils) ou celles montrées sur le plan. */
function surfacesDesOutils() {
  if (!contexteOutils?.idsSurfaces) return surfacesAffichees();
  const ids = new Set(contexteOutils.idsSurfaces());
  return projet.surfaces.filter((s) => ids.has(s.id));
}

// 0.377.0 : mise en page commune des PDF (cartouche, logos, Nord, barre d'échelle, titre) : réglage du projet ouvert,
// lu par les PDF (export/feuille-commune.js) ; la fenêtre s'ouvre depuis tout bouton [data-ouvrir-mise-en-page].
definirMiseEnPage(() => (projet ? reglagesMiseEnPage(projet) : null));
document.addEventListener('click', (evenement) => {
  if (!evenement.target.closest?.('[data-ouvrir-mise-en-page]')) return;
  evenement.preventDefault();
  ouvrirMiseEnPage({ projet: () => projet, modifie: () => modifie(), message: (t, d) => afficherMessage(t, d), lectureSeule: () => lectureSeule() });
});

/** Métré (0.376.0, Intermédiaire) : page plein écran à part (metre/appli.js) ; postes rangés dans projet.postesMetre (par affaire). */
function ouvrirMetre() {
  fenetreReglages?.fermer?.();
  navigation?.fermer();
  ouvrirPageMetre({
    projet: () => projet,
    modifie: () => modifie(),
    plans: () => plansDuProjet(),
    points: () => pointsDuProjet(),
    dansAffaire: (poste) => dansAffaire(projet, poste, 'metre'),
    nouvelId: () => nouvelIdentifiant(),
    lectureSeule: () => lectureSeule(),
    quandRetour: () => navigation.ouvrirPage(),
    message: (texte, duree, options) => afficherMessage(texte, duree, options),
    enregistrer: (blob, nom) => enregistrerFichier(blob, nom),
    nomFichier: (contenu) => nomFichierExport(cartoucheActif(projet)?.affaire ?? nomDeFichierProjet(projet), contenu),
    ouvrirExporter: (reglage) => ouvrirExporter(reglage), // 0.405.0 : CSV dans la fenêtre Exporter commune
  });
}

/** Planning chantier (0.495.0, n° 152, Intermédiaire) : page plein écran (planning/appli.js) ; rangé dans projet.planning. */
function ouvrirPlanningChantier() {
  fenetreReglages?.fermer?.();
  navigation?.fermer();
  ouvrirPagePlanning({
    projet: () => projet,
    modifie: () => modifie(),
    nouvelId: () => nouvelIdentifiant(),
    lectureSeule: () => lectureSeule(),
    quandRetour: () => navigation.ouvrirPage(),
    message: (texte, duree, options) => afficherMessage(texte, duree, options),
  });
}

/** Postes du métré de l'affaire choisie (0.405.0 : catégorie « Métré » de la fenêtre Exporter). */
const postesMetreExport = () => (projet.postesMetre ?? []).filter((p) => dansAffaire(projet, p, 'metre'));

let fenetreReglages = null;
/** Fenêtre des réglages ⚙ (0.156.0 : tuile « Réglages » de la page Applications, ou la pyramide du mode). */
function ouvrirFenetreReglages(page = null) {
  // 0.160.0 : une vraie page (plein écran) ; « ← » ramène à la page Applications.
  fenetreReglages?.fermer?.();
  navigation?.fermer();
  fenetreReglages = ouvrirReglages({
    enPage: true,
    page,
    message: (texte) => afficherMessage(texte, 3000, { ok: true }), // 0.406.0 : fenêtre Entreprise
    quandRetour: () => navigation.ouvrirPage(),
    aideActive: document.body.classList.contains('aide-active'),
    basculerAide: () => document.querySelector('#bouton-aide').click(),
    fermerAppli: estDansAppliAndroid() && typeof window.AppliAndroid.fermerAppli === 'function' ? fermerAppli : null,
    // Partie « Récepteur » des réglages (appli Android) : ouvre la fenêtre du récepteur.
    recepteur: recepteurDisponible() ? () => document.dispatchEvent(new CustomEvent('ouvrir-recepteur')) : null, // 0.277.0 : pas dans Topo Bureau
    changerMode: () => {
      adapterAuMode();
      recalculer();
    },
    // Partage par Google Drive (dans les réglages depuis la version 0.54.0).
    partage: partage
      ? {
          html: (options) => blocPartage({ etat: partage.etat, appareil: partage.appareil(), noms: lireNomsMateriel() }, options),
          actions: {
            connecterDrive: () => partage.connecter(),
            deconnecterDrive: () => partage.deconnecter(),
            envoyerDrive: () => partage.envoyerMaintenant(),
            reprendreLaMain: () => partage.prendreLaMain(),
            rendreLaMain: () => rendreLaMainSure('rendue à la main'),
            reprendreApresRendu: () => partage.reprendreApresRendu(),
            // Recap des contrôles (0.119.0, Expert) : refait tout de suite (sinon une fois par jour).
            mettreAJourRecap: async () => {
              afficherMessage('Recap des contrôles : mise à jour…', null);
              const { erreur } = await partage.mettreAJourRecap({ forcer: true });
              afficherMessage(erreur ? `Recap impossible : ${erreur}` : 'Recap mis à jour : Drive › App Topo › Recap › Recap App Topo.xlsx', 6000);
            },
            nommerAppareil: (nom) => {
              partage.nommerAppareil(nom);
              fenetreReglages?.rafraichir();
            },
            nommerUtilisateur: (nom) => {
              partage.nommerUtilisateur(nom);
              majTuileUtilisateur();
              fenetreReglages?.rafraichir();
            },
            choisirArticle: (numero) => {
              partage.choisirArticle(numero);
              fenetreReglages?.rafraichir();
            },
          },
        }
      : null,
  });
}

/**
 * On quitte ce que le nouveau mode cache (onglet Calculs en Base, Dessin, guidage de lame et talus
 * avant Expert). Rien n'est supprimé : en repassant dans un mode plus complet, tout est là.
 */
function adapterAuMode() {
  definirFiltreApplications(estModeBase()); // 0.259.0 : filtre par dossier dans les applications : Base seulement
  // Guidage de lame : mode Expert seulement.
  if (terrain.mode === 'lame' && !lameActive()) {
    terrain.mode = 'lever';
    retenirReglagesTerrain();
    majBoutonsTerrain();
  }
  if (estModeBase() && estPartieCalculs(document.body.dataset.onglet)) afficherOnglet('projets');
  else if (!aAcces('expert') && document.body.dataset.onglet === 'dessin') afficherOnglet('volumes');
  if (!aAcces('expert') && ['reseaux', 'test-laser'].includes(document.body.dataset.onglet)) afficherOnglet('projets'); // Réseaux, Test laser : Expert seulement
  if (!aAcces('expert') && terrain.implantation === 'talus') {
    terrain.implantation = 'ligne';
    retenirReglagesTerrain();
  }
}

/**
 * Fermer l'appli (bouton des réglages ⚙, appli Android seulement) : le projet part d'abord sur
 * Drive et son verrou est rendu (5 s au plus).
 */
async function fermerAppli() {
  if (!confirm('Fermer l\'appli ?')) return;
  if (!(await envoyerAvantFermeture())) return;
  afficherMessage('Fermeture…', null);
  window.AppliAndroid.fermerAppli();
}

// 0.419.0 (demande n° 84) : croix de la fenêtre de Topo Bureau / Topo Tablette Windows : même fermeture que le bouton
// « Fermer l'appli », sans la question (le projet part sur Drive et la main est rendue, 5 s au plus).
window.__topoAvantFermeture = async () => {
  let fermer = true;
  try {
    fermer = await envoyerAvantFermeture(); // 0.461.0 (n° 135) : envoi réussi, ou « Fermer quand même »
  } finally {
    if (fermer) {
      afficherMessage('Fermeture…', null);
      window.AppliAndroid?.fermerAppli?.();
    }
  }
};

// --- Accès aux données du projet ---

const pointsDuLeve = (id) => projet.leves.find((l) => l.id === id)?.points ?? [];

/** Triangles d'une surface du projet (ou [] si elle n'est pas calculable). */
const trianglesDeSurface = (id) => surfacesCalculees.get(id)?.triangles ?? [];

/** Surfaces affichées : celles du levé coché, et les surfaces importées (LandXML, DXF). */
function surfacesAffichees() {
  const leve = leveActif(projet);
  return projet.surfaces.filter((s) => estImportee(s) || s.leveId === leve?.id);
}

/**
 * Nom d'une surface dans les listes : avec sa nature (si son nom ne la dit pas déjà),
 * son format si elle est importée, et son levé s'il y en a plusieurs.
 */
function etiquetteSurface(surface) {
  const nature = nomNature(surface.nature);
  const precisions = [];
  if (nature && !surface.nom.toLowerCase().includes(nature.toLowerCase())) precisions.push(nature.toLowerCase());
  if (estImportee(surface)) precisions.push(origineSurface(surface));
  const texte = precisions.length > 0 ? `${surface.nom} (${precisions.join(', ')})` : surface.nom;
  const leve = projet.leves.find((l) => l.id === surface.leveId);
  return `${projet.leves.length > 1 && leve ? `${texte} · ${leve.nom}` : texte}${suffixeDossiers(projet, surface, 'surface')}`;
}

/**
 * Calcul de volume dessiné sur une surface (couleurs remblai / déblai et étiquette du volume) :
 * celui montré avec « Voir sur le plan » s'il porte sur cette surface, sinon le premier calculé.
 */
function calculDuPlan(surface) {
  const calculable = (c) => c.surface1Id === surface.id && resultatsCalculs.get(c.id) && !resultatsCalculs.get(c.id).erreurs;
  return projet.calculs.find((c) => c.id === calculMontre && calculable(c)) ?? projet.calculs.find(calculable) ?? null;
}

// --- Écrans ---

// Projet › Exporter (0.92.1) : tous les exports au même endroit (voir export/module.js).
// Onglets « Import » (Expert) et « Exporter » de l'onglet Projet (0.103.0) : un seul ouvert à la
// fois, juste sous le projet ouvert ; le retoucher le referme. Fermés au démarrage.
let ongletProjet = null;
/** Montre l'onglet demandé ('import', 'export' ou null), ou remet à jour celui ouvert (après un changement de mode). */
function montrerOngletProjet(onglet = ongletProjet) {
  ongletProjet = onglet === 'import' && !aAcces('expert') ? null : onglet;
  document.querySelector('#importer').hidden = ongletProjet !== 'import';
  document.querySelector('#exporter-projet').hidden = ongletProjet !== 'export';
  for (const bouton of document.querySelectorAll('[data-onglet-projet]')) {
    const actif = bouton.dataset.ongletProjet === ongletProjet;
    bouton.classList.toggle('actif', actif);
    bouton.setAttribute('aria-pressed', String(actif));
  }
  rattraperEcrans();
}
document.querySelector('.onglets-projet').addEventListener('click', (evenement) => {
  const bouton = evenement.target.closest('[data-onglet-projet]');
  if (!bouton) return;
  montrerOngletProjet(bouton.dataset.ongletProjet === ongletProjet ? null : bouton.dataset.ongletProjet);
});

// 0.403.0 (demande n° 39) : une seule fenêtre Exporter : format, puis « Quoi ? » par catégories, tout dans un seul fichier.
// 0.404.0 (étape 2) : les mêmes actions servent la fenêtre Exporter ouverte depuis les applis (ouvrirExporter).
const actionsExport = {
  elements: () => elementsExport(),
  idProjet: () => projet?.id ?? '',
  sources: {
    donneesPlan: (selection) => donneesPlanExport(selection),
    liste: (id) => donneesListe(id === 'controle:points' ? 'controle' : dessinDe(id) ? 'dessin' : 'leve', id),
    photosAvecDessins: (photos) => photosAvecDessins(photos),
    pointsDesSurfaces: (stocks) => stocks.flatMap((s) => (s.points?.length ? s.points : pointsDuLeve(s.leveId))),
    pdfControles: async () => (await import('./export/pdf-controles.js')).pdfControles(projet),
    csvControles: () => csvControles(projet.controles),
    csvImplantations: () => csvImplantations(projet.implantations),
    planDxf: (id) => planDxfPourExport(id),
    // 0.420.0 (demande n° 95) : plans DXF cochés → fond des PDF (fonction de dessin, ou null s'il n'y en a pas).
    dessinerPlans: (selection) => {
      const plans = plansDuProjet().filter((p) => selection.has(p.id));
      return plans.length ? (canvas, vue) => dessinerPlansDxf(canvas, plans, vue, 1) : null;
    },
    // 0.405.0 : mesures de Calculs (calculées, avec les points de leurs levés), réseaux, métré.
    mesures: (ids) => {
      const mesures = projet.mesures.filter((m) => ids.includes(m.id)).map((mesure) => ({ mesure, resultat: resultatsMesures.get(mesure.id) })).filter(({ resultat }) => resultat && !resultat.erreurs);
      const points = [...new Set(mesures.map(({ mesure }) => mesure.leveId))].flatMap((id) => pointsDuLeve(id));
      return { mesures, points };
    },
    reseaux: (ids) => (projet.canalisations ?? []).filter((r) => ids.includes(r.id)),
    postesMetre: () => postesMetreExport(),
    // 0.404.0 : coupes en DXF (à plat) et en image, dessinées comme dans la fenêtre Coupe.
    dxfCoupes: (ids) => fenetreCoupes.dxfCoupes(projet.coupes.filter((c) => ids.includes(c.id))),
    imageCoupe: (id) => fenetreCoupes.imagePng(projet.coupes.find((c) => c.id === id)),
    nomFichier: (contenu, date) => nomFichierExport(cartoucheActif(projet).affaire || nomDeFichierProjet(projet), contenu, date),
  },
  // Cadastre · Swisstopo · photo en un clic (0.121.0) : ZIP avec le DXF et le GeoTIFF.
  exporterPaquet: async (options, dire) => {
    const resultat = await fabriquerPaquet(projet, options, {
      trianglesDe: (surface) => surfacesCalculees.get(surface.id)?.triangles ?? [],
      // Une surface Swisstopo (ou importée) garde ses propres points ; sinon ceux de son levé.
      pointsDe: (surface) => surface.points ?? pointsDuLeve(surface.leveId),
      dire,
    });
    if (resultat.erreur) {
      dire(resultat.erreur);
      return;
    }
    dire(`Prêt : ${resultat.nom}`);
    telecharger(resultat.blob, resultat.nom);
  },
  exporterProjet: () => {
    const complet = completerProjet(projet);
    telecharger(new Blob([ecrireFichierProjet(complet)], { type: 'application/json' }), `${nomDeFichierProjet(complet)}.topo.json`);
  },
  // 0.430.0 (demande n° 98, Expert) : Transférer = copier les éléments cochés dans un autre projet de l'appareil (existant ou
  // nouveau). Le projet ouvert ne change pas (voir topo/transfert.js).
  peutTransferer: (id) => contenuDuTransfert(projet, [id]).elements.length > 0 || ['controle:points', 'controles', 'implantations'].includes(id),
  projetsPourTransfert: async () => (await stockage.listerProjets())
    .filter((p) => p.id !== projet.id)
    .map((p) => ({ id: p.id, titre: titreProjet(p) }))
    .sort((a, b) => a.titre.localeCompare(b.titre, 'fr')),
  transferer: async (selection, idCible) => {
    let cible;
    if (idCible === 'nouveau') {
      const nouveau = nouveauProjetSansNom();
      const nom = await demanderTexte({ titre: 'Nom du nouveau projet', valeur: nouveau.nomAuto });
      if (nom == null) return 'Transfert abandonné.';
      nouveau.nom = nom.trim();
      if (nouveau.nom) delete nouveau.nomAuto;
      cible = nouveau;
    } else {
      const lu = await stockage.lireProjet(idCible);
      if (!lu) throw new Error('Ce projet n\'est plus sur l\'appareil.');
      cible = completerProjet(lu);
    }
    const bilan = transfererVersProjet(projet, cible, selection);
    if (bilan.copies) {
      prefixerNoms(cible);
      await stockage.enregistrerProjet(cible);
      await rafraichirListe();
    }
    return phraseDuTransfert(bilan, titreProjet(cible));
  },
};
const moduleExport = creerModuleExport(document.querySelector('#exporter-projet'), actionsExport);

/**
 * Fenêtre Exporter depuis une appli (0.404.0, étape 2 de la demande n° 39) : la page Exporter, déjà réglée sur ce qu'on
 * regarde. reglage : { format, ids (cochés), extras ({ cle: [éléments de l'appli] }), boutonsEnPlus }.
 */
function ouvrirExporter(reglage = {}) {
  if (!projet) return;
  ouvrirFenetreExporter(actionsExport, projet, reglage);
}

/** Retire un point de contrôle (et ses photos) après confirmation. 0.209.0 : partagé par la page Gérer et le tableau de points. */
function retirerPointControleConfirme(id) {
  const point = projet.pointsControle.find((p) => p.id === id);
  if (!point || !confirm(`Enlever ${point.nom} des points de contrôle ?`)) return;
  projet.pointsControle = projet.pointsControle.filter((p) => p.id !== id);
  projet.photosControle = (projet.photosControle ?? []).filter((ph) => ph.pointId !== id);
  if (autocontrole.cible?.id === id) autocontrole.cible = null;
  modifie();
}

const ecranImport = creerEcranImport(document.querySelector('#importer'), document.querySelector('#contenu-projet'), {
  choisirAffaires: (id) => choisirAffairesDeLElement(id),
  choisirDossiers: (id) => choisirDossiersDeLElement(id),
  ajoutAffaire: () => aPlusieursAffaires(projet) && aAcces('expert'),
  exporterListe: (type, id) => exporterListe(type, id),
  exporterPlanRecale: (id) => exporterPlanRecale(id),
  commencerDemolition: () => commencerDemolition(),
  remettreBatiments: () => remettreLesBatiments(),
  importerSurface: (fichier) => importerSurface(fichier),
  colorerListe: (id, couleur) => colorerListe(id, couleur),
  importerPointsControle: (fichier) => importerPointsControle(fichier),
  importerPoints: async (fichier) => {
    try {
      const texteFichier = await fichier.text();
      // 0.244.0 : un plan, un PDF ou un LandXML donné comme liste de points : on dit où l'importer.
      const mauvais = messageMauvaisBouton(fichier.name, texteFichier.slice(0, 200));
      if (mauvais) throw new Error(mauvais);
      const resultat = lirePoints(texteFichier);
      // 0.219.0 : noms répétés dans le fichier : ignorer / renommer / importer quand même.
      // 0.244.0 (audit) : on compare aussi aux noms déjà dans le projet (autres listes).
      const traite = await choisirTraitementDoublons([...nomsDuProjet(projet)], resultat.points, fichier.name);
      if (traite.mode === null) return;
      resultat.points = traite.points;
      if (traite.renommes.length > 0) resultat.avertissements = [...(resultat.avertissements ?? []), `${traite.renommes.length} nom(s) en double renommé(s) : ${traite.renommes.slice(0, 5).map((r) => `${r.avant} → ${r.apres}`).join(', ')}`];
      // 0.244.0 (Expert) : avertir (sans refuser) des points hors de la zone Genève–Vaud (fichier pas en MN95 ?).
      const horsZone = avertissementHorsZone(resultat.points);
      if (horsZone) resultat.avertissements = [...(resultat.avertissements ?? []), horsZone];
      dernierImport = { ...resultat, nomFichier: fichier.name };
      if (resultat.points.length > 0) {
        // Simple liste de points, ou levé (0.77.0) : rangé dans Lever, à compléter dans Terrain › Lever.
        const choix = await demanderChoix({
          titre: `${resultat.points.length} point(s) dans « ${fichier.name} »`,
          texte: 'C\'est quoi ?',
          boutons: [['liste', 'Liste de points'], ...NATURES_IMPORT].map(([cle, titre], i) => ({ cle, texte: titre, detail: i === 0 ? '' : 'levé', principal: i === 0 })),
        });
        // 0.244.0 : liste de points importée = préfixe fixe « Imp- », sans l'extension du fichier.
        const leve = ajouterLeve(projet, choix === 'liste' ? `${PREFIXE_IMPORT}${fichier.name.replace(/\.[^./\\]+$/, '')}` : fichier.name, resultat.points);
        if (choix !== 'liste') {
          const surface = leveDepuisFichier(projet, leve, choix);
          projet.calculs = calculsAutomatiques(projet.calculs, projet.surfaces, surface);
          leveDirect.stockId = surface.id;
          editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
          montrerStockEnCours();
        }
      }
    } catch (erreur) {
      dernierImport = { nomFichier: fichier.name, format: '?', points: [], erreurs: [{ ligne: '-', message: erreur.message }], avertissements: [] };
    }
    modifie({ recadrer: true });
  },
  choisirLeve: (id) => {
    projet.leveActifId = id;
    montrerUneSurfaceDuLeve();
    modifie({ recadrer: true });
  },
  renommerLeve: (id, nom) => {
    const leve = projet.leves.find((l) => l.id === id);
    // 0.244.0 : le préfixe « Imp- » des listes importées reste fixe.
    if (leve && nom) leve.nom = leve.nom.startsWith(PREFIXE_IMPORT) && !nom.startsWith(PREFIXE_IMPORT) ? `${PREFIXE_IMPORT}${nom}` : nom;
    modifie();
  },
  // 0.251.0 (Expert) : modifier la liste des sous-dossiers (partagée par Drive) ; remplace les « types » de plans.
  modifierSousDossiers: async () => {
    const actuels = lireSousDossiers().map((t) => t.nom).join(', ');
    const texte = await demanderTexte({ titre: 'Dossiers du projet (séparés par des virgules)', valeur: actuels });
    if (texte == null) return;
    const noms = nettoyerSousDossiers(texte);
    if (noms.length === 0) {
      afficherMessage('Il faut au moins un dossier', 4000);
      return;
    }
    enregistrerSousDossiers(noms);
    afficherMessage('Dossiers enregistrés (partagés par Drive)', 3000);
    recalculer();
  },
  // Coche / décoche un dossier sur un élément (liste de points, surface, plan, dessin, réseau) : Expert.
  basculerSousDossier: (genre, id, nom, present) => {
    if (refuserEnLectureSeule()) return;
    const element = elementDeGenre(genre, id);
    if (!element) return;
    element.sousDossiers = basculerSousDossier(element, nom, present);
    // Une liste (levé) range aussi ses surfaces : elles suivent le levé (voir dossiersEffectifs).
    modifie();
  },
  // 0.309.0 (demande du 24.11) : la tuile « Plan DXF » ouvre l'import d'un plan déjà calé du Calage de plans
  // (DXF / DWG par ODA, nettoyage, indices, contrôles) ; les tablettes Android gardent l'import simple ci-dessous.
  importPlanCaleDisponible: () => !(estDansAppliAndroid() && !estDansAppliBureau() && !estDansAppliWindows()),
  dwgDisponible: () => peutConvertirDwg(),
  // 0.447.0 (n° 125, 126) : PDF, DXF ou DWG : Calage de plans, « nouveau plan » (un plan déjà en MN95 est reconnu).
  importerPlanCale: () => ouvrirCalage({ depart: 'nouveau' }),
  importerPlanDxf: async (fichier) => {
    afficherMessage(`Lecture du plan « ${fichier.name} »…`, null);
    // On laisse le message s'afficher avant la lecture (quelques secondes pour un gros plan).
    await new Promise((fin) => setTimeout(fin, 30));
    try {
      const { plan: lu, erreur } = lirePlanDxf(texteDuDxf(new Uint8Array(await fichier.arrayBuffer())), fichier.name);
      if (erreur || !lu.bornes) {
        dernierPlan = { nom: fichier.name, erreur: erreur ?? 'aucun objet dessiné trouvé' };
        afficherMessage('Plan non importé');
        recalculer();
        return;
      }
      // 0.391.0 (demande du 02.12) : plan compliqué (objets non lus, très gros) : prévenir, l'utilisateur choisit.
      afficherMessage(`Plan « ${fichier.name} » lu`, 1500);
      if (!(await accepterPlanComplique(lu, fichier.name))) {
        dernierPlan = { nom: fichier.name, erreur: 'pas repris : à nettoyer dans AutoCAD avant' };
        afficherMessage('Plan non importé : nettoyez-le dans AutoCAD, puis recommencez', 5000);
        recalculer();
        return;
      }
      const avertissements = [];
      if (!estEnMn95(lu.bornes)) {
        avertissements.push('Ce plan ne semble pas être en MN95 (Est 2 480 000 à 2 840 000, Nord 1 070 000 à 1 300 000) : à recaler depuis la page Plans.');
      }
      const ignores = Object.entries(lu.compte.ignores);
      if (ignores.length > 0) avertissements.push(`Non affiché(s) : ${ignores.map(([type, n]) => `${n} ${type}`).join(', ')} (hachures, images… : seuls les traits, textes, cercles et aplats sont lus).`);
      // 0.194.0 (Expert) : nom, type (GEOOFF, TER, CANA…) et recalage au choix, avant de ranger le plan.
      // 0.217.0 : la fenêtre dit si le plan est déjà en coordonnées suisses (MN95) ou non, et propose le recalage qui va avec.
      const dejaEnMn95 = estEnMn95(lu.bornes);
      const choix = await demanderChamps({
        titre: `Plan « ${fichier.name} »`,
        note: dejaEnMn95
          ? { ton: 'ok', texte: '✓ Coordonnées suisses (MN95) : le plan semble déjà en place.' }
          : { ton: 'alerte', texte: '⚠ Pas en coordonnées suisses (MN95) : le plan est à recaler.' },
        champs: [
          { cle: 'nom', titre: 'Nom du plan', valeur: (lu.nom ?? fichier.name).replace(/\.dxf$/i, '') },
          champSousDossier(),
          // 0.214.0 : « Non (déjà calé) » : le plan est déjà en MN95, rien à recaler ni à signaler.
          { cle: 'recaler', titre: 'Recalage', choix: [['non', 'Plus tard'], ['oui', 'Recaler maintenant'], ['cale', 'Non (déjà calé)']], valeur: dejaEnMn95 ? 'cale' : 'oui' },
        ],
      });
      if (!choix) {
        afficherMessage('Plan non importé');
        recalculer();
        return;
      }
      const nouveau = { id: nouvelIdentifiant(), importeLe: new Date().toISOString(), ...lu, nom: choix.nom || lu.nom, sousDossiers: await sousDossiersChoisis(choix.sousDossier), ...(choix.recaler === 'cale' ? { dejaCale: true } : {}) };
      projet.plansDxf.push(nouveau);
      dernierPlan = { nom: nouveau.nom, avertissements: choix.recaler === 'cale' ? avertissements.filter((a) => !a.includes('MN95')) : avertissements };
      afficherMessage(`Plan « ${nouveau.nom} » importé : ${lu.compte.objets} objets`, 4000);
      modifie();
      if (choix.recaler === 'oui') commencerRecalage(nouveau.id);
      else if (choix.recaler === 'cale') commencerControlePlan(nouveau.id); // 0.218.0 : plan déjà calé : contrôle tout de suite
    } catch (erreur) {
      dernierPlan = { nom: fichier.name, erreur: erreur.message };
      afficherMessage('Plan non importé');
      recalculer();
    }
  },
  // 0.129.0 : plan PDF (Expert, Projet › Import) : les traits du PDF deviennent un plan DXF.
  // 0.130.0 : un PDF sans traits (scanné) devient une image en fond, recalée avec « Manuel ».
  importerPlanPdf: async (fichier) => {
    let doc = null;
    try {
      afficherMessage(`Ouverture du PDF « ${fichier.name} »…`, null);
      const pdfjs = await chargerPdfjs();
      doc = await ouvrirPdf(pdfjs, new Uint8Array(await fichier.arrayBuffer()));
      const pages = doc.numPages;
      let page = 1;
      if (pages > 1) {
        afficherMessage(`PDF ouvert : ${pages} pages`, 1500);
        const choix = await demanderChamps({ titre: `Plan PDF « ${fichier.name} »`, champs: [{ cle: 'page', titre: `Page (1 à ${pages})`, valeur: '1', clavier: 'chiffres' }] });
        if (!choix) return;
        page = Number(choix.page);
        if (!Number.isInteger(page) || page < 1 || page > pages) throw new Error(`page « ${choix.page} » : choisis un nombre de 1 à ${pages}`);
      }

      afficherMessage(`Lecture du PDF (page ${page})…`, null);
      await new Promise((fin) => setTimeout(fin, 30));
      const contenu = await contenuDeLaPage(doc, page, pdfjs.OPS);
      const nomDeBase = fichier.name.replace(/\.pdf$/i, '');
      // Vectoriel → traits ; sans traits mais avec une image (scanné) → image (choix d'office, validé le 05.11).
      const scanne = contenu.traits.length === 0 && contenu.textes.length === 0;
      if (scanne && contenu.images === 0) throw new Error('aucun trait ni image sur cette page');
      afficherMessage(scanne ? 'PDF scanné : il sera posé en image' : `PDF en traits : ${contenu.traits.length} traits`, 2500);
      // 0.217.0 : comme pour un DXF, la fenêtre le dit : un PDF est une page (en points), jamais en coordonnées suisses.
      const valeurs = await demanderChamps({
        titre: `Plan PDF « ${fichier.name} »${scanne ? ' (image)' : ''}`,
        note: { ton: 'alerte', texte: '⚠ Un PDF n\'est pas en coordonnées suisses (MN95) : le plan est à recaler.' },
        champs: [
          // 0.239.0 : même début que pour un DXF (Nom, Type, Recalage), puis les réglages propres au PDF.
          // 0.230.0 : le nom se demande à l'import (le préfixe « PDF- » est ajouté devant).
          { cle: 'nom', titre: 'Nom du plan (« PDF- » est ajouté devant)', valeur: pages > 1 ? `${nomDeBase} (page ${page})` : nomDeBase },
          // 0.213.0 : comme pour un DXF : type du plan (liste partagée) et recalage tout de suite ou plus tard.
          champSousDossier(),
          { cle: 'recaler', titre: 'Recalage', choix: [['non', 'Plus tard'], ['oui', 'Recaler maintenant'], ['cale', 'Non (déjà calé)']], valeur: 'non' },
          // 0.230.0 (retour sur le 0.145) : au choix, convertir les traits en DXF ou importer la page en image.
          // Un PDF scanné n'a pas de traits : il ne peut être qu'une image.
          ...(scanne ? [] : [{ cle: 'mode', titre: 'Importer', choix: [['dxf', 'Convertir en DXF (traits, textes, calques)'], ['image', 'En image (la page telle quelle)']], valeur: 'dxf' }]),
          { cle: 'echelle', titre: 'Échelle du plan 1:', valeur: '', exemple: '500 (vide si inconnue)', clavier: 'chiffres' },
          // 0.239.0 : la netteté n'a de sens que pour une image : cachée quand on convertit en DXF.
          { cle: 'nettete', titre: 'Netteté de l\'image', choix: NETTETES.map(([cle, titre, dpi]) => [cle, `${titre} (${dpi} dpi)`]), valeur: NETTETE_DEPART, ...(scanne ? {} : { visibleSi: { cle: 'mode', valeur: 'image' } }) },
        ],
      });
      if (!valeurs) return;
      const { echelle, erreur: erreurEchelle } = lireEchelle(valeurs.echelle);
      if (erreurEchelle) throw new Error(erreurEchelle);

      // Préfixe fixe « PDF- » (0.132.0) ; le nom est celui tapé dans la fenêtre (0.230.0).
      const enImage = scanne || valeurs.mode === 'image';
      if (!sansPrefixe(valeurs.nom, PREFIXE_PDF).trim()) throw new Error('le nom du plan est vide');
      const nom = avecPrefixe(valeurs.nom, PREFIXE_PDF);
      const avertissements = valeurs.recaler === 'cale' ? [] : [`Plan PDF : pas en MN95, à recaler depuis la page Plans${enImage ? ' (accroche « Manuel » : loupe)' : ''}.`];
      if (!echelle) avertissements.push('Sans échelle : le plan est à la taille de la feuille, le recalage trouvera l\'échelle.');
      let lu;
      if (enImage) {
        const rendu = facteurDeRendu(contenu.largeur, contenu.hauteur, valeurs.nettete);
        afficherMessage(`Image de la page (${rendu.dpi} dpi)…`, null);
        await new Promise((fin) => setTimeout(fin, 30));
        const image = await imageDeLaPage(doc, page, rendu.facteur);
        lu = planImagePdf({ nom, largeurPt: image.largeurPt, hauteurPt: image.hauteurPt, echelle, donnees: image.donnees, pixels: image.pixels });
        const octets = image.donnees.length * 0.75;
        const taille = octets >= 1e6 ? `${(octets / 1e6).toFixed(1)} Mo` : `${Math.max(1, Math.round(octets / 1e3))} Ko`;
        if (rendu.reduite) avertissements.push(`Page très grande : image réduite à ${rendu.dpi} dpi (${image.pixels.largeur} × ${image.pixels.hauteur} pixels).`);
        avertissements.push(`Image de ${taille} (envoyée avec le projet sur Drive).`);
      } else {
        const lecture = lirePlanDxf(dxfDuPdf(contenu, echelle), nom, { precision: precisionPdf(echelle) });
        if (lecture.erreur || !lecture.plan.bornes) throw new Error(lecture.erreur ?? 'aucun objet dessiné trouvé');
        lu = lecture.plan;
        if (contenu.images > 0) avertissements.push(`${contenu.images} images du PDF non reprises (seuls les traits et les textes sont lus).`);
      }
      const nouveauPlan = { id: nouvelIdentifiant(), importeLe: new Date().toISOString(), ...lu, sousDossiers: await sousDossiersChoisis(valeurs.sousDossier), ...(valeurs.recaler === 'cale' ? { dejaCale: true } : {}), pdf: { page, echelle, image: enImage } };
      projet.plansDxf.push(nouveauPlan);
      dernierPlan = { nom, avertissements };
      afficherMessage(`Plan PDF « ${nom} » importé${enImage ? ' en image' : ` : ${lu.compte.objets} objets`}`, 4000);
      modifie();
      if (valeurs.recaler === 'oui') commencerRecalage(nouveauPlan.id);
      else if (valeurs.recaler === 'cale') commencerControlePlan(nouveauPlan.id);
    } catch (erreur) {
      const message = messagePdf(erreur);
      dernierPlan = { nom: fichier.name, erreur: message };
      afficherMessage(`Plan PDF non importé : ${message}`, 8000);
      recalculer();
    } finally {
      doc?.loadingTask?.destroy();
    }
  },
  // 0.262.0 (Expert) : maquette IFC (bâtiment, structure) : vue en plan coupée à une altitude et sur les coupes.
  importerIfc: async (fichier) => {
    try {
      afficherMessage(`Lecture de l'IFC « ${fichier.name} »… (quelques secondes)`, null);
      await new Promise((fin) => setTimeout(fin, 30));
      const { lireIfc } = await import('./import/ifc.js');
      const octets = new Uint8Array(await fichier.arrayBuffer());
      // Un IFC commence toujours par « ISO-10303-21 » (format STEP) : sinon, le dire tout de suite.
      if (!new TextDecoder().decode(octets.subarray(0, 64)).includes('ISO-10303-21')) throw new Error('ce n\'est pas un fichier IFC (texte « ISO-10303-21 » absent au début)');
      const { maquette, compte, schema } = await lireIfc(octets);
      const bornes = bornesMaquette(maquette);
      if (!bornes) throw new Error('aucun objet en 3D trouvé dans ce fichier');
      afficherMessage(`IFC lu : ${compte.objets} objets`, 1500);
      const avertissements = [];
      const enMn95 = estEnMn95(bornes);
      if (!enMn95) avertissements.push('Cette maquette ne semble pas être en MN95 (Est 2 480 000 à 2 840 000, Nord 1 070 000 à 1 300 000) : à recaler depuis la page Plans (accroche sur les coins de la coupe en plan).');
      if (compte.ignores > 0) avertissements.push(`${compte.ignores} objet(s) sans forme lisible, pas repris.`);
      if (maquette.niveaux.length === 0) avertissements.push('Pas de niveau (étage) dans le fichier : coupe à une altitude tapée ou à celle du récepteur.');
      const choix = await demanderChamps({
        titre: `Maquette IFC « ${fichier.name} »`,
        note: enMn95
          ? { ton: 'ok', texte: `✓ Coordonnées suisses (MN95) : la maquette semble en place. ${compte.objets} objets, ${maquette.niveaux.length} niveaux.` }
          : { ton: 'alerte', texte: '⚠ Pas en coordonnées suisses (MN95) : la maquette est à recaler.' },
        champs: [
          { cle: 'nom', titre: 'Nom de la maquette', valeur: fichier.name.replace(/\.ifc$/i, '') },
          champSousDossier(),
          // 0.263.0 : comme pour un plan DXF (accroche sur les coins de la coupe en plan).
          { cle: 'recaler', titre: 'Recalage', choix: [['non', 'Plus tard'], ['oui', 'Recaler maintenant'], ['cale', 'Non (déjà calé)']], valeur: enMn95 ? 'cale' : 'oui' },
        ],
      });
      if (!choix) {
        afficherMessage('Maquette IFC non importée');
        return;
      }
      const nouveau = {
        id: nouvelIdentifiant(),
        importeLe: new Date().toISOString(),
        nom: choix.nom || fichier.name.replace(/\.ifc$/i, ''),
        origine: maquette.origine,
        bornes,
        calques: maquette.types.map((nom) => ({ nom, couleur: couleurCalqueIfc(nom), visible: true })),
        contenu: { maquette },
        compte: { objets: compte.objets, ignores: {} },
        ifc: { niveaux: maquette.niveaux, schema, triangles: compte.triangles },
        ...(choix.recaler === 'cale' ? { dejaCale: true } : {}),
        sousDossiers: await sousDossiersChoisis(choix.sousDossier),
      };
      projet.plansDxf.push(nouveau);
      dernierPlan = { nom: nouveau.nom, avertissements };
      afficherMessage(`Maquette IFC « ${nouveau.nom} » importée : ${compte.objets} objets`, 4000, { ok: true });
      modifie();
      if (choix.recaler === 'oui') commencerRecalage(nouveau.id);
    } catch (erreur) {
      dernierPlan = { nom: fichier.name, erreur: erreur.message };
      afficherMessage(`Maquette IFC non importée : ${erreur.message}`, 8000);
      recalculer();
    }
  },
  voirPlanDxf: (id) => {
    const choisi = projet.plansDxf.find((p) => p.id === id);
    if (!choisi) return;
    if (estTelephone()) afficherOnglet('plan');
    requestAnimationFrame(() => plan.cadrerSurPlans([planUtilise(choisi)]));
  },
  supprimerPlanDxf: (id) => {
    const choisi = projet.plansDxf.find((p) => p.id === id);
    if (!choisi || !confirm(`Supprimer le plan « ${choisi.nom} » du projet ?`)) return;
    projet.plansDxf = projet.plansDxf.filter((p) => p.id !== id);
    dernierPlan = null;
    modifie();
  },
  reglerPlanDxf: (id, changements) => reglerPlanDxf(id, changements),
  recalerPlanDxf: (id) => commencerRecalage(id),
  controlerPlanDxf: (id) => commencerControlePlan(id),
  annulerRecalagePlan: (id) => annulerRecalage(id),
  exporterPlanRecale,
  exporterListe,
  // 0.191.0 : « Exporter la sélection (CSV) » du tableau « Points » de Contenu du projet.
  exporterTableauPoints: (csv, nombre) => {
    const base = nomFichierExport(nomDeFichierProjet(projet), 'points');
    ouvrirFenetreExport({
      titre: `Points (${nombre})`,
      formats: [['csv', 'CSV', 'la sélection du tableau (Excel)']],
      fabriquer: async () => ({ blob: new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }), nom: `${base}.csv` }),
      enregistrer: enregistrerFichier,
      message: (texte) => afficherMessage(texte, 5000),
    });
  },
  // Point tapé (nom, Est, Nord, altitude facultative) : rangé dans le levé « Points ajoutés ».
  ajouterPointTape: (valeurs) => {
    const { point, erreur } = ajouterPointAjoute(projet, { ...valeurs, source: 'tape', appareil: nomDeLAppareil() });
    if (erreur) return { erreur };
    afficherMessage(`Point ${point.nom} ajouté`, 2500);
    modifie();
    return null;
  },
  // 0.494.0 (n° 165, Intermédiaire) : « + Liste manuelle » (nom demandé) ou « Taper des points » d'une liste manuelle (Gérer).
  // La liste n'est créée qu'au premier point (pas de liste vide si on ferme tout de suite).
  listeManuelle: async (leveId) => {
    if (!aAcces('intermediaire')) return;
    let leve = leveId ? projet.leves.find((l) => l.id === leveId) : null;
    let nom = leve?.nom;
    if (!leve) {
      for (;;) {
        nom = await demanderTexte({ titre: 'Nom de la nouvelle liste', valeur: nomListeManuelle(projet) });
        if (nom == null) return;
        if (!nom) continue;
        if (!projet.leves.some((l) => l.nom === nom)) break;
        afficherMessage(`Une liste « ${nom} » existe déjà : choisis un autre nom`, 3500);
      }
    }
    ouvrirFenetreListeManuelle({
      titre: `Liste « ${nom} »`,
      nomPropose: () => nomPointAjoute(projet),
      ajouter: (valeurs) => {
        if (!leve) {
          const cree = creerListeManuelle(projet, nom);
          if (cree.erreur) return cree;
          leve = cree.leve;
        }
        const resultat = ajouterPointAjoute(projet, { ...valeurs, source: 'tape', appareil: nomDeLAppareil(), leveId: leve.id });
        if (!resultat.erreur) modifie();
        return resultat;
      },
    });
  },
  commencerPointage: () => commencerPointage(),
  commencerSurfaceSwisstopo: () => {
    if (cadastreAutour.actif()) cadastreAutour.arreter();
  if (batimentsAutour.actif()) batimentsAutour.arreter();
    surfaceSwisstopo.commencer();
  },
  commencerCadastre: () => {
    if (surfaceSwisstopo.actif()) surfaceSwisstopo.arreter();
    if (batimentsAutour.actif()) batimentsAutour.arreter();
    cadastreAutour.commencer();
  },
  // 30.11 (Expert, site PC et Topo Bureau) : bâtiments swisstopo (swissBUILDINGS3D), voir import/zone-batiments.js.
  batimentsDisponibles: () => !(estDansAppliAndroid() && !estDansAppliBureau() && !estDansAppliWindows()),
  commencerBatiments: () => {
    if (surfaceSwisstopo.actif()) surfaceSwisstopo.arreter();
    if (cadastreAutour.actif()) cadastreAutour.arreter();
    batimentsAutour.commencer();
  },
  montrerCalqueDxf: (id, numero, visible) => {
    const calque = projet.plansDxf.find((p) => p.id === id)?.calques[numero];
    if (!calque) return;
    calque.visible = visible;
    affichageModifie();
  },
  montrerTousCalquesDxf: (id, visible) => {
    for (const calque of projet.plansDxf.find((p) => p.id === id)?.calques ?? []) calque.visible = visible;
    affichageModifie();
  },
  // Cadastre (0.116.4) : points montrés ou non (Projet › Contenu du projet › Cadastre).
  montrerPointsCadastre: (id, visible) => {
    montrerListe(projet, id, visible);
    recalculer();
    enregistrer();
  },
  // Cadastre : supprime ensemble la liste de points et le plan DXF des lignes.
  supprimerCadastre: (id) => {
    const leve = projet.leves.find((l) => l.id === id);
    if (!leve || !confirm(`Supprimer le cadastre « ${leve.nom} » (${leve.points.length} points et ses lignes) ?`)) return;
    const planDxf = planDuCadastre(projet, leve);
    projet.leves = projet.leves.filter((l) => l.id !== id);
    if (planDxf) projet.plansDxf = projet.plansDxf.filter((p) => p.id !== planDxf.id);
    if (projet.leveActifId === id) projet.leveActifId = projet.leves[0]?.id ?? null;
    dernierPlan = null;
    modifie({ recadrer: true });
  },
  // 0.208.0 : retirer un point de la liste « Points de contrôle » depuis la page Gérer (Intermédiaire, sans code).
  enleverPointControle: (id) => retirerPointControleConfirme(id),
  // 0.209.0 : supprimer un point seul de n'importe quelle liste (tableau de points, Intermédiaire, sans code). S'il sert dans un
  // contour, des lignes, une mesure ou des photos, la confirmation le dit et il en est retiré aussi.
  supprimerPointListe: (listeId, nom) => {
    if (listeId === 'controle') {
      const point = projet.pointsControle.find((p) => p.nom === nom);
      if (point) retirerPointControleConfirme(point.id);
      return;
    }
    const leve = projet.leves.find((l) => l.id === listeId);
    if (!leve || !leve.points.some((p) => p.nom === nom)) return;
    const usages = texteUsages(usagesDuPoint(projet, leve, nom));
    const suite = usages ? `\n\nIl sert dans : ${usages}. Il en sera aussi retiré.` : '';
    if (!confirm(`Supprimer le point ${nom} de la liste « ${leve.nom} » ?${suite}`)) return;
    retirerPointDuProjet(projet, leve, nom);
    editeurSurfaces.charger(projet.surfaces);
    afficherMessage(`Point ${nom} supprimé`);
    modifie();
  },
  // 0.208.0 : supprimer toute la liste « Points de contrôle » (Expert). L'historique des contrôles est gardé.
  supprimerListeControle: () => {
    const nombre = projet.pointsControle.length;
    if (nombre === 0 || !confirm(`Supprimer la liste « Points de contrôle » (${nombre} points) ? L'historique des contrôles est gardé.`)) return;
    projet.pointsControle = [];
    projet.photosControle = [];
    autocontrole.cible = null;
    modifie();
  },
  supprimerLeve: (id) => {
    const leve = projet.leves.find((l) => l.id === id);
    const levees = [...projet.surfaces, ...projet.autres].filter((s) => s.leveId === id);
    const mesuresDuLeve = projet.mesures.filter((m) => m.leveId === id);
    const texteLevees = levees.length > 0 ? `, ${levees.length === 1 && leve?.dediee ? 'le levé' : `${levees.length} levé(s)`}` : '';
    const texteMesures = mesuresDuLeve.length > 0 ? ` et ${mesuresDuLeve.length} mesure(s)` : '';
    if (!leve || !confirm(`Supprimer la liste « ${leve.nom} » (${leve.points.length} points)${texteLevees}${texteMesures} ?`)) return;
    projet.leves = projet.leves.filter((l) => l.id !== id);
    projet.surfaces = projet.surfaces.filter((s) => s.leveId !== id);
    projet.mesures = projet.mesures.filter((m) => m.leveId !== id);
    projet.autres = projet.autres.filter((a) => a.leveId !== id);
    if (projet.leveActifId === id) projet.leveActifId = projet.leves[0]?.id ?? null;
    editeurSurfaces.charger(projet.surfaces);
    modifie({ recadrer: true });
  },
  // Projet › Surface Projet (0.77.0) : surfaces importées (LandXML, DXF 3D).
  renommerSurfaceProjet: (id, nom) => {
    const surface = projet.surfaces.find((s) => s.id === id);
    const suite = surface && sansPrefixe(nom, prefixeDuNom(surface));
    if (!suite) return;
    surface.nom = avecPrefixe(suite, prefixeDuNom(surface)); // le préfixe « Surf- » reste toujours
    modifie();
  },
  voirPhoto: (id) => montrerPhoto(id),
  // Archives (0.119.0, Expert) : l'élément quitte le projet actif, restaurable dans « Archivés ».
  archiver: (type, id) => {
    const { archive, erreur } = archiver(projet, type, id);
    if (erreur) {
      afficherMessage(`Impossible d'archiver : ${erreur}`, 4000);
      return;
    }
    // Levé en cours ou dessin en cours archivé : on ne le suit plus.
    if (leveDirect.stockId && !stockEnCours()) {
      leveDirect.stockId = null;
      reprendreLeveDirect();
    }
    if (pilote && !(projet.dessins ?? []).some((d) => d.id === pilote.dessinId)) pilote = null;
    editeurSurfaces.charger(projet.surfaces);
    dernierPlan = null;
    afficherMessage(`« ${archive.nom} » archivé (Contenu du projet › Archivés)`, 3500);
    modifie({ recadrer: true });
  },
  restaurerArchive: (id) => {
    const { nom, erreur } = restaurer(projet, id);
    if (erreur) {
      afficherMessage(`Impossible de restaurer : ${erreur}`, 4000);
      return;
    }
    editeurSurfaces.charger(projet.surfaces);
    afficherMessage(`« ${nom} » restauré`, 3000);
    modifie({ recadrer: true });
  },
  supprimerArchive: (id) => {
    const archive = (projet.archives ?? []).find((a) => a.id === id);
    if (!archive || !confirm(`Supprimer pour de bon « ${archive.nom} » des archives ?\n\nLa suppression est définitive.`)) return;
    supprimerArchive(projet, id);
    modifie();
  },
  supprimerSurfaceProjet: (id) => {
    const surface = projet.surfaces.find((s) => s.id === id);
    if (!surface || !confirm(`Supprimer la surface « ${surface.nom} » ?`)) return;
    projet.surfaces = projet.surfaces.filter((s) => s.id !== id);
    editeurSurfaces.charger(projet.surfaces);
    modifie({ recadrer: true });
  },
});

// --- Levé avec le récepteur Emlid (seulement dans l'appli Android) ---
// Sur le terrain, on lève une surface (stock, terrain naturel ou terrassement). Ses points vont
// dans le levé du jour (créé tout seul, comme un fichier importé) et, selon leur rôle, dans la
// surface (voir topo/leve-direct.js) : surfaces, volumes, mesures et exports marchent pareil.

/**
 * Surface levée en cours (dans un levé fait avec le récepteur), ou levé « Autres » en cours (même
 * forme qu'une surface, voir creerAutres), ou null.
 */
function stockEnCours() {
  const surface = projet.surfaces.find((s) => s.id === leveDirect.stockId) ?? projet.autres.find((a) => a.id === leveDirect.stockId);
  const leve = projet.leves.find((l) => l.id === surface?.leveId);
  return surface && estLeveDirect(leve) ? surface : null;
}
/** Levé en cours, quelle que soit sa sorte (surface ou levé libre), ou null. */
function leveeEnCours() {
  return stockEnCours();
}

/** Levé (fait avec le récepteur) de la surface ou du levé libre en cours, ou null. */
function leveEnCours() {
  const enCours = leveeEnCours();
  return enCours ? projet.leves.find((l) => l.id === enCours.leveId) ?? null : null;
}

/** Surfaces levées avec le récepteur (celles qu'on peut reprendre dans l'onglet Terrain). */
function surfacesLevees() {
  const directs = new Set(projet.leves.filter(estLeveDirect).map((l) => l.id));
  // 0.255.1 : seulement les levés du dossier choisi.
  return projet.surfaces.filter((s) => directs.has(s.leveId) && estMontre(projet, s, 'surface'));
}

// 0.539.0 (n° 203) : déclarés tôt (lus par envoyerImplantationAuPlan dès le démarrage).
let raccordementPlan = null; // { stockId, premier (nom ou null), par: [noms] }
let insertionSurPlan = null; // 0.539.0 (n° 203) : { stockId } pendant « Point entre 2 points » (on touche le segment sur le plan)
let posePiece = null; // 0.520.0 (n° 188) : { stockId } pendant « Poser une pièce » (on touche un tuyau sur le plan)
let leveOuvertLe = 0; // 0.539.0 (n° 203) : heure (ms) de l'ouverture du levé en cours (rappel des contrôles)
/** Levé en cours = celui d'identifiant « id » (liste « Changer », sous-application de Lever). */
function choisirLevee(id) {
  leveChoisiDans.add(cleOuvertureLeve());
  // 0.539.0 (n° 203) : le rappel des contrôles (bandeau) se montre à l'ouverture du levé.
  leveOuvertLe = Date.now();
  if (etatRecepteur?.connecte) setTimeout(() => proposerControle({ bandeauSeul: true }), 1500);
  editeurSurfaces.arreterModification();
  leveDirect.stockId = id;
  // 0.531.0 (n° 198) : une insertion restée d'une autre fois est oubliée quand on (re)choisit le levé.
  const choisi = [...projet.surfaces, ...(projet.autres ?? [])].find((l) => l.id === id);
  if (choisi?.insertion) finirInsertion(choisi);
  // Levé libre (« Autres ») : pas une surface ; on affiche les points de son levé.
  const horsSurface = projet.autres.find((a) => a.id === id);
  if (horsSurface) projet.leveActifId = horsSurface.leveId;
  else montrerStockEnCours();
  recalculer({ recadrer: Boolean(horsSurface) });
}

/** Affiche la surface en cours sur le plan et dans Calculs › Surfaces (son levé devient le levé affiché). */
function montrerStockEnCours() {
  const index = projet.surfaces.indexOf(stockEnCours());
  if (index >= 0) editeurSurfaces.choisir(index);
}

/** Reprend une surface levée s'il n'y en a pas en cours (celle du levé affiché, sinon la dernière). */
function reprendreLeveDirect() {
  const enCours = leveeEnCours();
  if (enCours && familleDeNature(enCours.nature) === 'leve' && leveeDeLAppli(enCours)) return;
  leveDirect.stockId = leveAReprendre()?.id ?? null;
}

/** Levé que Lever reprend : celui de la liste de levé active, sinon le plus récent (ou null). */
function leveAReprendre() {
  const levees = [...surfacesLevees(), ...projet.autres.filter((a) => !estAnnotation(a) && estMontre(projet, a, 'autre'))].filter(leveeDeLAppli);
  return levees.filter((s) => s.leveId === projet.leveActifId).at(-1) ?? levees.at(-1) ?? null;
}

// 0.419.0 (demande n° 87) : en Intermédiaire et Expert, la 1re ouverture de Lever dans un projet (depuis le lancement de Topo)
// montre « Que lèves-tu ? » au lieu de reprendre tout seul le dernier levé ; « Continuer … » reprend celui-ci.
const leveChoisiDans = new Set();
// 0.538.0 (n° 201, R28) : Lever / Stock déjà ouverts depuis le lancement de Topo (pour ne fermer le levé qu'au 1er retour).
const appliLeveeOuverte = new Set();
// 0.538.0 (R28) : dernier levé ouvert dans chaque appli (« projet:lever », « projet:stock ») depuis le lancement.
const dernierLeveDe = new Map();
// 0.492.0 (n° 160) : Lever et Stock ont chacun leur 1re ouverture (projet + appli).
const cleOuvertureLeve = () => `${projet.id}:${appliStockOuverte() ? 'stock' : 'lever'}`;

/**
 * Nouveau levé (avec sa propre liste de points) : un stock a tout de suite son calcul de volume.
 */
/** 0.408.0 (demande n° 51) : nom de départ d'un levé, date + nature (« LV-20261203-Stock »), jamais deux fois le même. */
function nomDepartDuLeve(nature) {
  return nomDepartLeve(nature, [...projet.surfaces, ...projet.autres].map((x) => x.nom));
}

function ajouterSurfaceLevee(nature) {
  leveChoisiDans.add(cleOuvertureLeve());
  // Chaque levé a sa propre liste de points, à son nom (0.77.0).
  const leve = creerListeDeLevee(projet);
  if (nature === 'chantier') {
    const chantier = creerChantier(projet, leve);
    chantier.nom = nomDepartDuLeve('chantier'); // 0.408.0 (n° 51)
    nommerListeDeLevee(projet, chantier);
    projet.leveActifId = leve.id;
    leveDirect.stockId = chantier.id;
    fixerRoleLeve('isole');
    modifie({ recadrer: true });
    return;
  }
  if (nature === 'autres') {
    const autres = creerAutres(projet, leve);
    autres.nom = nomDepartDuLeve('autres'); // 0.408.0 (n° 51)
    nommerListeDeLevee(projet, autres);
    projet.leveActifId = leve.id;
    leveDirect.stockId = autres.id;
    fixerRoleLeve('isole');
    modifie({ recadrer: true });
    return;
  }
  const surface = creerSurfaceDirecte(projet, leve, nature);
  // 0.513.0 (n° 158) : chaque nouveau stock a son numéro dans le projet (S1, S2…) : ses points s'appellent S1-C-1…
  if (surface.nature === 'stock') surface.numeroStock = numeroStockLibre(projet);
  surface.nom = nomDepartDuLeve(surface.nature); // 0.408.0 (n° 51)
  nommerListeDeLevee(projet, surface);
  projet.calculs = calculsAutomatiques(projet.calculs, projet.surfaces, surface);
  leveDirect.stockId = surface.id;
  // Un stock commence par son contour ; un terrain naturel ou un terrassement par des points isolés.
  fixerRoleLeve(surface.nature === 'stock' ? 'contour' : 'isole');
  editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
  montrerStockEnCours();
  modifie({ recadrer: true });
}

// Récepteur (appli Android) : la barre d'état sous l'en-tête l'ouvre ; fenêtre pour
// connecter / couper le récepteur et régler les corrections NTRIP (voir leve/recepteur.js).
const boutonRecepteur = recepteurDisponible()
  ? creerBoutonRecepteur(document.querySelector('.entete'), {
      classeBouton: 'entete-icone-bouton bouton-recepteur-entete',
      choisirRecepteur,
      reconnecter: reconnecterRecepteur,
      // Hauteur de canne (0.107.1) : montrée pour contrôle, changée en Expert (comme dans Emlid Flow).
      lireHauteurCanne: () => terrain.hauteurCanne ?? null,
      reglerHauteurCanne: (texte) => {
        const lue = lireAltitude(texte);
        if (lue === undefined) return false;
        if (lue != null && (lue < 0 || lue > 10)) {
          alert(`Hauteur de canne « ${texte} » : entre 0 et 10 m.`);
          return false;
        }
        terrain.hauteurCanne = lue;
        retenirReglagesTerrain();
        afficherMessage(lue == null ? 'Hauteur de canne effacée' : `Hauteur de canne : ${lue.toFixed(3)} m`);
        return true;
      },
      deconnecter: deconnecterRecepteur,
      // Corrections par internet (swipos) : seulement avec un APK qui sait le faire.
      lireReglagesCorrections: () => (correctionsDisponibles() ? lireReglagesCorrections() : null),
      demarrerCorrections: (reglages) => {
        demarrerCorrections(reglages);
        afficherMessage('Corrections : connexion à swipos…');
      },
      arreterCorrections: () => {
        arreterCorrections();
        afficherMessage('Corrections arrêtées : Emlid Flow peut reprendre');
      },
      // Journal NMEA (Expert, 0.82.0) : tout ce que le RX2 envoie pendant 1 minute, dans un fichier.
      journalNmea: journalNmeaDisponible() ? enregistrerJournalNmea : null,
      // Essai à 2 récepteurs (mode Expert) : seulement avec un APK qui le sait.
      choisirRecepteur2: recepteur2Disponible() ? choisirRecepteur2 : null,
      deconnecter2: deconnecterRecepteur2,
      choisirModeCorrections2,
      lireReglagesCorrections2,
      demarrerCorrections2: (reglages) => {
        demarrerCorrections2(reglages);
        afficherMessage('Récepteur 2 : connexion à swipos…');
      },
      arreterCorrections2,
    })
  : null;
if (boutonRecepteur && recepteur2Disponible()) {
  ecouterRecepteur2((etat, mode) => {
    const changeConnexion = Boolean(etat?.connecte) !== Boolean(etatRecepteur2?.connecte);
    etatRecepteur2 = etat;
    boutonRecepteur.mettreAJour2(etat, mode);
    if (changeConnexion && terrain.mode === 'lame') recalculer(); // message « Connecte le 2e RX2 »
    else montrerLame();
  });
}

// Onglet Terrain (téléphone) : flèches ▲ / ▼ sous le plan ; chaque appui change sa hauteur de 15 %
// de l'écran (entre 20 % et 80 %, 35 % au départ), retenue sur l'appareil.
// Pendant le guidage d'une implantation (0.84.0), le plan a sa propre part (la moitié au départ).
const CLE_PLAN_TERRAIN = 'topo-plan-terrain-part';
const CLE_PLAN_GUIDAGE = 'topo-plan-guidage-part';
// 0.175.3 (demande du 09.11) : Lever / Terrain entre 30 % et 70 % (les infos sous le plan gardent 30 % au moins), guidage d'une
// implantation entre 30 % et 85 % ; une part choisie avec ▲ / ▼ (ou retenue) est respectée : l'agrandissement automatique ne la change plus.
const PART_PLAN = { pas: 0.15, min: 0.3, max: 0.7, depart: 0.35, departGuidage: 0.5, maxGuidage: 0.85 };
const partsPlan = { terrain: PART_PLAN.depart, guidage: PART_PLAN.departGuidage };
const bornesPlan = (sorte) => [PART_PLAN.min, sorte === 'guidage' ? PART_PLAN.maxGuidage : PART_PLAN.max];
let partTerrainChoisie = false; // vrai dès que la part a été choisie (▲ / ▼ ou retenue sur l'appareil)
for (const [sorte, cle, variable] of [['terrain', CLE_PLAN_TERRAIN, '--part-plan-terrain'], ['guidage', CLE_PLAN_GUIDAGE, '--part-plan-guidage']]) {
  try {
    const lue = Number(localStorage.getItem(cle));
    const [mini, maxi] = bornesPlan(sorte);
    if (localStorage.getItem(cle) !== null && lue >= mini && lue <= maxi) {
      partsPlan[sorte] = lue;
      if (sorte === 'terrain') partTerrainChoisie = true;
    }
  } catch {
    // stockage refusé : hauteur de départ
  }
  document.body.style.setProperty(variable, String(partsPlan[sorte]));
}
for (const bouton of document.querySelectorAll('[data-taille-plan]')) {
  bouton.addEventListener('click', () => {
    const enGuidage = document.body.classList.contains('vue-implantation');
    const sorte = enGuidage ? 'guidage' : 'terrain';
    // Part vraiment montrée (l'agrandissement automatique peut l'avoir dépassée) : on part d'elle.
    const actuelle = sorte === 'terrain' ? Math.max(partsPlan.terrain, Number(document.body.style.getPropertyValue('--part-plan-auto')) || 0) : partsPlan.guidage;
    const [mini, maxi] = bornesPlan(sorte);
    const voulue = actuelle + Number(bouton.dataset.taillePlan) * PART_PLAN.pas;
    partsPlan[sorte] = Math.round(Math.min(maxi, Math.max(mini, voulue)) * 100) / 100;
    if (sorte === 'terrain') {
      partTerrainChoisie = true;
      document.body.style.setProperty('--part-plan-auto', '0');
    }
    document.body.style.setProperty(enGuidage ? '--part-plan-guidage' : '--part-plan-terrain', String(partsPlan[sorte]));
    try {
      localStorage.setItem(enGuidage ? CLE_PLAN_GUIDAGE : CLE_PLAN_TERRAIN, String(partsPlan[sorte]));
    } catch {
      // pas retenu
    }
  });
}

// 0.126.0 : écran court (peu de choses sous le plan) → le plan s'agrandit pour remplir l'écran
// (--part-plan-auto, jamais moins que la part choisie par ▲ / ▼, au plus 80 %). Recalculé dès que
// le contenu sous le plan change de taille (ResizeObserver).
function ajusterPlanAuContenu() {
  const disponible = window.innerHeight - (document.querySelector('header')?.offsetHeight ?? 0) - (document.querySelector('.bande-appli')?.offsetHeight ?? 0);
  const colonne = document.querySelector('.colonne-gauche');
  if (!colonne || disponible <= 0) return;
  // Bande fixe « ID point / Enreg. Pts » de Lever : elle prend aussi de la place en bas.
  const bande = document.querySelector('.cadre-prise .ligne-id-prendre');
  // 0.491.0 : le 2e bandeau (posé au-dessus) compte aussi.
  const bande2 = document.querySelector('.cadre-prise > .bandeau-2');
  const hauteurBande2 = bande2 && getComputedStyle(bande2).position === 'fixed' ? bande2.offsetHeight + 6 : 0;
  const hauteurBande = bande && getComputedStyle(bande).position === 'fixed' ? bande.offsetHeight + 12 + hauteurBande2 : 0;
  // 0.167.0 : dans Lever (APK), le plan prend tout sauf l'essentiel du rôle choisi (Contour : « Contour en cours » ;
  // Ligne : « Ligne en cours » avec ses boutons et libellés ; Point : les libellés) ; le reste (comptes, triangles)
  // défile sous le bandeau. La ligne E / N posée au-dessus du bandeau est comptée pour ne rien cacher.
  const bas = colonne.getBoundingClientRect();
  // 0.491.0 (n° 158) : levé chantier : l'essentiel = le titre et les 3 derniers points de la liste (le reste défile).
  const listePoints = document.querySelector('#leve-direct .points-leve-chantier');
  const essentiel = listePoints
    ? (listePoints.querySelector('tbody tr:nth-child(3)') ?? listePoints.querySelector('tbody tr:last-child') ?? listePoints)
    : [...document.querySelectorAll('#leve-direct .cadre-role .element-en-cours, #leve-direct .cadre-role .chantier-leve, #leve-direct .cadre-role .libelles-terrain')].find((e) => e.offsetParent !== null);
  const enNord = document.querySelector('.ligne-position-delta');
  const hauteurEnNord = bande && essentiel && enNord && getComputedStyle(enNord).position === 'fixed' ? enNord.offsetHeight + 4 : 0;
  const utile = bande && essentiel && getComputedStyle(bande).position === 'fixed' ? essentiel.getBoundingClientRect().bottom - bas.top + 6 : bas.height;
  const part = (disponible - utile - hauteurBande - hauteurEnNord - 24) / disponible;
  const auto = partTerrainChoisie ? 0 : Math.min(PART_PLAN.max, Math.max(0, Math.round(part * 100) / 100));
  if (document.body.style.getPropertyValue('--part-plan-auto') !== String(auto)) document.body.style.setProperty('--part-plan-auto', String(auto));
  // 0.504.0 (n° 174) : Topo Android, levé chantier : l'écran ne défile plus. Le plan prend tout ce qui reste entre l'en-tête
  // et la liste des points (3 lignes, elle défile seule), elle-même posée sur les deux bandeaux.
  const a5 = document.querySelector('#leve-direct .bandeaux-a5');
  const plan = document.querySelector('.panneau-plan');
  if (a5 && plan && listePoints && getComputedStyle(a5).position === 'fixed') {
    // Le plan grandit (ou rétrécit) de la place libre entre le bas de la liste et le haut des bandeaux.
    // 28 px gardés pour la ligne E / N, posée juste au-dessus des bandeaux (elle ne cache pas le bas de la liste).
    // 0.508.0 (n° 174) : Topo Android : la ligne E / N est posée sur le bas du plan (plus de marge pour elle) ;
    // « tout caché » : les bandeaux sont cachés, le plan descend jusqu'à la bande du bas.
    const android = matchMedia('(max-width: 899px)').matches;
    const cache = document.body.classList.contains('lever-a5-cache');
    const hautBandeaux = cache ? innerHeight - parseFloat(getComputedStyle(a5).bottom || '0') : a5.getBoundingClientRect().top;
    // 0.511.0 (n° 174) : Topo Android : plus aucune marge entre le plan (ou la liste) et les bandeaux.
    const libre = hautBandeaux - (android ? 0 : 28) - listePoints.getBoundingClientRect().bottom;
    if (android) {
      const basEn = `${Math.round(innerHeight - plan.getBoundingClientRect().bottom - libre + 6)}px`; // E / N à 6 px du bas du plan
      if (document.body.style.getPropertyValue('--bas-en-a5') !== basEn) document.body.style.setProperty('--bas-en-a5', basEn);
    }
    const hauteur = Math.max(160, Math.floor(plan.getBoundingClientRect().height + libre));
    if (Math.abs(libre) > 1 && document.body.style.getPropertyValue('--hauteur-plan-a5') !== `${hauteur}px`) document.body.style.setProperty('--hauteur-plan-a5', `${hauteur}px`);
  }
}
let ajustementPrevu = false;
new ResizeObserver(() => {
  if (ajustementPrevu) return;
  ajustementPrevu = true;
  requestAnimationFrame(() => {
    ajustementPrevu = false;
    ajusterPlanAuContenu();
  });
}).observe(document.querySelector('.colonne-gauche'));
window.addEventListener('resize', () => requestAnimationFrame(ajusterPlanAuContenu));
window.addEventListener('topo-bandeaux-lever', () => requestAnimationFrame(ajusterPlanAuContenu)); // 0.504.0

// Lever existe aussi sur le site depuis 0.96.0 (sans récepteur : modifier les levés).
/** Réglage du cadre du Levé chantier (libellé, nature, Ø…) ; changer de libellé remet les attributs propres au type. */
function reglerChantier(champ, valeur, redessiner = true) {
  // 0.501.0 (n° 174) : valeur d'une liste ajoutée par l'entreprise (champ « autre:Titre »).
  if (String(champ).startsWith('autre:')) {
    terrain.chantier.autres = { ...terrain.chantier.autres, [champ.slice(6)]: String(valeur ?? '') };
    retenirReglagesTerrain();
    if (redessiner) recalculer();
    return;
  }
  if (!(champ in terrain.chantier) || champ === 'autres') return;
  // 0.497.0 : Ø tapé (« Autre… ») : un nombre de millimètres, sinon on le dit et rien ne change.
  if (['diametre', 'raccordDiametre'].includes(champ) && String(valeur ?? '').trim() && !(Number(String(valeur).replace(',', '.')) > 0)) {
    afficherMessage('Ø illisible : un nombre en millimètres (exemple : 315).', 4000);
    recalculer();
    return;
  }
  terrain.chantier[champ] = String(valeur ?? '');
  // 0.536.0 (n° 201 R31) : le matériau choisi est retenu pour ce type (repris au prochain choix du type).
  if (champ === 'materiau') terrain.materiauxParType = { ...(terrain.materiauxParType ?? {}), [terrain.chantier.libelle]: String(valeur ?? '') };
  // 0.516.0 (n° 185) : bandeau « Arrivées / sorties » replié, ou autre type : on revient au levé de la chambre.
  if ((champ === 'raccordOuvert' && !valeur) || champ === 'libelle') terrain.chantier.raccordSens = '';
  // 0.500.0 (n° 173) : changer de type ou de « Type levé » : les points déjà pris pour un centre sont oubliés.
  // 0.504.0 : un ouvrage passé en carré se lève par ses coins : plus de « Centre / 2 pts / 3 pts ».
  if (champ === 'forme' && valeur === 'rect') terrain.chantier.typeLeve = 'centre';
  if (champ === 'libelle' || champ === 'typeLeve' || champ === 'forme') {
    const enCours = stockEnCours();
    if (enCours?.centreEnCours) delete enCours.centreEnCours;
  }
  // Changer de libellé : les natures et les champs changent, on repart avec la forme ronde.
  if (champ === 'libelle') {
    terrain.chantier.forme = 'ronde';
    terrain.chantier.mode = '';
    terrain.chantier.diametre = '';
    terrain.chantier.gaine = '';
    terrain.chantier.profondeur = '';
    terrain.chantier.largeur = '';
    terrain.chantier.typeLeve = 'centre';
    terrain.chantier.autres = {};
    const libelle = libelleChantier(valeur);
    // 0.536.0 (n° 201 R5) : la nature revient vide : à choisir pour chaque nouveau type (case rouge, point refusé sans elle).
    terrain.chantier.nature = '';
    // 0.538.0 (n° 201 R24) : nouveau type : « Éditer la chambre » se cache jusqu'au prochain point.
    boutonChambreCache = true;
    // 0.536.0 (n° 201 R31) : matériau = le dernier utilisé pour ce type (sinon celui d'avant reste).
    const materiauRetenu = terrain.materiauxParType?.[valeur];
    if (materiauRetenu != null) terrain.chantier.materiau = materiauRetenu;
    // 0.488.0 (n° 158, idée A) : le type choisit Point ou Ligne (sa case « Ligne » de la bibliothèque) ; un toucher sur la case change.
    const stockChantier = stockEnCours();
    if (stockChantier?.nature === 'chantier' && ['isole', 'ligne'].includes(leveDirect.role)) {
      const voulu = libelle.ligne ? 'ligne' : 'isole';
      if (voulu !== leveDirect.role && rolesDuMode(stockChantier).includes(voulu)) fixerRoleLeve(voulu);
    }
  }
  retenirReglagesTerrain();
  if (redessiner) recalculer();
}

/** Range un levé (et ses points) dans les archives ; vrai si c'est fait. Roue ⚙ de Lever et croix de « Changer ». */
function archiverUneLevee(id) {
  const { archive, erreur } = archiverLevee(projet, id);
  if (erreur) {
    afficherMessage(`Impossible d'archiver : ${erreur}`, 4000);
    return false;
  }
  if (leveDirect.stockId === id) {
    leveDirect.stockId = null;
    reprendreLeveDirect();
  }
  editeurSurfaces.charger(projet.surfaces);
  dernierPlan = null;
  afficherMessage(`« ${archive.nom} » archivé (Contenu du projet › Archivés)`, 3500);
  modifie({ recadrer: true });
  return true;
}

const ecranLeve = creerEcranLeve(document.querySelector('#leve-direct'), {
      ouvrirRecepteur: () => boutonRecepteur?.ouvrir(),
      nouvelleSurface: (nature) => ajouterSurfaceLevee(nature),
      // 0.513.0 (n° 158) : catégorie choisie à la création du stock (Horizon A…) ; elle ne change plus ensuite.
      fixerCategorieStock: (id, categorie) => {
        const stock = projet.surfaces.find((s) => s.id === id);
        if (!stock || !categorie?.nom) return;
        stock.categorieStock = { nom: String(categorie.nom), couleur: String(categorie.couleur ?? '#6b7280') };
        modifie();
      },
      // 0.514.0 (n° 158, étape 2) : la 3D avec seulement ce stock, couleurs selon l'altitude (sans changer les réglages 3D).
      vue3dStock: (id) => {
        const stock = projet.surfaces.find((s) => s.id === id);
        if (!stock) return;
        if (!roleStockPermis(stock, 'ligne')) {
          afficherMessage('Pas encore de 3D : lève d\'abord le contour du stock (3 points au moins)', 5000);
          return;
        }
        if (!webglDisponible()) {
          afficherMessage('Cet appareil ne sait pas dessiner la vraie 3D (WebGL)', 5000);
          return;
        }
        fenetre3d.ouvrir({ seulement: { ids: [stock.id], titre: `3D : ${titreStock(stock)}`, couleurs: 'altitude' } });
      },
      // 0.514.0 : la fenêtre Exporter commune, réglée sur ce stock : plan 2D (PDF), volume, levé, image 3D ;
      // la photo aérienne (orthophoto) se coche dans « Fond du plan ».
      exporterStock: (id) => {
        const stock = projet.surfaces.find((s) => s.id === id);
        if (!stock) return;
        const titre = `3D : ${titreStock(stock)}`;
        const vues3d = roleStockPermis(stock, 'ligne') && webglDisponible() ? [{
          id: 'vue3d:stock', nom: `Vue 3D de ${titreStock(stock)}`, detail: 'image, couleurs selon l\'altitude', defaut: true,
          fabriquer: {
            pdf: () => fenetre3d.imageSeulement({ ids: [stock.id], titre, couleurs: 'altitude' }, 'pdf'),
            png: () => fenetre3d.imageSeulement({ ids: [stock.id], titre, couleurs: 'altitude' }, 'png'),
          },
        }] : [];
        // 0.530.0 (n° 199) : la photo aérienne est cochée d'office (elle se décoche dans « Fond du plan »).
        ouvrirExporter({ format: 'pdf', ids: [stock.id, calculDuPlan(stock)?.id, stock.leveId, 'fond:photo', ...vues3d.map((v) => v.id)].filter(Boolean), extras: { vues3d } });
      },
      // Renommer le levé en cours (surface ou levé libre) : les noms des points ne changent pas.
      renommerLevee: (id, nom) => {
        const levee = [...projet.surfaces, ...projet.autres].find((s) => s.id === id);
        if (!levee) return;
        const suite = sansPrefixe(nom, prefixeDuNom(levee));
        if (!suite) return;
        levee.nom = avecPrefixe(suite, prefixeDuNom(levee)); // le préfixe reste toujours
        nommerListeDeLevee(projet, levee);
        modifie();
      },
      // Croix rouge de « Changer » : 0.496.0 (n° 166), elle range le levé dans les archives (plus de vraie suppression ici).
      supprimerLevee: (id) => {
        const levee = [...projet.surfaces, ...projet.autres].find((s) => s.id === id);
        if (!levee) return false;
        const nombre = pointsDeLaLevee(projet, id).length;
        if (!confirm(`Supprimer « ${levee.nom} » et ${nombre} point(s) ?\n\nIl part dans les archives (Contenu du projet › Archivés).`)) return false;
        return archiverUneLevee(id);
      },
      // 0.494.0 (n° 158) : roue ⚙ de la page d'ouverture de Lever / Stock (Intermédiaire) : archiver ce levé seul.
      archiverLevee: (id) => archiverUneLevee(id),
      // 0.496.0 (n° 169) : étiquette d'un levé (« Chantier », « Terrain »… ou une nouvelle, ajoutée au projet) ; « » = aucune.
      fixerEtiquetteLevee: (id, nom, { nouvelle = false } = {}) => {
        const levee = [...projet.surfaces, ...projet.autres].find((l) => l.id === id);
        if (!levee) return false;
        let choisie = nom;
        if (nouvelle) {
          const { etiquette, erreur } = ajouterEtiquette(projet, nom);
          if (erreur) {
            afficherMessage(erreur, 4000);
            return false;
          }
          choisie = etiquette.nom;
        }
        fixerEtiquette(levee, choisie);
        modifie();
        return true;
      },
      choisirStock: (id) => choisirLevee(id),
      choisirRole: async (role) => {
        // 0.489.0 (n° 158) : revenir sur Ligne (depuis Point…) avec une ligne déjà commencée : continuer ou en commencer une nouvelle ?
        const stock = stockEnCours();
        // 0.513.0 (n° 158) : stock : Ligne et Point seulement quand le contour est fermé (3 points au moins).
        if (stock && !roleStockPermis(stock, role)) {
          refuser(`${role === 'ligne' ? 'Ligne' : 'Point'} : lève d'abord le contour du stock (3 points au moins)`);
          return;
        }
        const avant = leveDirect.role;
        if (role === 'ligne' && avant !== 'ligne' && stock) {
          const ligne = ligneEnCours(stock);
          const libelleVoulu = stock.nature === 'chantier' ? terrain.chantier.libelle : terrain.libelleLigne;
          const memeType = (ligne.libelle ?? '') === (libelleVoulu ?? '');
          if (ligne.noms.length > 0 && !ligne.fermee && memeType) {
            const rang = stock.lignesRupture.indexOf(ligne);
            const choix = await demanderChoix({
              titre: 'Ligne',
              boutons: [
                { cle: 'continuer', texte: `Continuer ${nomDeLigne(ligne, rang)}`, detail: `${ligne.noms.length} pt(s) · dernier : ${ligne.noms.at(-1)}`, principal: true },
                { cle: 'nouvelle', texte: 'Nouvelle ligne' },
              ],
            });
            if (choix == null) return;
            if (choix === 'nouvelle') nouvelleLigne(stock);
          }
        }
        fixerRoleLeve(role);
        if (ajoutLevee.actif) dessinerBarreAjout();
        recalculer();
      },
      nouvelleLigne: () => {
        const stock = stockEnCours();
        if (!stock) return;
        // 0.531.0 (n° 198) : « Fin insertion » : on revient à la dernière ligne du levé.
        if (insertionEnCours(stock)) {
          finirInsertion(stock);
          modifie();
          afficherMessage('Insertion terminée : les prochains points vont au bout de la dernière ligne', 4000);
          return;
        }
        // 0.488.0 : « Fin de ligne » du 2e bandeau, grisé mais touchable : dit pourquoi.
        if (leveDirect.role === 'ligne' && (ligneEnCours(stock)?.noms.length ?? 0) === 0) {
          afficherMessage('Fin de ligne : la ligne en cours n\'a encore aucun point.', 3000);
          return;
        }
        nouvelleLigne(stock);
        modifie();
      },
      // 0.229.0 (Intermédiaire) : reprendre une ligne déjà levée (un autre jour…) pour la continuer.
      reprendreLigne: async () => {
        const stock = stockEnCours();
        if (!stock) return;
        const reprenables = stock.lignesRupture.map((l, i) => ({ l, i })).filter(({ l }) => l.noms.length > 0);
        if (reprenables.length === 0) {
          afficherMessage('Aucune ligne levée à reprendre');
          return;
        }
        const choix = await demanderChoix({
          titre: 'Continuer quelle ligne ?',
          texte: 'Les prochains points s\'ajoutent au bout de la ligne choisie.',
          boutons: [
            ...reprenables.map(({ l, i }) => ({ cle: String(i), texte: nomDeLigne(l, i), detail: `${l.noms.length} pt(s) · dernier : ${l.noms.at(-1)}${l.fermee ? ' · fermée (sera rouverte)' : ''}` })),
            { cle: 'annuler', texte: 'Annuler' },
          ],
        });
        if (choix == null || choix === 'annuler') return;
        const ligne = reprendreLigne(stock, Number(choix));
        if (!ligne) return;
        // Le libellé choisi doit être celui de la ligne, sinon l'appli en commencerait une autre.
        if (stock.nature === 'chantier') terrain.chantier.libelle = ligne.libelle ?? terrain.chantier.libelle;
        else terrain.libelleLigne = ligne.libelle ?? '';
        fixerRoleLeve('ligne');
        retenirReglagesTerrain();
        modifie();
        afficherMessage(`${nomDeLigne(ligne, Number(choix))} reprise : le prochain point s'ajoute au bout`);
      },
      // 0.531.0 (n° 198, Intermédiaire) : lever un point entre 2 points d'une ligne déjà levée (nommé 1-1a, 1-1b…).
      // 0.531.0 (n° 198, Intermédiaire) : lever un point entre 2 points d'une ligne déjà levée (nommé 1-1a, 1-1b…).
      // 0.539.0 (n° 203) : on touche l'endroit sur le plan (le segment s'allume, puis on confirme) ; plus de liste.
      insererDansLigne: () => {
        const stock = stockEnCours();
        if (!stock || !aAcces('intermediaire') || refuserEnLectureSeule()) return;
        if (!lignesPourInsertion(stock).length) {
          afficherMessage('Point entre 2 points : il faut une ligne d\'au moins 2 points', 4000);
          return;
        }
        fermerFichePoint();
        raccordementPlan = null;
        posePiece = null;
        insertionSurPlan = { stockId: stock.id, segment: null };
        barreRaccordement();
        // Le plan arrête de suivre le GNSS (barreRaccordement) et se cadre sur les lignes du levé, loin des boutons.
        const parNom = new Map(pointsDuLeve(stock.leveId).map((p) => [p.nom, p]));
        const sommets = lignesPourInsertion(stock).flatMap(({ l }) => l.noms.map((n) => parNom.get(n)).filter(Boolean));
        if (sommets.length) plan.cadrerSur(sommets, 15, { libre: true, marge: 90 });
      },
      basculerFermeture: () => {
        const stock = stockEnCours();
        if (!stock) return;
        // 0.530.0 (n° 199) : le bouton « Fermer la ligne » du bandeau du stock, touché trop tôt, dit pourquoi.
        if ((ligneEnCours(stock)?.noms.length ?? 0) < 3) {
          afficherMessage('Fermer la ligne : il faut au moins 3 points dans la ligne', 4000);
          return;
        }
        basculerFermeture(stock);
        modifie();
      },
      // Photos du levé en cours (0.77.0) : appareil photo à gauche de PRENDRE LE POINT.
      ajouterPhotosLevee: (fichiers) => {
        const levee = leveeEnCours();
        if (!levee || refuserEnLectureSeule()) return;
        // 0.96.0 : la photo attend le prochain point enregistré, et prend son nom (voir rangerPointPris).
        // 0.517.0 (n° 185) : photo vers le Nord : ce que la boussole a dit est gardé avec la photo.
        const plus = photoNordEnAttente;
        photoNordEnAttente = null;
        ajouterPhotos(levee, fichiers, { attentePoint: true, dessiner: levee.nature === 'chantier', plus });
      },
      noterPhotoNord: (infos) => { photoNordEnAttente = infos; },
      // Photo de tout le levé (0.140.0, Intermédiaire, bandeau « Lever en cours ») : sans point.
      ajouterPhotosLeveeGlobale: (fichiers) => {
        const levee = leveeEnCours();
        if (!levee || refuserEnLectureSeule()) return;
        ajouterPhotos(levee, fichiers);
      },
      legendePhotoLevee: (id, legende) => {
        const photo = (leveeEnCours())?.photos?.find((p) => p.id === id);
        if (!photo) return;
        photo.legende = legende;
        modifie();
      },
      supprimerPhotoLevee: (id) => {
        const levee = leveeEnCours();
        if (!levee?.photos?.some((p) => p.id === id) || !confirm('Supprimer cette photo ?')) return;
        levee.photos = levee.photos.filter((p) => p.id !== id);
        modifie();
      },
      // Triangles en trop (Intermédiaire, 0.77.0) : on les touche sur le plan pour les enlever ou les remettre.
      basculerTrianglesLevee: () => {
        const stock = stockEnCours();
        if (!stock) return;
        montrerStockEnCours();
        editeurSurfaces.suppressionTriangles(!(editeurSurfaces.enSuppression() && editeurSurfaces.objetActif() === stock));
        recalculer();
      },
      retablirTrianglesLevee: () => {
        const stock = stockEnCours();
        if (!stock?.trianglesSupprimes?.length) return;
        stock.trianglesSupprimes = [];
        modifie();
      },
      commencerAjout,
      arreterAjout,
      // Delta du prochain point (0.139.0) : sens gauche / droite, distance, Z ; « effacer » remet à zéro.
      reglerDelta: (champ, valeur, redessiner = true) => {
        if (champ === 'sens') deltaLeve.sens = valeur === 'gauche' ? 'gauche' : 'droite';
        else if (champ === 'distance' || champ === 'z') deltaLeve[champ] = String(valeur ?? '');
        else if (champ === 'ouvrir') deltaLeve.ouvert = !deltaLeve.ouvert;
        else if (champ === 'effacer') {
          deltaLeve.distance = '';
          deltaLeve.z = '';
          deltaLeve.ouvert = false;
        }
        if (redessiner) ecranLeve?.afficher(donneesLeve());
      },
      prendrePoint: (nom, attributs = {}) => {
        if (refuserEnLectureSeule()) return;
        const leve = leveEnCours();
        const stock = stockEnCours();
        if (!leve || !stock) return;
        // Levé chantier (0.175.0) : nature, Ø obligatoire en « Dessus »… vérifiés avant de lire le GNSS.
        if (stock?.nature === 'chantier' && typeChantierManquant()) return;
        // 0.516.0 (n° 185) : arrivée ou sortie d'une chambre : ses réglages sont vérifiés à la place de ceux du type.
        const raccord = raccordAPrendre(stock);
        if (raccord?.erreur) {
          refuser(`Point refusé : ${raccord.erreur}`);
          return;
        }
        const chantier = stock?.nature === 'chantier' && !raccord ? lireAttributsChantier(libelleChantier(terrain.chantier.libelle), terrain.chantier) : null;
        if (chantier?.erreur) {
          refuser(`Point refusé : ${chantier.erreur}`);
          return;
        }
        // Position vérifiée par l'appli Android au moment du toucher : RTK fixe et inclinaison prête.
        const reponse = prendrePointRecepteur();
        if (!reponse.ok) {
          refuser(`Point refusé : ${reponse.raison}`);
          return;
        }
        let { est, nord, altitude, ...gnss } = reponse.point;
        // Delta (0.139.0) : seule la position décalée est gardée (le décalage est noté avec le GNSS).
        const delta = deltaEnMetres();
        if (deltaActif(delta)) {
          const decale = pointAvecDelta({ est, nord, altitude }, delta, dernierAzimut);
          if (!decale) {
            refuser('Point refusé : pas de cap du GNSS pour le décalage gauche / droite');
            return;
          }
          ({ est, nord, altitude } = decale);
          gnss = { ...gnss, delta: { ...delta, azimut: dernierAzimut != null ? Math.round(dernierAzimut * 10) / 10 : null } };
          deltaLeve.distance = '';
          deltaLeve.z = '';
          deltaLeve.ouvert = false;
        }
        const point = { est, nord, altitude, gnss: { ...gnss, prisLe: new Date().toISOString(), appareil: nomDeLAppareil() }, ...(appareilDuJournal().utilisateur ? { utilisateur: appareilDuJournal().utilisateur } : {}) }; // 0.377.0 : utilisateur
        // Levé chantier : attributs, altitude gardée (fil d'eau, radier) et cadre d'un ouvrage à 3 coins.
        if (raccord) {
          prendreRaccord(leve, stock, nom, point, raccord);
          return;
        }
        if (chantier) {
          prendrePointChantier(leve, stock, nom, point, chantier.attributs);
          return;
        }
        // Contour du stock et croisements (0.78.0) : le point peut finir en point isolé, ou être refusé.
        controlerPlacePoint(stock, leveDirect.role, point).then((role) => {
          if (!role) return;
          const nomVoulu = role === leveDirect.role ? nom.trim() : '';
          const libelle = role === leveDirect.role ? libelleDuRole() : libelleDesPoints();
          rangerPointPris(ajouterPointDirect(leve, stock, role, { ...point, nom: nomVoulu || prochainNom(projet, stock, role, libelle) }, nomsDuProjet(projet)));
        });
      },
      // Liste des lignes en bas de Lever (0.78.0) : supprimer un point, ou un segment d'une ligne.
      // 0.491.0 (n° 158) : toucher un point dans la liste du levé chantier : sa fiche, comme en le touchant sur le plan.
      ouvrirPointLeve: (nom) => {
        const stock = stockEnCours();
        const point = stock ? pointsDuLeve(stock.leveId).find((p) => p.nom === nom) : null;
        if (point) montrerFichePoint(point);
      },
      supprimerPointLevee: (nom) => {
        const stock = stockEnCours();
        const leve = leveEnCours();
        if (!stock || !leve || refuserEnLectureSeule() || !confirm(`Supprimer le point ${nom} ?`)) return;
        supprimerPointDuLevee(leve, stock, nom, [...projet.surfaces, ...projet.autres, ...projet.mesures]);
        afficherMessage(`Point ${nom} supprimé`);
        modifie();
      },
      supprimerSegmentLevee: (valeur) => {
        const stock = stockEnCours();
        const [index, i] = String(valeur).split(':').map(Number);
        const ligne = stock?.lignesRupture[index];
        if (!ligne || refuserEnLectureSeule()) return;
        const [a, b] = [ligne.noms[i], ligne.noms[(i + 1) % ligne.noms.length]];
        if (!confirm(`Supprimer le segment ${a} → ${b} de ${nomDeLigne(ligne, index)} ?\n\nLa ligne est coupée en deux ; les points restent.`)) return;
        supprimerSegment(stock, index, i);
        modifie();
      },
      // Lignes depuis les suites de points (0.95.0) : lignes de rupture, ou le contour d'un stock.
      creerLignesDepuisSuites: (suites, role) => {
        const stock = stockEnCours();
        if (!stock || refuserEnLectureSeule()) return;
        const nombre = creerLignesDepuisSuites(stock, suites, role);
        afficherMessage(role === 'contour' ? 'Contour créé' : `${nombre} ligne(s) créée(s)`, 3000);
        modifie();
      },
      // Levé chantier : un champ du cadre de saisie (libellé, nature, mode, forme, Ø, profondeur, matériau, remarque).
      // 0.493.0 (n° 161) : « + » d'une catégorie de la fenêtre du type (Expert) : nouveau type pour ce projet, ou pour tout le
      // monde (bibliothèque commune). Le type ajouté devient le type en cours. Renvoie { erreur } si refusé.
      ajouterTypeChantier: (saisie, pourTous) => {
        if (!aAcces('expert')) return { erreur: 'réservé au mode Expert' };
        if (!pourTous && lectureSeule()) return { erreur: 'projet en lecture seule' };
        const r = creerTypeChantier(saisie, lireLibellesChantier().map((l) => l.abreviation));
        if (r.erreur) return r;
        if (pourTous) {
          ajouterTypePourTous(r.type);
          afficherMessage(`Type ${r.type.abreviation} · ${r.type.nom} ajouté pour tout le monde`, 4000);
        } else {
          projet.typesChantier = [...(projet.typesChantier ?? []), r.type];
          afficherMessage(`Type ${r.type.abreviation} · ${r.type.nom} ajouté à ce projet`, 4000);
          modifie();
        }
        definirTypesProjet(projet.typesChantier);
        reglerChantier('libelle', r.type.abreviation);
        return {};
      },
      // 0.499.0 (n° 172) : ✎ d'un type dans la fenêtre de sa catégorie (Expert) : type du projet → dans le projet ;
      // type commun → bibliothèque commune (listes partagées, envoyées à toutes les tablettes).
      modifierTypeChantier: (abreviation, saisie) => {
        if (!aAcces('expert')) return { erreur: 'réservé au mode Expert' };
        const type = libellesAChoisir().find((l) => l.abreviation === abreviation);
        if (!type || type.libre) return { erreur: 'ce type ne se modifie pas' };
        if (type.duProjet && lectureSeule()) return { erreur: 'projet en lecture seule' };
        const { duProjet, ...sans } = type;
        const r = modifierTypeChantier(sans, saisie);
        if (r.erreur) return r;
        if (duProjet) {
          projet.typesChantier = (projet.typesChantier ?? []).map((t) => (t.abreviation === abreviation ? r.type : t));
          definirTypesProjet(projet.typesChantier);
          modifie();
          recalculer();
        } else {
          remplacerTypeCommun(r.type);
          recalculer();
        }
        afficherMessage(`Type ${r.type.abreviation} · ${r.type.nom} modifié${duProjet ? ' (ce projet)' : ' pour tout le monde'}`, 4000);
        return {};
      },
      // 0.512.0 (n° 183) : ✕ d'un type dans la bibliothèque des types (Expert). Les points déjà levés gardent leur type.
      retirerTypeChantier: (abreviation) => {
        if (!aAcces('expert')) return { erreur: 'réservé au mode Expert' };
        const type = libellesAChoisir().find((l) => l.abreviation === abreviation);
        if (!type || type.libre) return { erreur: 'ce type ne se retire pas' };
        if (type.duProjet) {
          if (lectureSeule()) return { erreur: 'projet en lecture seule' };
          projet.typesChantier = (projet.typesChantier ?? []).filter((t) => t.abreviation !== abreviation);
          definirTypesProjet(projet.typesChantier);
          modifie();
        } else retirerTypeCommun(abreviation);
        if (terrain.chantier.libelle === abreviation) reglerChantier('libelle', '', false);
        recalculer();
        afficherMessage(`Type ${abreviation} · ${type.nom} retiré${type.duProjet ? ' (ce projet)' : ' pour tout le monde'}`, 4000);
        return {};
      },
      redessiner: () => recalculer(),
      reglerChantier: (champ, valeur, redessiner = true) => reglerChantier(champ, valeur, redessiner),
      choisirLibelle: (abreviation) => {
        if (leveDirect.role === 'aire') terrain.libelleAire = abreviation;
        else if (['ligne', 'longueur'].includes(leveDirect.role)) terrain.libelleLigne = abreviation;
        else terrain.libellePoint = abreviation;
        retenirReglagesTerrain();
        recalculer();
      },
      modifierLibelles: (sorte) => modifierLibellesDeSorte(sorte, recalculer),
      modifierChantier: () => ouvrirFenetreChantier(recalculer),
      ouvrirChambres: () => ouvrirChambres(stockEnCours()), // 0.517.0 (n° 185)
      // 0.519.0 (n° 186) : éditeur de la dernière chambre levée ; ✕ : le tuyau qui attendait sa direction est oublié.
      editerChambre: () => { const st = stockEnCours(); const rac = raccordEnCours(st); if (rac?.ouvrage) ouvrirEditeur(st, rac.ouvrage.nom); },
      desarmerRaccord: () => { const st = stockEnCours(); const nom = raccordArme?.ouvrage; raccordArme = null; recalculer(); if (st && nom) ouvrirEditeur(st, nom); },
      choisirMode: choisirModeTerrain,
      // --- Guidage de lame (mode Lame) ---
      choisirSurfaceLame: (id) => {
        terrain.lame.surfaceId = id || null;
        retenirReglagesTerrain();
        recalculer();
      },
      inverserLame: () => {
        terrain.lame.inverse = !terrain.lame.inverse;
        retenirReglagesTerrain();
        afficherMessage(terrain.lame.inverse ? 'Gauche = récepteur 2, droite = récepteur 1' : 'Gauche = récepteur 1, droite = récepteur 2', 3000);
        montrerLame();
      },
      // Machine (0.100.0) : Grader (coupe dans le sens de marche) ou Bull (perpendiculaire à la lame).
      choisirMachine: (machine) => {
        terrain.lame.machine = ['bull', 'rateau'].includes(machine) ? machine : 'grader';
        retenirReglagesTerrain();
        recalculer();
      },
      // Delta Z de la surface (0.152.0) : tapé (m, + = plus haut) ou remis à 0.
      reglerDeltaSurface: (texte) => {
        const valeur = String(texte ?? '').trim() === '' ? 0 : lireNombreTape(texte);
        if (valeur == null || !Number.isFinite(valeur) || Math.abs(valeur) > 50) {
          afficherMessage('Delta Z illisible : un nombre de mètres entre −50 et 50, par exemple 0.250 ou −0.100', 4000);
          recalculer();
          return;
        }
        deltaSurface = valeur;
        recalculer();
      },
      deltaSurfaceZero: () => {
        deltaSurface = 0;
        recalculer();
      },
      // Lignes suivies (0.154.0 ; 0.171.0, maquette B) : L1 = bord G, L2 = bord D ; toucher la case (ou L1 / L2 de la bande)
      // puis la ligne sur le plan ; × pour l'enlever.
      choisirLignesGuidage: (valeur) => {
        const place = Number(valeur) === 1 ? 1 : 0;
        lignesGuidage.choix = lignesGuidage.choix === place ? null : place;
        lignesGuidage.candidat = null;
        if (lignesGuidage.choix !== null) afficherMessage(`Touche la ligne L${place + 1} sur le plan`, 4000);
        recalculer();
      },
      validerLigneGuidage: () => validerLigneGuidage(),
      enleverLigneGuidage: (valeur) => {
        lignesGuidage.liste = lignesGuidage.liste.filter((l) => l.place !== Number(valeur));
        recalculer();
      },
      // Vue du Guidage et coupe montrée (0.152.0, dans ⚙).
      choisirVueLame: (vue) => {
        terrain.lame.vue = ['plan1', 'plan2', 'coupes'].includes(vue) ? vue : 'plan2';
        retenirReglagesTerrain();
        recalculer();
      },
      // Triangles et valeurs (0.153.1) : à côté de la règle (B) ou posés sur la règle (C).
      choisirIndicLame: (cle) => {
        terrain.lame.indic = cle === 'regle' ? 'regle' : 'exterieur';
        retenirReglagesTerrain();
        recalculer();
      },
      // 0.170.0 : choix rapide dans le bandeau de la sonnette : G – D, Arr – Av ou les 2 coupes (avec le plan).
      choisirCoupesBandeau: (cle) => {
        if (cle === 'deux') terrain.lame.vue = terrain.lame.vue === 'coupes' ? 'coupes' : 'plan2';
        else {
          terrain.lame.vue = 'plan1';
          terrain.lame.coupeSeule = cle === 'long' ? 'long' : 'gd';
        }
        retenirReglagesTerrain();
        recalculer();
      },
      choisirCoupeLame: (cle) => {
        terrain.lame.coupeSeule = cle === 'long' ? 'long' : 'gd';
        retenirReglagesTerrain();
        recalculer();
      },
      // Longueur des coupes au-delà de l'outil (m, 0 à 50) : gauche, droite, devant, derrière.
      reglerMargeLame: (cle, texte) => {
        if (!['gauche', 'droite', 'devant', 'derriere'].includes(cle)) return;
        const valeur = String(texte ?? '').trim() === '' ? 0 : lireNombreTape(texte);
        if (valeur == null || !Number.isFinite(valeur) || valeur < 0 || valeur > 50) {
          afficherMessage('Longueur illisible : un nombre de mètres entre 0 et 50, par exemple 2', 4000);
          recalculer();
          return;
        }
        terrain.lame.marges = { ...terrain.lame.marges, [cle]: valeur };
        retenirReglagesTerrain();
        recalculer();
      },
      // Bull : 1 ou 2 GNSS (0.142.0).
      choisirRecepteursBull: (nombre) => {
        terrain.lame.recepteursBull = Number(nombre) === 1 ? 1 : 2;
        retenirReglagesTerrain();
        recalculer();
      },
      // Distances de l'outil à 1 GNSS (m, depuis le bas du mât) : gauche, droite, avant, arrière.
      // 0.151.0 : aussi l'axe G – D (m depuis le GNSS, − derrière) et la machine Grader.
      reglerOutil: (champ, texte) => {
        const machine = ['bull', 'rateau'].includes(terrain.lame.machine) ? terrain.lame.machine : 'grader';
        if (!['gauche', 'droite', 'avant', 'arriere', 'axe'].includes(champ)) return;
        const vide = String(texte ?? '').trim() === '';
        if (champ === 'axe') {
          const axe = vide ? (machine === 'rateau' ? null : 0) : lireNombreTape(texte);
          if (axe !== null && (!Number.isFinite(axe) || Math.abs(axe) > 30)) {
            afficherMessage('Axe illisible : un nombre de mètres entre −30 et 30 (− derrière, + devant), par exemple 0.500', 4000);
            recalculer();
            return;
          }
          terrain.lame.outils[machine] = { ...terrain.lame.outils[machine], axe };
          retenirReglagesTerrain();
          recalculer();
          return;
        }
        const valeur = vide ? 0 : lireNombreTape(texte);
        if (valeur == null || !Number.isFinite(valeur) || valeur < 0 || valeur > 30) {
          afficherMessage('Distance illisible : un nombre de mètres entre 0 et 30, par exemple 1.250', 4000);
          recalculer();
          return;
        }
        terrain.lame.outils[machine] = { ...terrain.lame.outils[machine], [champ]: valeur };
        retenirReglagesTerrain();
        recalculer();
      },
      reglerToleranceLame: (cle, texte) => {
        const cm = lireNombreTape(texte);
        if (!(cm > 0)) {
          afficherMessage('Tolérance illisible : un nombre de centimètres plus grand que 0', 4000);
          recalculer();
          return;
        }
        terrain.lame.tolerances = { ...terrain.lame.tolerances, [cle]: cm / 100 };
        retenirReglagesTerrain();
        recalculer();
      },
      // 0.426.0 (n° 88) : « Suivre une ligne » (toucher la ligne sur le plan), « ✕ Retirer ».
      suivreLigne: () => {
        implanter.choixLigneSuivie = !implanter.choixLigneSuivie;
        montrerImplantation();
      },
      retirerLigneSuivie: () => {
        implanter.ligneSuivie = null;
        implanter.choixLigneSuivie = false;
        recalculer();
        montrerImplantation();
      },
      // 0.236.0 : case « Cana » : les tuyaux et tranchées des réseaux dans les coupes d'Implanter › Surface.
      basculerCana: () => {
        terrain.cana = !terrain.cana;
        retenirReglagesTerrain();
        recalculer();
        montrerImplantation();
      },
      choisirImplantation: (quoi) => {
        const permises = aAcces('expert') ? ['point', 'ligne', 'altitude', 'talus'] : ['point', 'ligne', 'altitude'];
        terrain.implantation = permises.includes(quoi) ? quoi : 'surface';
        if (terrain.implantation === 'surface') terrain.exagerationCoupe = 1; // 0.229.0 : la coupe de la surface repart à ×1
        retenirReglagesTerrain();
        recalculer();
      },
      // 0.107.0 : bip-bip de hauteur marche / arrêt (retenu sur cet appareil)
      basculerBip: () => {
        terrain.bip = terrain.bip === false;
        retenirReglagesTerrain();
        if (!terrain.bip) piloterBip(null);
        recalculer();
      },
      // 0.106 : altitude voulue du mode « Altitude » (vide = rien à guider)
      reglerAltitudeVoulue: (texte) => {
        const lue = lireAltitude(texte);
        if (lue === undefined) return;
        terrain.altitudeVoulue = lue;
        retenirReglagesTerrain();
        recalculer();
      },
      // 0.126.0 (demande du 05.11) : « Altitude ici » : l'altitude mesurée par le GNSS là où est la canne
      // (mêmes vérifications qu'un point : RTK fixe, inclinaison prête) devient l'altitude voulue.
      prendreAltitudeIci: () => {
        const reponse = prendrePointRecepteur();
        if (!reponse.ok) {
          refuser(`Altitude non prise : ${reponse.raison}`);
          return;
        }
        const altitude = Number(reponse.point.altitude);
        if (!Number.isFinite(altitude)) {
          refuser('Altitude non prise : le GNSS ne donne pas d\'altitude');
          return;
        }
        terrain.altitudeVoulue = Math.round(altitude * 1000) / 1000;
        retenirReglagesTerrain();
        sonValidation();
        afficherMessage(`Altitude voulue : ${terrain.altitudeVoulue.toFixed(3)} (mesurée ici)`);
        recalculer();
      },
      // 0.106 : on change l'altitude du point en cours d'implantation (le point de la liste n'est pas modifié)
      reglerAltitudeCible: (texte) => {
        const lue = lireAltitude(texte);
        if (lue === undefined || !implanter.cible) return;
        implanter.cible = { ...implanter.cible, altitude: lue };
        montrerImplantation();
      },
      // --- Implantation d'une ligne ---
      retirerDernierPointLigne: () => {
        implanter.pointsLigne.pop();
        montrerImplantation();
      },
      implanterPointsLigne: () => {
        const points = implanter.pointsLigne;
        if (points.length < 2) return;
        const nom = (p, i) => p.nom ?? `P${i + 1}`;
        implanter.ligne = nouvelleLigneAImplanter(`${nom(points[0], 0)} → ${nom(points.at(-1), points.length - 1)}`, points, null);
        implanter.ligneAValider = false;
        implanter.talusId = null;
        implanter.pointsLigne = [];
        montrerImplantation();
      },
      // Fiche de la ligne touchée (0.137.0) : « Implanter » lance le guidage, « en toucher une autre » l'oublie.
      implanterLigneChoisie: () => {
        implanter.ligneAValider = false;
        montrerImplantation();
      },
      // Décaler la ligne choisie (0.141.0, Intermédiaire) : copie décalée (gauche / droite selon le sens
      // de la ligne, Z ±) rangée dans « LV-Lignes décalées » ; elle devient la ligne choisie.
      decalerLigneChoisie: async () => {
        if (!implanter.ligne || !aAcces('intermediaire') || refuserEnLectureSeule()) return;
        const valeurs = await demanderChamps({
          titre: `Décaler ${implanter.ligne.nom}`,
          champs: [
            { cle: 'sens', titre: 'Côté (en regardant vers la fin)', choix: [['droite', 'Droite ▶'], ['gauche', '◀ Gauche']], valeur: 'droite' },
            { cle: 'distance', titre: 'Distance (m)', exemple: '1.500', clavier: 'chiffres' },
            { cle: 'z', titre: 'Z ± (m)', exemple: '0.000', clavier: 'chiffres' },
          ],
        });
        if (!valeurs) return;
        const lire = (texte) => (String(texte ?? '').trim() === '' ? 0 : Number(String(texte).replace(',', '.')));
        const distance = lire(valeurs.distance);
        const dz = lire(valeurs.z);
        if (!Number.isFinite(distance) || !Number.isFinite(dz)) {
          alert('Distance ou Z mal tapé : un nombre avec un point, par exemple 1.500.');
          return;
        }
        if (distance === 0 && dz === 0) {
          afficherMessage('Rien à décaler (distance et Z à 0)', 3000);
          return;
        }
        const decalee = ligneDecalee(implanter.ligne.sommets, valeurs.sens === 'gauche' ? -Math.abs(distance) : Math.abs(distance), dz);
        const resultat = rangerLigneDecalee(projet, decalee, nomsDuProjet(projet));
        if (resultat.erreur) {
          alert(`Ligne non créée : ${resultat.erreur}.`);
          return;
        }
        const sommets = resultat.points.map((p) => ({ ...p }));
        implanter.ligne = nouvelleLigneAImplanter(`${resultat.points[0].nom.replace(/-1$/, '')} (${resultat.ligne.noms.length} pts)`, decalee.fermee ? [...sommets, { ...sommets[0] }] : sommets, null);
        implanter.ligneAValider = true;
        afficherMessage(`Ligne décalée créée dans « ${resultat.levee.nom} »`, 3000);
        modifie();
      },
      // 0.214.0 : grand bouton « Retour » de la fiche d'un point choisi : on peut en toucher un autre.
      changerPoint: () => {
        centrePtsVider();
        implanter.choix = null;
        montrerImplantation();
      },
      changerLigne: () => {
        implanter.ligne = null;
        implanter.ligneAValider = false;
        implanter.voirLigne = false;
        implanter.talusId = null;
        montrerImplantation();
      },
      choisirSegment: (choix) => {
        const ligne = implanter.ligne;
        if (!ligne) return;
        const nombre = ligne.sommets.length - 1;
        if (choix === 'tout') ligne.segment = null;
        else if (choix === 'segment') ligne.segment = ligne.segmentTouche ?? 0;
        else if (ligne.segment != null) ligne.segment = Math.max(0, Math.min(nombre - 1, ligne.segment + (choix === 'suivant' ? 1 : -1)));
        garderTalusOuvert();
        montrerImplantation();
      },
      inverserLigne: () => {
        if (!implanter.ligne) return;
        implanter.ligne.inverse = !implanter.ligne.inverse;
        // Réseau : le bord G reste le bord G (gauche / droite changent avec le sens de la ligne).
        if (implanter.ligne.reseauId) implanter.ligne.decalage = -implanter.ligne.decalage;
        garderTalusOuvert();
        montrerImplantation();
      },
      // Décalage parallèle et altitudes tapées (début, fin) : des nombres, ou vide.
      reglerLigne: (champ, texte) => {
        const ligne = implanter.ligne;
        if (!ligne) return;
        const lue = lireAltitude(texte);
        if (lue === undefined) return;
        if (champ === 'decalage') ligne.decalage = lue ?? 0;
        else ligne.altitudes[champ] = lue;
        garderTalusOuvert();
        montrerImplantation();
      },
      // --- Implantation d'un talus (réglages : voir topo/talus.js) ---
      // Champs tapés (pente H, V, longueur : des nombres, ou vide) et choix (haut / bas, côté, surfaces).
      reglerTalus: (champ, valeur) => {
        const reglages = terrain.talus;
        if (['horizontal', 'vertical', 'longueur'].includes(champ)) {
          const lue = lireNombrePositif(valeur, champ === 'longueur' ? 'Longueur' : 'Pente');
          if (lue === undefined) {
            montrerImplantation();
            return;
          }
          reglages[champ] = lue;
        } else if (champ === 'ligneEst') reglages.ligneEst = valeur === 'bas' ? 'bas' : 'haut';
        else if (champ === 'cote') reglages.cote = valeur === 'gauche' ? 'gauche' : 'droite';
        else if (champ === 'terrainId' || champ === 'altitudeSurfaceId') reglages[champ] = valeur || null;
        else return;
        retenirReglagesTerrain();
        garderTalusOuvert();
        montrerImplantation();
      },
      // « Mes talus » : garder le talus en cours (ligne et réglages) dans le projet, sous un nom.
      enregistrerTalus: () => {
        if (!implanter.ligne) return;
        const propose = `Talus ${projet.talus.length + 1}`;
        const nom = prompt('Nom du talus', propose);
        if (nom == null) return;
        const talus = { id: nouvelIdentifiant(), nom: nom.trim() || propose, ...copieDuTalus() };
        projet.talus.push(talus);
        implanter.talusId = talus.id;
        afficherMessage(`${talus.nom} gardé dans « Mes talus »`, 2500);
        modifie();
      },
      ouvrirTalus: (id) => {
        const talus = projet.talus.find((t) => t.id === id);
        if (!talus) return;
        const { nom, sommets, segment, inverse, altitudes } = talus.ligne;
        implanter.ligne = { ...nouvelleLigneAImplanter(nom, sommets.map((p) => ({ ...p })), null), segment, inverse, altitudes: { ...altitudes } };
        implanter.pointsLigne = [];
        implanter.talusId = talus.id;
        terrain.talus = { ...terrain.talus, ...talus.reglages };
        retenirReglagesTerrain();
        montrerImplantation();
      },
      // Talus d'une surface importée (0.135.0) : un tronçon (côtés réglés pareil) à implanter.
      ouvrirTalusSurface: (valeur) => ouvrirTalusSurface(valeur),
      supprimerTalus: (id) => {
        const talus = projet.talus.find((t) => t.id === id);
        if (!talus || !confirm(`Enlever ${talus.nom} de « Mes talus » ?`)) return;
        projet.talus = projet.talus.filter((t) => t.id !== id);
        if (implanter.talusId === id) implanter.talusId = null;
        modifie();
      },
      // Loupe « Manuel » d'Implanter › Point (0.151.0) : réglage fin et zoom.
      deplacerLoupe: (sens) => {
        const [dx, dy] = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] }[sens] ?? [0, 0];
        plan.loupe.deplacerDe(dx, dy);
      },
      zoomLoupe: (zoom) => {
        terrain.zoomLoupe = Number(zoom) || 4;
        plan.loupe.changerZoom(terrain.zoomLoupe);
        montrerImplantation();
      },
      choisirAccroche: (mode) => {
        if (enImplantationDeLigne()) {
          terrain.accrocheLigne = mode === 'trait' || MODES_ACCROCHE.includes(mode) ? mode : 'trait';
          retenirReglagesTerrain();
          montrerImplantation();
          return;
        }
        // « Manuel » (0.131.0, Intermédiaire) : loupe + main, point visé sans accroche.
        centrePtsVider();
        terrain.accroche = MODES_ACCROCHE.includes(mode) || ((mode === 'manuel' || mode === 'centrepts') && aAcces('intermediaire')) ? mode : 'point';
        retenirReglagesTerrain();
        montrerImplantation();
      },
      choisirGuidage: (mode) => {
        terrain.guidage = mode === 'nseo' ? 'nseo' : 'rx2';
        retenirReglagesTerrain();
        montrerImplantation();
      },
      // Fenêtre « Liste » de la barre d'accroche : les points du projet, liste par liste.
      groupesPoints: () => groupesDePointsParListe(),
      // Nom d'un point du projet tapé (ou choisi dans la liste) : il devient le point choisi.
      trouverPoint: (nom) => {
        const cherche = nom.trim();
        if (!cherche) return;
        const trouve = pointsDuProjet().find((p) => p.nom === cherche) ?? pointsDuProjet().find((p) => p.nom.toLowerCase() === cherche.toLowerCase());
        if (!trouve) {
          afficherMessage(`Aucun point « ${cherche} » dans le projet`, 3000);
          return;
        }
        const choisi = { est: trouve.est, nord: trouve.nord, altitude: trouve.altitude ?? null, nom: trouve.nom, mode: 'point' };
        // Ligne : le point s'ajoute à la ligne en préparation (début, fin, puis les suivants).
        if (enImplantationDeLigne()) ajouterPointLigne(choisi);
        else guiderVersChoix(choisi);
        montrerImplantation();
      },
      oublierChoix: () => {
        implanter.choix = null;
        montrerImplantation();
      },
      // 0.263.0 : coin d'IFC : altitude du dessus ou du dessous de l'objet touché.
      choisirFaceIfc: (face) => {
        const ifc = implanter.choix?.ifc;
        if (!ifc || !['dessus', 'dessous'].includes(face)) return;
        implanter.choix = { ...implanter.choix, altitude: ifc[face], ifc: { ...ifc, face } };
        montrerImplantation();
      },
      implanterChoix: ({ nom, altitude }) => {
        const lue = lireAltitude(altitude);
        if (!implanter.choix || lue === undefined) return;
        const { est, nord } = implanter.choix;
        implanter.cible = { id: null, nom: nom.trim() || nomProposeImplantation(), est, nord, altitude: lue };
        // Le choix reste (« + À implanter », « + Point du projet » sous la cible pendant le guidage).
        implanter.choix = { ...implanter.choix, nom: implanter.cible.nom, altitude: lue };
        montrerImplantation();
      },
      creerPointAImplanter: ({ nom, altitude }) => {
        const lue = lireAltitude(altitude);
        if (!implanter.choix || lue === undefined) return;
        const choisi = nom.trim() || nomProposeImplantation();
        if (projet.aImplanter.some((p) => p.nom === choisi)) {
          alert(`Le point ${choisi} est déjà dans la liste « À implanter » : choisis un autre nom.`);
          return;
        }
        const nouveau = { id: nouvelIdentifiant(), nom: choisi, est: implanter.choix.est, nord: implanter.choix.nord, altitude: lue };
        projet.aImplanter.push(nouveau);
        implanter.choix = null;
        if (implanter.cible) implanter.cible = { ...nouveau }; // pendant le guidage : on continue vers ce point
        afficherMessage(`${choisi} ajouté à la liste « À implanter »`);
        modifie();
      },
      implanterPoint: (id) => {
        const point = projet.aImplanter.find((p) => p.id === id);
        if (!point) return;
        implanter.cible = { ...point };
        implanter.choix = null;
        montrerImplantation();
      },
      supprimerPointAImplanter: (id) => {
        const point = projet.aImplanter.find((p) => p.id === id);
        if (!point || !confirm(`Enlever ${point.nom} de la liste « À implanter » ?`)) return;
        projet.aImplanter = projet.aImplanter.filter((p) => p.id !== id);
        if (implanter.cible?.id === id) implanter.cible = null;
        modifie();
      },
      // Point tapé (Terrain › Implanter › + Point) : ajouté au projet, puis choisi pour l'implanter.
      ajouterPointTape: (valeurs) => {
        const { point, erreur } = ajouterPointAjoute(projet, { ...valeurs, source: 'tape', appareil: nomDeLAppareil() });
        if (erreur) return { erreur };
        guiderVersChoix({ ...point });
        afficherMessage(`Point ${point.nom} ajouté`, 2500);
        modifie();
        return null;
      },
      // Point accroché sur le DXF : gardé dans le projet (levé « Points ajoutés »).
      garderPointChoisi: (nom) => {
        if (!implanter.choix) return;
        const { est, nord, altitude } = implanter.choix;
        const { point, erreur } = ajouterPointAjoute(projet, { nom: nom.trim() || nomPointAjoute(projet), est, nord, altitude, source: 'dxf', appareil: nomDeLAppareil() });
        if (erreur) {
          alert(`Point non ajouté : ${erreur}.`);
          return;
        }
        implanter.choix = { ...implanter.choix, nom: point.nom };
        if (implanter.cible && implanter.cible.id == null) implanter.cible.nom = point.nom;
        afficherMessage(`Point ${point.nom} ajouté au projet`, 2500);
        modifie();
      },
      arreterImplantation: () => {
        implanter.cible = null;
        implanter.choix = null; // ← : on choisit un autre point (0.114.0 : le guidage commence dès le choix)
        // ← : on choisit soi-même le point, « Le plus proche » s'arrête.
        if (terrain.plusProche) {
          terrain.plusProche = false;
          retenirReglagesTerrain();
        }
        montrerImplantation();
      },
      // Point suivant (P1 → P2…, voir nomSuivant) ou précédent (0.90.1) : implanté tout de suite.
      implanterSuivant: () => implanterPointNomme(nomSuivant(implanter.cible?.nom, pointsDuProjet().map((p) => p.nom))),
      implanterPrecedent: () => implanterPointNomme(nomPrecedent(implanter.cible?.nom, pointsDuProjet().map((p) => p.nom))),
      // « Le plus proche » (Expert, 0.90.1) : la cible suit le point montré sur le plan le plus proche.
      basculerPlusProche: () => {
        terrain.plusProche = !terrain.plusProche;
        retenirReglagesTerrain();
        if (terrain.plusProche && !viserLePlusProche()) afficherMessage('Le plus proche : en attente de la position du GNSS', 3000);
        montrerImplantation();
      },
      enregistrerImplantation: () => {
        if (refuserEnLectureSeule()) return;
        if (enAutocontrole()) {
          enregistrerControle();
          return;
        }
        if (estModeBase()) {
          afficherMessage('Enregistrer l\'implantation : seulement en mode Intermédiaire ou Expert', 4000);
          return;
        }
        if (enTalus()) {
          enregistrerImplantationTalus();
          return;
        }
        if (enImplantationDeLigne()) {
          enregistrerImplantationLigne();
          return;
        }
        const cible = implanter.cible;
        if (!cible) return;
        // Position vérifiée par l'appli Android : RTK fixe et inclinaison prête, comme pour un point levé.
        const reponse = prendrePointRecepteur();
        if (!reponse.ok) {
          refuser(`Implantation refusée : ${reponse.raison}`);
          return;
        }
        const { est, nord, altitude, ...gnss } = reponse.point;
        const mesure = { est, nord, altitude, gnss };
        const ecarts = ecartsImplantation(cible, mesure);
        const le = new Date().toISOString();
        projet.implantations.push({ id: nouvelIdentifiant(), nom: cible.nom, aImplanterId: cible.id, cible: { est: cible.est, nord: cible.nord, altitude: cible.altitude }, mesure, ecarts, le });
        noterJournal({ type: 'implantation', controleRecent: controleRecentIci() });
        vibrer(60);
        sonValidation();
        const hauteur = ecarts.dAltitude != null ? ` · dH ${formaterNombre(ecarts.dAltitude)} m` : '';
        afficherMessage(`${cible.nom} implanté : écart ${formaterNombre(ecarts.distance)} m${hauteur}`, 4000);
        modifie();
      },
      // --- Mode Contrôler (autocontrôle sur les points de contrôle du projet) ---
      controlerPoint: (id) => {
        const point = projet.pointsControle.find((p) => p.id === id);
        if (!point) return;
        if (!recepteurDisponible()) {
          fichePointControle(point);
          return;
        }
        autocontrole.cible = { ...point };
        // 0.188.0 : déjà en guidage, on change de point en gardant le zoom (le cadrage ne se fait qu'au début du guidage).
        const dejaEnGuidage = document.body.classList.contains('vue-implantation');
        montrerImplantation();
        if (!dejaEnGuidage) requestAnimationFrame(cadrerSurImplantation);
      },
      // Photo d'un point de contrôle (0.105.0, Intermédiaire) : rangée dans projet.photosControle.
      ajouterPhotoControle: (id, fichiers) => ajouterPhotoControle(id, fichiers),
      // 0.123.1 : le point a déjà des photos : « Prendre » une photo ou « Voir » celles qu'il a.
      photoPointControle: (id) => {
        const point = projet.pointsControle.find((p) => p.id === id);
        if (!recepteurDisponible() && point) fichePointControle(point);
        else choisirPrendreOuVoir(id);
      },
      arreterControle: () => {
        autocontrole.cible = null;
        montrerImplantation();
      },
      remarqueControle: (id, texte) => {
        const controle = projet.controles.find((c) => c.id === id);
        if (!controle) return;
        controle.remarque = texte.trim();
        modifie();
      },
      enregistrerTolerances: (textes) => {
        const { tolerances, erreur } = lireTolerances(textes);
        if (erreur) return { erreur };
        // Durée entre deux contrôles (Expert, 0.90.0) : champ absent en dessous d'Expert.
        if (aAcces('expert') && textes.delai !== undefined) {
          const delai = lireDelaiControle(textes.delai);
          if (delai.erreur) return { erreur: delai.erreur };
          projet.delaiControleHeures = delai.heures;
        }
        projet.tolerancesControle = tolerances;
        afficherMessage('Réglages du contrôle enregistrés');
        modifie();
        return null;
      },
      ajouterPointControle: (nom) => {
        const point = pointsDuProjet().find((p) => p.nom === nom);
        if (!point) return { erreur: `point ${nom} introuvable` };
        return ajouterAuxPointsControle([point]);
      },
      ajouterPointControleTape: (valeurs) => {
        if (!valeurs.nom) return { erreur: 'donne un nom au point' };
        return ajouterAuxPointsControle([valeurs]);
      },
      importerPointsControle: (fichier) => importerPointsControle(fichier),
      supprimerPointControle: (id) => {
        const point = projet.pointsControle.find((p) => p.id === id);
        if (!point || !confirm(`Enlever ${point.nom} des points de contrôle ?`)) return;
        projet.pointsControle = projet.pointsControle.filter((p) => p.id !== id);
        projet.photosControle = (projet.photosControle ?? []).filter((ph) => ph.pointId !== id);
        if (autocontrole.cible?.id === id) autocontrole.cible = null;
        modifie();
      },
      choisirSurfaceControle: (id) => {
        terrain.surfaceId = id || null;
        retenirReglagesTerrain();
        montrerSurfaceControle();
        recalculer();
      },
      choisirVueCoupes: (vue) => {
        terrain.vueCoupes = vue === 'axe' ? 'axe' : 'perpendiculaire';
        retenirReglagesTerrain();
        recalculer();
      },
      choisirLongueurCoupe: (metres) => {
        terrain.demiLongueur = LONGUEURS_COUPE.includes(Number(metres)) ? Number(metres) : 5;
        retenirReglagesTerrain();
        recalculer();
      },
      choisirExagerationCoupe: (facteur) => {
        terrain.exagerationCoupe = Number(facteur) === 2 ? 2 : 1;
        retenirReglagesTerrain();
        recalculer();
      },
      // 0.190.0 : boutons − / + de la largeur de la coupe et ▲ / ▼ de l'échelle des hauteurs (Implanter › Surface).
      changerLargeurCoupe: (pas) => {
        terrain.demiLongueur = voisinDansListe(LONGUEURS_COUPE, terrain.demiLongueur, Number(pas));
        retenirReglagesTerrain();
        recalculer();
      },
      changerLargeurCoupeLame: (pas) => {
        terrain.lame.zoomMarges = voisinDansListe([0.5, 1, 2, 4], terrain.lame.zoomMarges ?? 1, Number(pas));
        retenirReglagesTerrain();
        recalculer();
      },
      changerHauteurCoupeLame: (pas) => {
        terrain.lame.exagerationCoupe = voisinDansListe(EXAGERATIONS_COUPE, terrain.lame.exagerationCoupe ?? 1, Number(pas));
        retenirReglagesTerrain();
        recalculer();
      },
      changerHauteurCoupe: (pas) => {
        terrain.exagerationCoupe = voisinDansListe(EXAGERATIONS_COUPE, terrain.exagerationCoupe, Number(pas));
        retenirReglagesTerrain();
        recalculer();
      },
      choisirSourceOrientation: (source) => {
        terrain.sourceOrientation = source === 'marche' ? 'marche' : 'rx2';
        suiviOrientation.changerSource(terrain.sourceOrientation);
        retenirReglagesTerrain();
        recalculer();
      },
      annulerDernierPoint: async () => {
        const leve = leveEnCours();
        // 0.377.0 : un cadre à 3 coins en attente (coins pas encore devenus un point) : ↶ retire le dernier coin pris.
        const enAttente = stockEnCours()?.cadres?.find((c) => !c.coins && c.coinsPris?.length > 0);
        if (enAttente) {
          enAttente.coinsPris.pop();
          if (enAttente.coinsPris.length === 0) stockEnCours().cadres = stockEnCours().cadres.filter((c) => c !== enAttente);
          afficherMessage('Dernier coin retiré');
          modifie();
          return;
        }
        // 0.536.0 (n° 201 R33) : juste après « Relier », ↶ Retirer défait le Relier ; question dans une fenêtre de Topo.
        const relie = relierADefaire();
        if (relie) {
          const choix = await demanderChoix({ titre: `Retirer le tuyau ${relie.texte} ?`, texte: 'Les deux chambres ne sont plus reliées.', boutons: [{ cle: 'oui', texte: 'Retirer', principal: true }, { cle: 'non', texte: 'Garder' }] });
          if (choix !== 'oui') return;
          relie.stock.tuyaux = relie.stock.tuyaux.filter((t) => t.id !== relie.tuyauId);
          derniereActionLever = null;
          afficherMessage(`Tuyau ${relie.texte} retiré`);
          modifie();
          return;
        }
        const dernier = leve?.points[leve.points.length - 1];
        if (!dernier) return;
        const choix = await demanderChoix({ titre: `Retirer le dernier point (${dernier.nom}) ?`, boutons: [{ cle: 'oui', texte: 'Retirer', principal: true }, { cle: 'non', texte: 'Garder' }] });
        if (choix !== 'oui' || leve.points.at(-1) !== dernier) return;
        for (const c of projet.autres) if (c.cadres) c.cadres = c.cadres.map((cadre) => ({ ...cadre, noms: cadre.noms.filter((n) => n !== dernier.nom) })).filter((cadre) => cadre.noms.length > 0 || cadre.coinsPris?.length > 0);
        annulerDernierPoint(leve, [...projet.surfaces, ...projet.autres]);
        retirerPointDesMesures(projet, dernier.nom); // le point sort aussi des mesures (Calculs › Mesures)
        afficherMessage(`Point ${dernier.nom} retiré`);
        modifie();
      },
    });

/** Date d'un levé fait avec le récepteur, à la suisse (« 22.10.2026 »). */
function jourDuLeve(leveId) {
  const leve = projet.leves.find((l) => l.id === leveId);
  return (leve?.jour ?? leve?.importeLe?.slice(0, 10) ?? '').split('-').reverse().join('.');
}

/** Remblai (m³) du stock levé, ou null s'il n'est pas encore calculable. */
function volumeDuStock(stock) {
  const calcul = calculDuPlan(stock);
  const resultat = calcul ? resultatsCalculs.get(calcul.id) : null;
  return resultat && !resultat.erreurs ? resultat.remblai : null;
}

/**
 * Altitude tapée pour un point à implanter : un nombre (m), ou null si le champ est vide.
 * Renvoie undefined (et prévient) si elle est illisible.
 */
function lireAltitude(texte) {
  const nettoye = String(texte ?? '').trim().replace(',', '.');
  if (!nettoye) return null;
  const altitude = Number(nettoye);
  if (Number.isFinite(altitude)) return altitude;
  alert(`Altitude « ${texte} » illisible : écris un nombre, par exemple 412.350, ou laisse vide.`);
  return undefined;
}

/** Nom proposé pour le point choisi : le sien (point levé, point à implanter), sinon I-1, I-2… */
function nomProposeImplantation() {
  return implanter.choix?.nom ?? nomPointAImplanter([...projet.aImplanter, ...projet.implantations]);
}

/**
 * Implantation d'un point : toucher le plan accroche un point (seulement depuis l'onglet Terrain).
 * Les points « À implanter » restent visibles sur le plan dans les autres onglets.
 */
// Loupe de l'accroche « Manuel » dans Implanter › Point (0.131.0, Intermédiaire, demande du 05.11).
let loupeImplantation = false;

/**
 * Montre la loupe pendant l'implantation d'un point avec l'accroche « Manuel » (onglet Terrain),
 * la cache sinon. Doigt levé : le point visé (sans altitude) devient la cible, le guidage commence.
 * Le recalage d'un plan PDF garde sa propre loupe (voir montrerLoupe).
 */
function gererLoupeImplantation() {
  if (recalage.planId || controlePlan.planId) {
    loupeImplantation = false;
    return;
  }
  // Mesure rapide (0.162.2) : la loupe remplace « Libre » ; doigt levé = point candidat, « Ajouter ce point » l'ajoute.
  if (mesureRapideActive() && mesureRapideEtat.accroche === 'manuel') {
    const premiere = !loupeImplantation;
    plan.loupe.montrer({
      recentrer: premiere,
      zoom: terrain.zoomLoupe ?? 4,
      quandLache: ({ est, nord }) => {
        const mm = (valeur) => Math.round(valeur * 1000) / 1000;
        const avant = Boolean(mesureRapideEtat.candidat);
        mesureRapideEtat.candidat = { est: mm(est), nord: mm(nord) };
        // Le bouton « Ajouter ce point » s'allume la première fois (pas de redessin à chaque flèche).
        if (!avant) afficherMesureRapide();
      },
    });
    loupeImplantation = true;
    return;
  }
  // Annotation (0.177.0) : mode Loupe ; doigt levé = position du point en cours (nouvelle fiche si besoin).
  if (annotationActive() && annotationEtat.mode === 'loupe') {
    const premiere = !loupeImplantation;
    plan.loupe.montrer({
      recentrer: premiere,
      zoom: terrain.zoomLoupe ?? 4,
      quandLache: ({ est, nord }) => poserPositionAnnotation({ est, nord, altitude: null, source: 'loupe', precision: null }),
    });
    loupeImplantation = true;
    return;
  }
  const voulue = ongletContexte === 'terrain' && enImplantationDePoint() && terrain.accroche === 'manuel' && aAcces('intermediaire');
  if (!voulue) {
    if (loupeImplantation) plan.loupe.cacher();
    loupeImplantation = false;
    return;
  }
  plan.loupe.montrer({
    recentrer: !loupeImplantation,
    zoom: terrain.zoomLoupe ?? 4,
    quandLache: ({ est, nord }) => {
      const mm = (valeur) => Math.round(valeur * 1000) / 1000;
      guiderVersChoix({ est: mm(est), nord: mm(nord), altitude: null, nom: implanter.choix?.mode === 'manuel' ? implanter.choix.nom : nomProposeImplantation(), mode: 'manuel' });
      montrerImplantation();
    },
  });
  loupeImplantation = true;
}

function envoyerImplantationAuPlan() {
  // 0.461.0 (demande n° 133) : menu (page Applications) ouvert : le plan seul, sans rien de l'appli quittée (ligne ou point
  // à implanter, cible, points implantés, mesure, réseau, loupe…) ; tout revient en rouvrant l'appli.
  const menu = document.body.classList.contains('page-applis-ouverte');
  // Terrain › Contrôle (sans point choisi) : toucher le plan choisit un point de contrôle.
  const accrocheActive = !menu && (reseauxActif() || mesureRapideActive() || annotationActive() || choixLignesGuidageActif() || choixLigneSuivieActif() || ((enImplantationDePoint() || enImplantationDeLigne() || (enAutocontrole() && !autocontrole.cible)) && ongletContexte === 'terrain') || pointage.actif || demolition.actif || ajoutLevee.actif || Boolean(recalage.planId) || Boolean(controlePlan.planId));
  // 0.159.0 : les applications sont indépendantes : la Mesure rapide ne montre rien d'Implanter.
  const mesure = mesureRapideActive() || annotationActive() || reseauxActif();
  const enLigne = accrocheActive && !mesure && !pointage.actif && !ajoutLevee.actif && enImplantationDeLigne();
  const sommets = enLigne && implanter.ligne ? sommetsDeLaLigne() : null;
  // Lignes des levés « Autres » cochés dans le menu « Points » (ce ne sont pas des surfaces).
  // Bouton « Seul » en Implanter (0.90.1) : ni levés libres, ni points de contrôle, ni dessins, ni « À implanter ».
  const seul = Boolean(elementSeul());
  // Bouton « Seul » (0.94.0) : seulement les listes gardées (points de contrôle en mode Contrôle…).
  const gardees = listesDuTravail(listesDePoints(projet));
  // Lignes suivies en Guidage (0.154.0) : en violet.
  const lignesSuivies = !menu && ongletContexte === 'terrain' && terrain.mode === 'lame' ? [...lignesGuidage.liste, ...(lignesGuidage.candidat ? [lignesGuidage.candidat] : [])].map((l) => ({ id: 'ligne-guidage', sommets: l.sommets, fermee: false, couleur: ['#7c3aed', '#ea580c'][l.place] })) : [];
  // 0.426.0 (n° 88) : Implanter › Surface : la ligne suivie, en orange, toujours nette.
  const ligneSurface = !menu && ligneSuivieActive() ? [{ id: 'ligne-suivie', sommets: implanter.ligneSuivie.sommets, fermee: false, couleur: '#ea580c', epaisseur: 4, net: true }] : [];
  // 0.539.0 (n° 203) : « Point entre 2 points » : le segment touché, allumé en orange.
  const segmentInsertion = insertionSurPlan?.segment?.a && insertionSurPlan.segment.b ? [{ id: 'segment-insertion', sommets: [insertionSurPlan.segment.a, insertionSurPlan.segment.b].map((p) => ({ est: p.est, nord: p.nord })), fermee: false, couleur: '#ea580c', epaisseur: 7, net: true }] : [];
  const lignesAutres = [...(seul ? [] : lignesDesAutres().filter((l) => !gardees || gardees.has(l.id))), ...lignesSuivies, ...ligneSurface, ...segmentInsertion, ...(menu ? [] : lignesAxesRecalage())];
  const chantiers = seul ? [] : formesDuChantier().filter((f) => !gardees || gardees.has(f.id));
  // Points de contrôle : dessinés si leur case « Points de contrôle » est cochée (menu Afficher).
  const pointsControle = seul || (gardees && !gardees.has(LISTE_CONTROLE)) || (projet.listesCachees ?? []).includes(LISTE_CONTROLE) ? [] : projet.pointsControle;
  const dessins = seul ? [] : dessinsVisibles().filter((d) => !gardees || gardees.has(d.id));
  // Talus des surfaces importées (0.135.0) : barbules, et côtés à choisir pendant le choix.
  const choixCotes = choixCotesTalusActif();
  const talusSurfaces = seul && !choixCotes ? [] : tranchesDesTalusSurfaces();
  const cotesTalus = cotesTalusPourPlan();
  const aImplanter = seul || gardees ? [] : projet.aImplanter;
  // Points implantés (0.114.0, Implanter, dès Intermédiaire) : vert / orange / rouge selon les tolérances du Contrôle.
  const implantes = !menu && ongletContexte === 'terrain' && terrain.mode === 'controler' && aAcces('intermediaire') && !seul
    ? projet.implantations.filter((i) => i.mesure).map((i) => ({ nom: i.nom, est: i.mesure.est, nord: i.mesure.nord, couleur: couleurImplantation(i, projet.tolerancesControle) }))
    : [];
  // Mode Contrôler : le point de contrôle vers lequel on guide est la cible du plan.
  const cibleControle = !menu && enAutocontrole() && ongletContexte === 'terrain' ? autocontrole.cible : null;
  // Dessins (Calculs › Dessin) : toujours sur le plan ; le dessin en cours avec son pilote.
  const avecPilote = !menu && piloteActif();
  plan.palirAutour(null); // 0.460.0 : plus jamais pâli (voir plus haut)
  // Case « Voir toute la ligne » (0.118.0) : seulement pendant le guidage d'une ligne (pas d'un talus).
  const guidageLigne = !menu && ongletContexte === 'terrain' && enImplantationDeLigne() && !enTalus() && Boolean(implanter.ligne) && !implanter.ligneAValider;
  // 0.137.0 : point ou ligne choisi mais pas encore « Implanter » : le plan reste où il est (pas de retour du suivi).
  // Annotation en mode Manuel (0.178.2) : le plan ne suit pas la position (on place la loupe où on veut).
  // 0.472.0 (n° 146) : pendant tout le choix (rien de choisi ou pas encore « Implanter »), le plan ne suit jamais la canne.
  // 0.539.0 (n° 203) : pendant un outil du crayon (Relier, Poser une pièce, point entre 2 points), le plan ne suit plus le GNSS.
  plan.suspendreSuivi(outilDuPlanEnCours() || (annotationActive() && annotationEtat.mode === 'loupe') || (ongletContexte === 'terrain' && !enAutocontrole() && ((enImplantationDePoint() && !implanter.cible) || (enImplantationDeLigne() && (!implanter.ligne || implanter.ligneAValider)))));
  if (!guidageLigne && !menu) implanter.voirLigne = false;
  plan.voirLigne({ visible: guidageLigne, sommets: guidageLigne && implanter.voirLigne ? implanter.ligne.sommets : null });
  plan.afficherImplantation(accrocheActive || avecPilote || choixCotes || aImplanter.length > 0 || implantes.length > 0 || lignesAutres.length > 0 || chantiers.length > 0 || pointsControle.length > 0 || cibleControle || dessins.length > 0 || talusSurfaces.length > 0
    ? {
        actif: accrocheActive || avecPilote || choixCotes,
        // Talus des dessins : barbules du haut vers le bas et pente écrite dedans (0.122.0) ; aussi ceux des surfaces (0.135.0).
        talusDessins: [...dessins.flatMap((d) => tranchesDuDessin(d)), ...talusSurfaces],
        cotesTalus,
        dessins: dessins.map((d) => ({ ...d, noms: pointsDuDessin(d, projet.dessins).map((p) => p.nom), couleur: projet.couleursListes?.[d.id] ?? null })),
        actifId: avecPilote ? pilote.dessinId : null,
        pilote: avecPilote ? { direction: pilote.direction, distance: lireNombreTape(pilote.distance) ?? null } : null,
        aImplanter,
        implantes,
        pointsControle,
        lignesAutres,
        chantiers,
        choix: menu ? null : controlePlan.planId ? controlePlan.pointPlan : recalage.planId ? choixDuRecalage() : pointage.actif ? pointage.choix : ajoutLevee.actif ? ajoutLevee.choix : mesureRapideActive() && mesureRapideEtat.accroche === 'centrepts' ? centrePtsCalcule() : accrocheActive && !mesure && !enLigne && !enAutocontrole() ? implanter.choix : null,
        cible: cibleControle ?? (accrocheActive && !mesure && !enLigne && !enAutocontrole() && !ajoutLevee.actif ? implanter.cible : null),
        // Ligne : la ligne choisie (début, fin), sa parallèle s'il y a un décalage, les points en préparation.
        ligne: sommets ? { sommets, parallele: implanter.ligne.decalage && !enTalus() ? ligneParallele(sommets, implanter.ligne.decalage) : null, talus: enTalus() ? { zone: zoneDuTalus(), cote: terrain.talus.cote, ligneEst: terrain.talus.ligneEst } : null } : null,
        pointsLigne: enLigne ? implanter.pointsLigne : centrePtsActif() ? centrePts.points : [],
        mesureRapide: !menu && mesureRapideActive() ? { ...mesureRapide(mesureRapideEtat.points, { fermee: mesureRapideEtat.fermee }), afficherAngles: mesureRapideEtat.angles, enregistrees: (projet.mesuresRapides ?? []).filter((m) => m.id !== mesureRapideEtat.enCoursId) } : null,
        reseaux: !menu && reseauxActif() ? reseaux.donneesPlan() : null,
      }
    : null);
  if (menu) {
    if (loupeImplantation) plan.loupe.cacher();
    loupeImplantation = false;
    return;
  }
  gererLoupeImplantation();
}

// --- Exports (0.92.1 : tous dans Projet › Exporter, voir export/module.js) ---

/** Plan DXF recalé, en MN95 (fenêtre « Exporter »). */
async function exporterPlanRecale(id) {
  let choisi = projet.plansDxf.find((p) => p.id === id);
  if (!choisi || choisi.pdf?.image) return;
  // 0.411.0 (demande n° 62) : cadastre avec ses numéros de parcelles, ou seulement les limites.
  if (choisi.cadastre && parcellesDesPlans([{ ...choisi, visible: true }]).length > 0) {
    const reponse = await demanderChoix({ titre: 'Export du cadastre', boutons: [{ cle: 'avec', texte: 'Avec les numéros', principal: true }, { cle: 'sans', texte: 'Sans les numéros' }] });
    if (reponse === 'sans') choisi = sansNumerosDeParcelles(choisi);
  }
  // 0.214.0 : tout plan importé s'exporte (avant : seulement les recalés et les dessins DAO) ; non recalé = tel qu'il a été importé.
  const recale = Boolean(choisi.recalage?.applique || choisi.dao);
  const nom = String(choisi.nom).replace(/\.dxf$/i, '');
  // Cubes des bâtiments swisstopo : DXF 3D (une face 3D par triangle, MN95, altitudes comprises).
  if (choisi.batiments && choisi.contenu?.maquette) {
    telecharger(new Blob([octetsDxf(dxf3dDesBatiments(choisi.contenu.maquette))], { type: 'application/dxf' }), `${nomFichierExport(nomDeFichierProjet(projet), nom.replace(/\s*\(3D[^)]*\)$/, '_3D'))}.dxf`);
    return;
  }
  telecharger(new Blob([octetsDxf(genererDxfPlan(planRecale(choisi), { hachures: true }))], { type: 'application/dxf' }), `${nomFichierExport(nomDeFichierProjet(projet), `${nom}${recale ? '_MN95' : ''}`)}.dxf`);
  // 0.395.0 : un plan importé avant la 0.378.0 n'a pas gardé les réglages de ses hachures : elles ne peuvent pas être
  // exportées (seuls leurs contours le sont). On le dit, au lieu de les perdre sans rien dire.
  const sansReglages = hachuresSansReglages(choisi);
  if (sansReglages > 0) afficherMessage(`⚠ ${sansReglages} hachure${sansReglages > 1 ? 's' : ''} pas exportée${sansReglages > 1 ? 's' : ''} (seulement les contours) : plan importé avant le 01.12. Réimportez-le pour les avoir.`, 9000);
}

/**
 * Plan du projet dans le DXF commun (0.403.0) : { texte (DXF R12, sans hachures : le fichier réuni reste en R12),
 * avertissement } ; bâtiments 3D : faces 3D. null pour un plan PDF.
 */
function planDxfPourExport(id) {
  const choisi = projet.plansDxf.find((p) => p.id === id);
  if (!choisi || choisi.pdf?.image) return null;
  if (choisi.batiments && choisi.contenu?.maquette) return { texte: dxf3dDesBatiments(choisi.contenu.maquette), avertissement: null };
  const hachures = (choisi.contenu?.pleins ?? []).filter((x) => x.h && x.hach).length;
  return {
    // 0.411.0 (n° 62) : les numéros des parcelles d'un cadastre suivent la case « Numéros des parcelles » (calque PARCELLES), pas le plan.
    texte: genererDxfPlan(planRecale(choisi.cadastre ? sansNumerosDeParcelles(choisi) : choisi)),
    avertissement: hachures ? `« ${choisi.nom} » : ${hachures} hachure${hachures > 1 ? 's' : ''} pas reprise${hachures > 1 ? 's' : ''} (seulement les contours) ; pour les avoir, exporte ce plan seul (Projet › Plans).` : null,
  };
}

/**
 * Une liste de points (Intermédiaire, 0.79.0) : TXT, CSV (toutes les infos) ou DXF, puis Enregistrer,
 * Envoyer par mail ou autrement (fenêtre « Exporter »). type : 'leve', 'dessin' ou 'controle'.
 */
function donneesListe(type, id) {
  let points;
  let titre;
  let roles = new Map();
  let photos = [];
  if (type === 'controle') {
    points = projet.pointsControle;
    titre = 'Points de contrôle';
    photos = (projet.photosControle ?? []).filter((ph) => points.some((p) => p.id === ph.pointId)).map((ph) => {
      const point = points.find((p) => p.id === ph.pointId);
      return { ...ph, surface: titre, legendePhoto: ph.legende ?? '', legende: [ph.point, point.altitude == null ? null : `H ${formaterNombre(point.altitude)}`, ph.legende].filter(Boolean).join(' · ') };
    });
  } else if (type === 'dessin') {
    const dessin = dessinDe(id);
    if (!dessin) return null;
    points = pointsDuDessin(dessin, projet.dessins);
    titre = dessin.nom;
  } else {
    const leve = projet.leves.find((l) => l.id === id);
    if (!leve) return null;
    points = leve.points;
    titre = leve.nom;
    roles = rolesDesPoints(leve.id);
    // Photos rattachées à un point de ce levé (case « avec les photos des points », PDF).
    const proprietaire = [...projet.surfaces, ...projet.autres].find((o) => o.leveId === leve.id);
    const parNom = new Map(points.map((p) => [p.nom, p]));
    photos = (proprietaire?.photos ?? []).filter((ph) => ph.point && parNom.has(ph.point)).map((ph) => ({
      ...ph,
      surface: leve.nom,
      legendePhoto: ph.legende ?? '', legende: [ph.point, parNom.get(ph.point).altitude == null ? null : `H ${formaterNombre(parNom.get(ph.point).altitude)}`, ph.legende].filter(Boolean).join(' · '),
    }));
    // Photos de tout le levé (0.140.0) : d'abord, avec « levé » devant la légende.
    const globales = (proprietaire?.photos ?? []).filter((ph) => !ph.point && !ph.attentePoint).map((ph) => ({ ...ph, surface: leve.nom, legendePhoto: ph.legende ?? '', legende: ['Photo du levé', ph.legende].filter(Boolean).join(' · ') }));
    photos = [...globales, ...photos];
  }
  // Levé chantier : lignes et cadres par libellé et nature dans le DXF.
  const chantierDuLeve = type === 'leve' ? projet.autres.find((a) => a.nature === 'chantier' && a.leveId === id) : null;
  const parNomChantier = new Map(points.map((p) => [p.nom, p]));
  const chantier = chantierDuLeve
    ? {
        lignes: chantierDuLeve.lignesRupture.filter((l) => l.noms.length >= 2).map((l) => ({ noms: l.noms, fermee: Boolean(l.fermee), libelle: l.libelle, nature: parNomChantier.get(l.noms[0])?.chantier?.nature ?? '' })),
        cadres: (chantierDuLeve.cadres ?? []).filter((c) => c.coins),
        tuyaux: chantierDuLeve.tuyaux ?? [], // 0.517.0 (n° 185)
        // 0.535.0 (n° 201, R34) : arrivées / sorties seulement dans les fichiers des chambres ; gardées ici pour tracer les tuyaux.
        raccords: points.filter((p) => p.chantier?.raccord),
      }
    : null;
  if (chantier) {
    // 0.535.0 (n° 201) : R34 sans les arrivées / sorties ; R11 point inséré à sa place dans la ligne ; R12 pièces posées en points calculés.
    const mesures = ordonnerSelonLignes(points.filter((p) => !p.chantier?.raccord), chantier.lignes);
    points = [...mesures, ...pointsDesPieces(chantier.tuyaux, parNomChantier)];
  }
  return { titre, points, roles, photos, chantier };
}

function exporterListe(type, id) {
  const donnees = donneesListe(type, id);
  if (!donnees) return;
  // 0.404.0 (demande n° 39, étape 2) : la fenêtre Exporter commune, cette liste seule cochée (format : celui retenu).
  if (aAcces('intermediaire')) return ouvrirExporter({ ids: [type === 'controle' ? 'controle:points' : id] });
  const { titre, points, roles, photos, chantier } = donnees;
  // Nom du fichier : projet_liste, sans l'extension du fichier importé (« stock.csv » -> « stock »).
  const base = nomFichierExport(nomDeFichierProjet(projet), titre.replace(/\.[a-z0-9]{2,4}$/i, ''));
  ouvrirFenetreExport({
    titre,
    formats: FORMATS_POINTS,
    options: photos.length > 0 ? [{ cle: 'photos', texte: `Avec les photos des points (${photos.length})`, formats: ['pdf'] }] : [],
    fabriquer: async (format, choix = {}) => {
      if (format === 'pdf') {
        const { pdfPoints } = await import('./export/pdf-points.js');
        const blob = pdfPoints({
          titre,
          points,
          roles,
          cartouche: { affaire: cartoucheActif(projet).affaire ?? '', date: new Date().toLocaleDateString('fr-CH'), dessinePar: dessineParRetenu() },
          photos: choix.photos ? await photosAvecDessins(photos) : [],
        });
        return { blob, nom: `${base}.pdf` };
      }
      const { blob, extension } = fichierPoints(points, format, roles, chantier);
      return { blob, nom: `${base}.${extension}` };
    },
    enregistrer: enregistrerFichier,
    message: (texte) => afficherMessage(texte, 5000),
  });
}


/** Couleur choisie pour une liste de points (null : la couleur normale). Les points de contrôle restent rouges. */
function colorerListe(id, couleur) {
  // Cadastre (0.116.4) : une seule couleur pour les lignes (plan DXF), les points et leurs noms.
  const cadastre = projet.leves.find((l) => l.id === id && l.cadastre);
  const planCadastre = cadastre && planDuCadastre(projet, cadastre);
  if (planCadastre) {
    if (projet.couleursListes) delete projet.couleursListes[id];
    reglerPlanDxf(planCadastre.id, { couleur: couleur || COULEUR_CADASTRE });
    return;
  }
  projet.couleursListes ??= {};
  if (couleur) projet.couleursListes[id] = couleur;
  else delete projet.couleursListes[id];
  modifie();
}

/**
 * 0.543.0 (n° 202) : réseaux et chambres des levés chantier, montrés tels quels dans Réseaux (Voir, Implanter), la
 * fenêtre Coupe et la 3D (refaits à chaque fois depuis le levé : on les modifie dans Lever). { reseaux, chambres }.
 */
function reseauxEtChambresDesLeves() {
  const libelles = lireLibellesChantier();
  const couleurs = lireNaturesChantier().couleurs;
  const lib = (a) => libelles.find((l) => l.abreviation === a);
  const options = {
    estTuyau: (a) => lib(a)?.modes?.[0] === 'dessus',
    estOuvrage: (a) => Boolean(lib(a)?.champs?.includes('arrivees')),
    couleurDe: (a, nature) => (lib(a)?.sansNature || !nature ? couleurDuType(lib(a)) : couleurNatureChantier(nature, couleurs)),
  };
  const reseaux = [], chambres = [];
  for (const chantier of projet.autres.filter((a) => a.nature === 'chantier')) {
    const r = reseauxDuLeve(chantier, pointsDuLeve(chantier.leveId), options);
    reseaux.push(...r.reseaux);
    chambres.push(...r.chambres);
  }
  return { reseaux, chambres };
}

/** Réseaux de l'appli Réseaux, puis ceux des levés chantier (0.543.0, n° 202). */
const tousLesReseaux = () => [...(projet.canalisations ?? []), ...reseauxEtChambresDesLeves().reseaux];

/**
 * Ouvrages des levés chantier visibles (0.175.0) : un cercle de 60 cm autour d'un tampon rond (chambre, grille),
 * le cadre mesuré pour un ouvrage à 3 coins. [{ id, est, nord, rayon, couleur } ou { id, coins, couleur }].
 */
function formesDuChantier() {
  const cachees = idsMasques();
  const libelles = lireLibellesChantier();
  const couleurs = lireNaturesChantier().couleurs;
  // 0.497.0 : un ouvrage sans nature (grille) prend la couleur de son type ; sinon celle de la nature (règle du 10.12).
  const couleurDe = (abreviation, nature) => {
    const lib = libelles.find((l) => l.abreviation === abreviation);
    return lib?.sansNature || !nature ? couleurDuType(lib) : couleurNatureChantier(nature, couleurs);
  };
  const formes = [];
  for (const chantier of projet.autres.filter((a) => a.nature === 'chantier' && !cachees.has(a.id))) {
    const points = projet.leves.find((l) => l.id === chantier.leveId)?.points ?? [];
    for (const p of points) {
      const c = p.chantier;
      // 0.516.0 (n° 185) : arrivée / sortie : un bout de trait de 50 cm part du bord de la chambre vers le tuyau.
      // 0.534.0 (n° 199) : une fois reliée, plus de bout de trait : le tuyau donne la direction.
      if (c?.raccord) {
        const ouvrage = points.find((o) => o.nom === c.raccord.ouvrage);
        if (ouvrage && !(chantier.tuyaux ?? []).some((t) => t.de === p.nom || t.a === p.nom)) formes.push({ id: chantier.id, coins: amorceDuRaccord(ouvrage, p), couleur: couleurDe(c.libelle, c.nature) });
        continue;
      }
      if (!c || c.forme !== 'ronde' || !libelles.find((l) => l.abreviation === c.libelle)?.ouvrage) continue;
      // 0.516.0 : chambre ronde levée par 2 ou 3 points : dessinée à son vrai Ø (sinon le cercle de 60 cm).
      formes.push({ id: chantier.id, est: p.est, nord: p.nord, rayon: rayonDeLOuvrage(p), couleur: couleurDe(c.libelle, c.nature) });
    }
    for (const cadre of chantier.cadres ?? []) {
      if (cadre.coins) formes.push({ id: chantier.id, coins: cadre.coins, couleur: couleurDe(cadre.libelle, cadre.nature) });
    }
    // 0.517.0 (n° 185) : tuyaux raccordés : tracé, Ø, pente en %, flèche du FE haut vers le FE bas, pièces posées.
    const parNom = new Map(points.map((p) => [p.nom, p]));
    for (const tuyau of chantier.tuyaux ?? []) {
      const dessin = dessinDuTuyau(tuyau, parNom);
      const c = parNom.get(tuyau.de)?.chantier;
      // 0.534.0 (n° 199) : noms courts des arrivées / sorties aux deux bouts (écrits le long du tuyau).
      const court = (nom) => (parNom.get(nom)?.chantier?.raccord ? nomCourtRaccord(parNom.get(nom).chantier.raccord) : '');
      if (dessin) formes.push({ id: chantier.id, tuyau: dessin, couleur: couleurDe(c?.libelle, c?.nature), noms: { debut: court(tuyau.de), fin: court(tuyau.a) } });
    }
  }
  return formes;
}

/** Lignes des levés « Autres » visibles : [{ sommets: [{ est, nord }], fermee }]. */
function lignesDesAutres() {
  const cachees = idsMasques();
  const lignes = [];
  for (const autres of projet.autres) {
    if (cachees.has(autres.id)) continue;
    const parNom = new Map((projet.leves.find((l) => l.id === autres.leveId)?.points ?? []).map((p) => [p.nom, p]));
    for (const ligne of autres.lignesRupture) {
      const sommets = ligne.noms.map((nom) => parNom.get(nom)).filter(Boolean);
      if (sommets.length >= 2) lignes.push({ id: autres.id, sommets, fermee: Boolean(ligne.fermee), couleur: projet.couleursListes?.[autres.id] ?? null });
    }
  }
  return lignes;
}

/**
 * Point choisi ou point à implanter changé (rien d'autre dans le projet) : on met à jour l'écran
 * Terrain et l'implantation sur le plan, sans tout recalculer ni redessiner (plus rapide).
 */
/** Implante tout de suite ce point du projet (par son nom), s'il existe. */
function implanterPointNomme(nom) {
  const point = pointsDuProjet().find((p) => p.nom === nom);
  if (!point) return;
  const dansLaListe = projet.aImplanter.find((p) => p.nom === nom);
  implanter.cible = { id: dansLaListe?.id ?? null, nom, est: point.est, nord: point.nord, altitude: point.altitude ?? null };
  implanter.choix = null;
  // 0.188.0 : déjà en guidage, on change de point en gardant le zoom (le cadrage ne se fait qu'au début du guidage).
  const dejaEnGuidage = document.body.classList.contains('vue-implantation');
  montrerImplantation();
  if (!dejaEnGuidage) requestAnimationFrame(cadrerSurImplantation);
}

/**
 * « Le plus proche » (Expert, 0.90.1) : la cible devient le point montré sur le plan le plus proche
 * du GNSS (voir pointLePlusProche). Vrai si une cible est choisie ; l'écran est redessiné si elle change.
 */
function viserLePlusProche() {
  const position = etatRecepteur?.connecte && etatRecepteur.recu ? etatRecepteur.position : null;
  if (!position || !enImplantationDePoint()) return false;
  const actuelle = implanter.cible ? (pointsDesListesMontres ?? []).find((p) => p.nom === implanter.cible.nom) ?? null : null;
  const choisi = pointLePlusProche(position, pointsDesListesMontres ?? [], actuelle);
  if (!choisi) return false;
  if (choisi.nom !== implanter.cible?.nom) {
    const dansLaListe = projet.aImplanter.find((p) => p.nom === choisi.nom);
    implanter.cible = { id: dansLaListe?.id ?? null, nom: choisi.nom, est: choisi.est, nord: choisi.nord, altitude: choisi.altitude ?? null };
    implanter.choix = null;
    montrerImplantation();
  }
  return true;
}

function montrerImplantation() {
  // Écran de guidage (classe vue-implantation, mise par l'écran Terrain) avant et après.
  const avant = document.body.classList.contains('vue-implantation');
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
  ecranLeve?.afficher(donneesLeve());
  mettreAJourToucheVolume();
  // Début du guidage : le plan (devenu plus grand) se cadre sur le point ou la ligne et la canne.
  if (!avant && document.body.classList.contains('vue-implantation')) requestAnimationFrame(() => requestAnimationFrame(cadrerSurImplantation));
}

/**
 * Ce qui reste net sur le plan, le reste à 50 % (0.118.1, Terrain) : { stockId, noms, garderMesures }.
 * Lever : le levé en cours (ou le métré) et ses points ; Implanter : la ligne, le point ou la surface
 * choisi ; rien de choisi, ou autre mode : null (tout normal).
 * 0.460.0 (demande du 08.12) : plus utilisée (plus de plan pâli) ; gardée pour pouvoir le remettre.
 */
// eslint-disable-next-line no-unused-vars
function travailAGarder() {
  if (!ecranLeve) return null;
  if (terrain.mode === 'lever') {
    const stock = stockEnCours();
    if (stock) return { stockId: stock.id, noms: pointsDuLeve(stock.leveId).map((p) => p.nom) };
    return null;
  }
  if (terrain.mode !== 'controler') return null;
  if (terrain.implantation === 'point') return implanter.cible ? { stockId: null, noms: implanter.cible.nom ? [implanter.cible.nom] : [] } : null;
  if (['ligne', 'talus'].includes(terrain.implantation)) {
    if (!implanter.ligne) return null;
    return { stockId: terrain.implantation === 'talus' ? terrain.talus.terrainId ?? null : null, noms: implanter.ligne.sommets.map((s) => s.nom).filter(Boolean) };
  }
  if (terrain.implantation === 'surface') {
    const surface = projet.surfaces.find((s) => s.id === terrain.surfaceId);
    return surface ? { stockId: surface.id, noms: surface.leveId ? pointsDuLeve(surface.leveId).map((p) => p.nom) : [] } : null;
  }
  return null;
}

// 0.138.0 : la cible prend le haut (plan en encart) ou le rend : le plan se recadre sur le point et la canne.
document.addEventListener('cible-en-haut', () => requestAnimationFrame(() => requestAnimationFrame(cadrerSurImplantation)));

// 0.322.0 (photo CC180 du 26.11) : sous Windows, le mini-plan d'Implanter › Point se place SOUS le texte (sa hauteur = la place restante)
// au lieu de le recouvrir.
function placerEncartPlan() {
  const b = document.body;
  if (!b.classList.contains('appli-windows') || !b.classList.contains('cible-en-haut') || b.classList.contains('cible-inversee')) return;
  const zone = document.querySelector('.panneau[data-onglet="terrain"] .vue-guidage');
  if (!zone) return;
  let bas = 0;
  for (const el of zone.children) {
    if (el.hidden || getComputedStyle(el).position === 'fixed') continue;
    bas = Math.max(bas, el.getBoundingClientRect().bottom);
  }
  const bande = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hauteur-bande')) || 0;
  const libre = window.innerHeight - bande - 16 - (bas + 8);
  b.style.setProperty('--encart-plan', `${Math.max(100, Math.min(220, Math.round(libre)))}px`);
}
let encartEnAttente = false;
function demanderEncartPlan() {
  if (encartEnAttente) return;
  encartEnAttente = true;
  requestAnimationFrame(() => { encartEnAttente = false; placerEncartPlan(); });
}
document.addEventListener('cible-en-haut', demanderEncartPlan);
// 0.323.0 : menu Applications ouvert / fermé : la cible et l'encart de l'appli d'avant partent (ou reviennent).
document.addEventListener('page-applis', () => {
  if (document.body.classList.contains('page-applis-ouverte') && document.body.classList.contains('cible-en-haut')) {
    document.body.classList.remove('cible-en-haut');
    document.dispatchEvent(new CustomEvent('cible-en-haut'));
  }
  // À la fermeture, la cible revient au prochain état du récepteur (5 fois par seconde).
  envoyerImplantationAuPlan(); // 0.461.0 (n° 133) : plan seul sur le menu, l'appli revient à sa fermeture
});
window.addEventListener('resize', demanderEncartPlan);
new MutationObserver(demanderEncartPlan).observe(document.body, { subtree: true, childList: true, characterData: true });
// 0.151.0 : bouton « Implanter » en bas à droite du plan (point ou ligne choisi).
creerBoutonImplanterPlan(document.querySelector('.panneau-plan'), document.querySelector('#leve-direct'));
// 0.538.0 (n° 201 R15) : en changeant d'écran (onglet, mode de Terrain, page Applications), les menus du plan (Fond…) et
// la fenêtre Coupe se ferment (ils restaient ouverts par-dessus Applications, Exporter, Réseaux…).
{
  let ecranVu = '';
  const cleEcran = () => `${document.body.dataset.onglet ?? ''}|${document.body.dataset.modeTerrain ?? ''}|${document.body.classList.contains('page-applis-ouverte')}`;
  new MutationObserver(() => {
    const cle = cleEcran();
    if (cle === ecranVu) return;
    const avant = ecranVu;
    ecranVu = cle;
    if (!avant) return;
    try {
      plan.fermerMenus();
      // La coupe suit le plan (Terrain ou Plan) : elle se ferme sur la page Applications ou dans un autre onglet.
      const avecPlan = ['terrain', 'plan'].includes(document.body.dataset.onglet) && !document.body.classList.contains('page-applis-ouverte');
      if (!avecPlan && fenetreCoupes?.estOuverte?.()) fenetreCoupes.fermer();
    } catch {
      // Au tout début (plan pas encore créé) : rien à fermer.
    }
  }).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-onglet', 'data-mode-terrain'] });
  ecranVu = cleEcran();
}
// 0.534.0 (n° 199, maquette validée le 11.12) : crayon du plan de Lever, dès Intermédiaire ; on ne voit que les outils de son mode.
crayonPlan = creerCrayonPlan(document.querySelector('.panneau-plan'), {
  lireOutils: () => {
    if (document.body.dataset.onglet !== 'terrain' || document.body.dataset.modeTerrain !== 'lever' || !aAcces('intermediaire')) return null;
    const stock = stockEnCours();
    if (!stock) return null;
    const reseaux = stock.nature === 'chantier' && aAcces('expert');
    return [
      ...(reseaux ? [{ cle: 'relier', texte: 'Relier des réseaux', detail: 'Touche une chambre, puis l\'autre', mode: 'Expert' }] : []),
      { cle: 'insererDansLigne', texte: 'Point entre 2 points', detail: 'Le point levé s\'insère dans une ligne' },
      ...(reseaux ? [{ cle: 'piece', texte: 'Poser une pièce', detail: 'Touche le tuyau à l\'endroit de la pièce', mode: 'Expert' }] : []),
    ];
  },
  quandChoisir: (cle) => {
    const stock = stockEnCours();
    if (!stock) return;
    if (cle === 'relier') commencerRaccordementPlan(stock);
    else if (cle === 'piece') commencerPosePiece(stock);
    else if (cle === 'insererDansLigne') ecranLeve.lancer('insererDansLigne');
  },
});
// 0.166.2 : sur téléphone (Lever, dès Intermédiaire) le Δ est un bouton rond du plan ; il touche le vrai bouton « Δ ».
document.querySelector('.panneau-plan [data-action="delta-plan"]')?.addEventListener('click', () => {
  document.querySelector('#leve-direct .bouton-ouvrir-delta')?.click();
});
// 0.151.0 : encart du plan déplaçable, + / −, toucher = plan en grand (voir plan/encart.js).
creerEncartPlan(document.querySelector('.panneau-plan'), {
  // Windows (paysage) : la cible a sa place à droite, l'encart ne la remplace pas (0.273.0).
  quandToucher: () => { if (!enPaysage()) ecranLeve.planEnGrand(true); },
  quandCible: () => ecranLeve.planEnGrand(false),
  zoomer: (facteur) => document.querySelector(`#plan [data-action="${facteur > 1 ? 'zoom-plus' : 'zoom-moins'}"]`)?.click(),
});

// 0.374.0 (demande du 30.11) : Implanter › Point garde le zoom : celui du premier cadrage, puis celui que l'on a mis
// pendant le guidage (relu en le quittant). Changer de point ou passer le plan en encart ne dézoome plus.
let echelleImplantation = null;
let guidageDePointEnCours = false;
new MutationObserver(() => {
  const enGuidage = document.body.classList.contains('vue-implantation');
  if (!enGuidage && guidageDePointEnCours && plan.echelleActuelle()) echelleImplantation = plan.echelleActuelle();
  guidageDePointEnCours = enGuidage && terrain.implantation === 'point' && !enAutocontrole();
}).observe(document.body, { attributes: true, attributeFilter: ['class'] });

/** Cadre le plan sur ce qu'on implante (point ou ligne) et la position du récepteur. */
function cadrerSurImplantation() {
  if (terrain.implantation === 'point' && !enAutocontrole() && implanter.cible) {
    if (echelleImplantation) {
      plan.centrerAvecEchelle(implanter.cible, echelleImplantation);
      return;
    }
    const position = etatRecepteur?.connecte && etatRecepteur.recu ? etatRecepteur.position : null;
    const coins = [implanter.cible];
    if (position && Math.hypot(position.est - coins[0].est, position.nord - coins[0].nord) < 300) coins.push(position);
    plan.cadrerSur(coins, 10);
    echelleImplantation = plan.echelleActuelle();
    return;
  }
  const position = etatRecepteur?.connecte && etatRecepteur.recu ? etatRecepteur.position : null;
  // 0.472.0 (n° 144) : Implanter › Ligne garde le zoom et centre sur la canne (plus de dézoom sur toute la ligne).
  // Sans canne (ou canne à plus de 300 m), le plan garde le zoom et va au point de la ligne le plus proche du centre.
  const ligneChoisie = !enAutocontrole() && implanter.ligne && ['ligne', 'talus'].includes(terrain.implantation);
  const echelle = plan.echelleActuelle();
  if (ligneChoisie && echelle) {
    const sommets = implanter.ligne.sommets;
    const proche = position && sommets.some((p) => Math.hypot(position.est - p.est, position.nord - p.nord) < 300);
    plan.centrerAvecEchelle(proche ? position : pointDeLaLigneLePlusProche(sommets, plan.centreActuel() ?? sommets[0]), echelle);
    return;
  }
  let coins = ligneChoisie ? [...implanter.ligne.sommets] : implanter.cible ? [implanter.cible] : [];
  if (enAutocontrole()) coins = autocontrole.cible ? [autocontrole.cible] : [];
  // La canne aussi, si elle est assez près (sinon le point serait tout petit à l'écran).
  if (position && coins.length > 0 && Math.hypot(position.est - coins[0].est, position.nord - coins[0].nord) < 300) coins.push(position);
  plan.cadrerSur(coins, 10);
}

/** Point de la ligne (sommets { est, nord }) le plus proche de ce point { est, nord }. */
function pointDeLaLigneLePlusProche(sommets, point) {
  let meilleur = sommets[0];
  let dMin = Infinity;
  for (let i = 0; i < sommets.length - 1; i += 1) {
    const a = sommets[i];
    const b = sommets[i + 1];
    const dx = b.est - a.est;
    const dy = b.nord - a.nord;
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((point.est - a.est) * dx + (point.nord - a.nord) * dy) / l2)) : 0;
    const p = { est: a.est + t * dx, nord: a.nord + t * dy };
    const d = Math.hypot(p.est - point.est, p.nord - point.nord);
    if (d < dMin) { dMin = d; meilleur = p; }
  }
  return meilleur;
}

/**
 * Implantation d'une ligne : cotes dessinées sur le plan (voir plan.js, dessinerCotesLigne) :
 * la ligne implantée (ou sa parallèle), la position le long (abscisse depuis le début, reste
 * jusqu'à la fin) et l'écart de la canne ; ou null.
 */
function cotesLigne(implantationLigne) {
  const l = implantationLigne?.ligne;
  if (!l || implantationLigne.message || !implanter.ligne) return null;
  const sommets = sommetsDeLaLigne();
  const trace = implanter.ligne.decalage ? ligneParallele(sommets, implanter.ligne.decalage) : sommets;
  // 0.210.0 : fleche + classe (tolérance) pour la flèche de l'écart sur le plan ; le talus garde le texte seul.
  return { sommets: trace, abscisse: l.abscisse, longueur: l.longueur, ecart: l.ecart, fleche: true, classe: implantationLigne.classeLaterale };
}

/**
 * Talus : mêmes cotes que pour une ligne (position le long de la ligne), et sur le trait canne →
 * entrée en terre, la distance qui reste à faire ; ou null.
 */
function cotesTalus(implantationTalus) {
  const g = implantationTalus?.talus;
  if (!g || implantationTalus.message || !implanter.ligne) return null;
  return { sommets: sommetsDeLaLigne(), abscisse: g.abscisse, longueur: g.longueur, ecart: g.ecartDistance };
}

/** Mesures dessinées sur le plan hors de l'onglet des mesures : [{ mesure, resultat }]. */
function mesuresDuPlan(listes) {
  const choisies = new Set(mesuresVisibles(projet, listes));
  return [...choisies].map((mesure) => ({ mesure, resultat: resultatsMesures.get(mesure.id) }));
}

/** Vrai pendant l'implantation d'un point (Terrain › Implanter › Point). */
function enImplantationDePoint() {
  return Boolean(ecranLeve) && terrain.mode === 'controler' && terrain.implantation === 'point';
}

/**
 * Vrai pendant l'implantation d'une ligne (Terrain › Implanter › Ligne), ou d'un talus (on choisit
 * sa ligne de la même façon).
 */
function enImplantationDeLigne() {
  return Boolean(ecranLeve) && terrain.mode === 'controler' && ['ligne', 'talus'].includes(terrain.implantation);
}

// --- Calculs › Dessin (outil « pilote », voir dessin/ecran.js et topo/dessin.js) ---

/** Vrai pendant un dessin avec le pilote (dans Calculs › Dessin, plan compris). */
function piloteActif() {
  return Boolean(pilote) && ongletContexte === 'dessin' && projet.dessins.some((d) => d.id === pilote.dessinId);
}

/** Dessin du projet par son identifiant. */
const dessinDe = (id) => projet.dessins.find((d) => d.id === id);

/** Pilote pour dessiner "dessin" : toucher le plan pose un sommet au début, puis donne la direction. */
function nouveauPilote(dessin) {
  return { dessinId: dessin.id, accroche: pilote?.accroche ?? 'point', direction: null, distance: '', reference: null, angle: pilote?.angle ?? '90', tourne: 0, altitude: '', altitudeChoix: pilote?.altitudeChoix ?? 'tapee', pente: pilote?.pente ?? '' };
}

const auMillimetre = (valeur) => (valeur == null ? null : Math.round(valeur * 1000) / 1000);

/**
 * Ajoute un sommet au dessin en cours ({ est, nord, altitude }) ; ensuite, la direction du côté
 * suivant est à redonner (tourner, toucher le plan ou RX2), la distance tapée est gardée.
 */
function ajouterSommetDessin(point, nomDepart = null) {
  const dessin = dessinDe(pilote?.dessinId);
  if (!dessin) return;
  // Le point de départ : son nom (point accroché, « RX2 »), écrit dans la carte du dessin.
  if (dessin.sommets.length === 0) dessin.nomDepart = nomDepart ?? point.nom ?? null;
  dessin.sommets.push({ est: auMillimetre(point.est), nord: auMillimetre(point.nord), altitude: auMillimetre(point.altitude ?? null) });
  if (dessin.sommets.length >= 2) {
    pilote.direction = null;
    pilote.reference = null;
    pilote.tourne = 0;
  }
  modifie();
}

/**
 * Direction du côté suivant : celle du côté précédent tournée de pilote.tourne degrés (+ = à
 * droite) ; texte « tout droit », « 30° à droite »… dans pilote.reference.
 */
function appliquerTourne(dessin) {
  const precedent = gisement(dessin.sommets.at(-2), dessin.sommets.at(-1));
  if (precedent == null) return;
  const t = pilote.tourne;
  pilote.direction = directionTournee(precedent, Math.abs(t), t >= 0 ? 'droite' : 'gauche');
  pilote.reference = t === 0 ? 'tout droit' : `${auMillimetre(Math.abs(t))}° à ${t > 0 ? 'droite' : 'gauche'}`;
}

/**
 * Toucher le plan pendant un dessin : on s'accroche à un objet selon l'accroche choisie (point du
 * projet, sommet, milieu, sur une ligne ou centre : du plan DXF et des dessins), jamais à un endroit
 * vide (demande du 26.10.2026) ; puis point de départ (sommet) ou direction selon le pilote.
 */
function toucherPourDessin(position, tolerance) {
  const dessin = dessinDe(pilote.dessinId);
  const accroche = pilote.accroche ?? 'point';
  let sources;
  if (accroche === 'point') sources = { lignes: [], cercles: [], points: pointsDuProjet() };
  else {
    // Plan DXF, et les côtés des autres dessins (le dessin en cours aussi, pour s'accrocher à ses sommets).
    const dxf = sourcesDesPlans(plansAccrochables(), position, tolerance);
    const lignesDessins = projet.dessins.filter((d) => d.type !== 'points' && d.sommets.length >= 2).map((d) => ({ points: d.sommets, ferme: estFerme(d) && d.sommets.length >= 3 }));
    sources = { ...dxf, lignes: [...dxf.lignes, ...lignesDessins] };
  }
  const trouve = accrocher(accroche, position, tolerance, avecToutesLesLignes(accroche, sources));
  if (!trouve) {
    const quoi = { point: 'aucun point', sommet: 'aucun sommet', milieu: 'aucune ligne', ligne: 'aucune ligne', croisement: 'aucun croisement de lignes', centre: 'aucun cercle' }[accroche];
    afficherMessage(`${quoi[0].toUpperCase()}${quoi.slice(1)} sous le doigt`, 3000);
    return;
  }
  const point = trouve;
  if (dessin.sommets.length > 0 && dessin.type !== 'points') {
    const gon = gisement(dessin.sommets.at(-1), point);
    if (gon == null) return;
    pilote.direction = gon;
    pilote.reference = trouve?.nom ? `vers ${trouve.nom}` : 'touchée sur le plan';
    pilote.tourne = 0;
    recalculer();
    return;
  }
  ajouterSommetDessin(point);
}

/**
 * Direction ou distance tapée : seul le plan est mis à jour (pointillés du pilote), pas l'écran,
 * pour ne pas perdre la case où l'on tape.
 */
function montrerPilote() {
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
}

/**
 * Surfaces faites d'un dessin (plateforme, bâtiment) : remises à jour avec leur dessin à chaque
 * modification ; enlevées si le dessin est supprimé. Si le dessin ne donne plus de surface
 * (altitude effacée…), la surface garde sa dernière forme et la raison est notée (erreurDessin).
 */
/**
 * Talus d'une plateforme jusqu'au terrain (0.108.0, voir topo/plateforme-talus.js) : null si le
 * dessin n'en a pas, { erreur } ou le talus calculé. Réglages dans dessin.talus : { actif,
 * terrainId, remblai: { horizontal, vertical }, deblai: { horizontal, vertical } }.
 */
function talusDuDessin(dessin) {
  const reglage = dessin?.talus;
  if (!reglage?.actif) return null;
  const terrain = projet.surfaces.find((s) => s.id === reglage.terrainId);
  if (!terrain) return { erreur: 'terrain à choisir' };
  const triangles = trianglesDeSurface(terrain.id);
  if (triangles.length === 0) return { erreur: `le terrain « ${terrain.nom} » n'a pas de triangles` };
  return talusDePlateforme(pointsDuDessin(dessin, projet.dessins), { remblai: reglage.remblai, deblai: reglage.deblai }, chercheurAltitude(triangles), { pas: 2 });
}

// Tranches de talus des dessins pour le plan (barbules et pente), gardées tant que le dessin, ses réglages
// et son terrain ne changent pas : id du dessin → { signature, tranches }.
const tranchesTalusDessins = new Map();

/** Tranches de talus d'un dessin à dessiner sur le plan (0.122.0) : [] sans talus ou si le calcul échoue. */
function tranchesDuDessin(dessin) {
  const reglage = dessin?.talus;
  if (!reglage?.actif) return [];
  const sommets = pointsDuDessin(dessin, projet.dessins);
  const signature = JSON.stringify([sommets.map((p) => [p.est, p.nord, p.altitude]), reglage, surfacesCalculees.get(reglage.terrainId)?.triangles?.length ?? 0]);
  const gardee = tranchesTalusDessins.get(dessin.id);
  if (gardee?.signature === signature) return gardee.tranches;
  const tranches = tranchesDeTalus(talusDuDessin(dessin), { remblai: reglage.remblai, deblai: reglage.deblai });
  tranchesTalusDessins.set(dessin.id, { signature, tranches });
  return tranches;
}

/** Volume de la plateforme avec talus : comparée au terrain choisi (créé une fois, puis suivi). */
function volumeDuTalus(surface, terrainId) {
  const calcul = projet.calculs.find((c) => c.talusDe === surface.id);
  if (calcul) {
    calcul.surface2Id = terrainId;
    return;
  }
  projet.calculs.push({ ...nouveauVolume(), surface1Id: surface.id, uneSeule: false, surface2Id: terrainId, talusDe: surface.id });
}

function synchroniserSurfacesDessins() {
  const avant = projet.surfaces.length;
  // Dessin supprimé : sa surface part, et la liste de points de son levé « Surface » aussi.
  const parties = projet.surfaces.filter((s) => s.dessinId && !projet.dessins.some((d) => d.id === s.dessinId));
  projet.surfaces = projet.surfaces.filter((s) => !parties.includes(s));
  const listesParties = new Set(parties.filter((s) => s.type === 'points').map((s) => s.leveId));
  projet.leves = projet.leves.filter((l) => !(listesParties.has(l.id) && l.dediee));
  if (listesParties.has(projet.leveActifId)) projet.leveActifId = projet.leves[0]?.id ?? null;
  for (const surface of projet.surfaces) {
    if (!surface.dessinId) continue;
    const dessin = dessinDe(surface.dessinId);
    // Levé « Surface » (0.77.0) : les sommets du dessin sont remis dans sa liste (contour).
    if (surface.type === 'points') {
      // Talus jusqu'au terrain (0.108.0) : ses points et ses lignes sont refaits à chaque fois.
      const talus = talusDuDessin(dessin);
      surface.erreurDessin = surfaceDuDessin(dessin, projet.dessins).erreur ?? (talus?.erreur ? `talus : ${talus.erreur}` : undefined);
      if (!surface.erreurDessin) delete surface.erreurDessin;
      synchroniserLeveeDuDessin(projet, surface, pointsDuDessin(dessin, projet.dessins), talus);
      if (talus && !talus.erreur) volumeDuTalus(surface, dessin.talus.terrainId);
      continue;
    }
    const { points, faces, erreur } = surfaceDuDessin(dessin, projet.dessins);
    surface.nomFichier = dessin.nom;
    if (erreur) {
      surface.erreurDessin = erreur;
      continue;
    }
    delete surface.erreurDessin;
    surface.points = points;
    surface.faces = faces;
  }
  if (projet.surfaces.length !== avant) editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
}

// --- Talus d'une surface importée (0.135.0, Calculs › Dessin, Expert ; calculs dans topo/talus-cotes.js) ---
// Une surface de talus : { id, nom, type: 'talus', sourceId (la surface importée), terrainId (terrain de
// référence, ou null), reglages: { n° du côté: { horizontal, vertical, sens, longueur, altitudeSol } },
// points, faces } : la surface importée + ses talus, refaite à chaque réglage (comme une surface importée
// pour le reste de l'appli : volumes, Implanter › Surface, exports, Drive).
const talusSurface = { actifId: null, choisis: new Set() };
// Calcul gardé tant que la surface importée, le terrain et les réglages ne changent pas : id → { signature, resultat, ecrit }.
const calculsTalusSurfaces = new Map();
const contoursDesSources = new WeakMap();

/** Contour extérieur (sens trigonométrique) d'une surface importée : [{ nom, est, nord, altitude }]. */
function contourDeLaSource(source) {
  if (!source?.faces || !source.points) return [];
  if (!contoursDesSources.has(source.faces)) {
    contoursDesSources.set(source.faces, contourDeSurface(source.faces.map((f) => f.map((i) => source.points[i]))));
  }
  return contoursDesSources.get(source.faces);
}

/** Empreinte rapide de triangles (pour savoir si un terrain a changé). */
function empreinteTriangles(triangles) {
  let somme = 0;
  for (const t of triangles) somme += t[0].est + t[1].nord + (t[2].altitude ?? 0);
  return `${triangles.length}:${somme.toFixed(3)}`;
}

/** Talus d'une surface de talus : { contour, talus } ou { erreur }. */
function calculDuTalusSurface(surface) {
  const source = projet.surfaces.find((s) => s.id === surface.sourceId);
  if (!source) return { erreur: 'surface importée introuvable (supprimée ou archivée ?)' };
  const contour = contourDeLaSource(source);
  if (contour.length < 3) return { erreur: `contour de « ${source.nom} » introuvable` };
  const trianglesTerrain = surface.terrainId ? trianglesDeSurface(surface.terrainId) : [];
  const signature = JSON.stringify([source.points.length, source.faces.length, surface.terrainId, empreinteTriangles(trianglesTerrain), surface.reglages ?? {}]);
  const garde = calculsTalusSurfaces.get(surface.id);
  if (garde?.signature === signature) return garde.resultat;
  let perimetre = 0;
  contour.forEach((p, i) => {
    const q = contour[(i + 1) % contour.length];
    perimetre += Math.hypot(q.est - p.est, q.nord - p.nord);
  });
  const talus = talusParCotes(contour, surface.reglages ?? {}, { altitudeTerrain: trianglesTerrain.length ? altitudeDeSurface(surface.terrainId) : null, pas: Math.max(1, perimetre / 400) });
  const resultat = talus.erreur ? { erreur: talus.erreur } : { contour, talus, source };
  calculsTalusSurfaces.set(surface.id, { signature, resultat, ecrit: false });
  return resultat;
}

/** Surfaces de talus remises à jour (points et faces) quand leur calcul a changé ; sinon rien. */
function synchroniserTalusSurfaces() {
  for (const surface of projet.surfaces) {
    if (surface.type !== 'talus') continue;
    const calcul = calculDuTalusSurface(surface);
    if (calcul.erreur) {
      surface.erreurTalus = calcul.erreur;
      continue;
    }
    delete surface.erreurTalus;
    const garde = calculsTalusSurfaces.get(surface.id);
    if (garde.ecrit && surface.points?.length) continue;
    const { points, faces } = surfaceAvecTalus(calcul.source.points, calcul.source.faces, calcul.talus);
    surface.points = points;
    surface.faces = faces;
    surface.nomFichier = calcul.source.nom;
    garde.ecrit = true;
  }
}

/** Vrai pendant le choix des côtés d'un talus sur le plan (Calculs › Dessin). */
function choixCotesTalusActif() {
  return Boolean(talusSurface.actifId) && ongletContexte === 'dessin' && aAcces('expert') && projet.surfaces.some((s) => s.id === talusSurface.actifId);
}

/** Côtés du contour pour le plan pendant le choix : [{ a, b, numero, choisi, regle }]. */
function cotesTalusPourPlan() {
  if (!choixCotesTalusActif()) return [];
  const surface = projet.surfaces.find((s) => s.id === talusSurface.actifId);
  const calcul = calculDuTalusSurface(surface);
  if (calcul.erreur) return [];
  const { contour } = calcul;
  return contour.map((a, k) => ({ a, b: contour[(k + 1) % contour.length], numero: k + 1, choisi: talusSurface.choisis.has(k), regle: reglageComplet(surface.reglages?.[k]) }));
}

/** Toucher le plan pendant le choix des côtés : le côté le plus proche (sous le doigt) est choisi ou enlevé. */
function toucherCoteTalus(position, tolerance) {
  const cotes = cotesTalusPourPlan();
  let meilleur = null;
  for (const c of cotes) {
    const dx = c.b.est - c.a.est;
    const dy = c.b.nord - c.a.nord;
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((position.est - c.a.est) * dx + (position.nord - c.a.nord) * dy) / l2)) : 0;
    const d = Math.hypot(position.est - (c.a.est + dx * t), position.nord - (c.a.nord + dy * t));
    if (d <= tolerance && (!meilleur || d < meilleur.d)) meilleur = { d, k: c.numero - 1 };
  }
  if (!meilleur) {
    afficherMessage('Aucun côté de la surface sous le doigt', 2500);
    return;
  }
  if (talusSurface.choisis.has(meilleur.k)) talusSurface.choisis.delete(meilleur.k);
  else talusSurface.choisis.add(meilleur.k);
  recalculer();
}

/** Talus des surfaces montrées, pour le plan (barbules et pente). */
function tranchesDesTalusSurfaces() {
  const cachees = idsMasques();
  return projet.surfaces
    .filter((s) => s.type === 'talus' && (!cachees.has(s.id) || s.id === talusSurface.actifId))
    .flatMap((s) => {
      const calcul = calculDuTalusSurface(s);
      return calcul.erreur ? [] : tranchesDesCotes(calcul.talus, s.reglages);
    });
}

/** Côtés numérotés « C1 », « C1–C4 » (n° à partir de 1). */
function texteCotes(cotes) {
  return cotes.length === 1 ? `C${cotes[0] + 1}` : `C${cotes[0] + 1}–C${cotes.at(-1) + 1}`;
}

/** Réglage en mots : « 3/2 · remblai · 2 m », « 2/1 · auto · terrain ». */
function texteReglageTalus(reglage, avecTerrain) {
  const sens = { auto: 'auto', remblai: 'remblai', deblai: 'déblai' }[reglage.sens ?? 'auto'];
  const fin = reglage.longueur > 0
    ? `${formaterNombre(reglage.longueur)} m`
    : avecTerrain ? 'jusqu\'au terrain' : reglage.altitudeSol != null ? `sol à ${formaterNombre(reglage.altitudeSol)} m` : 'entrée en terre sur le terrain';
  return `${texteDePente(reglage)} · ${sens} · ${fin}`;
}

/** Données de l'écran « Talus d'une surface ». */
function donneesTalusSurfaces() {
  const talus = projet.surfaces.filter((s) => s.type === 'talus').map((s) => {
    const calcul = calculDuTalusSurface(s);
    const nombreCotes = calcul.contour?.length ?? 0;
    const troncons = calcul.contour ? tronconsAImplanter(calcul.contour, s.reglages ?? {}, calcul.talus) : [];
    const etats = new Map((calcul.talus?.cotes ?? []).map((c) => [c.cote, c]));
    const enChoix = talusSurface.actifId === s.id && choixCotesTalusActif();
    const choisis = enChoix ? [...talusSurface.choisis].sort((a, b) => a - b) : [];
    return {
      id: s.id,
      nom: s.nom,
      sourceId: s.sourceId,
      terrainId: s.terrainId ?? null,
      enChoix,
      choisis: choisis.length,
      cleChoix: choisis.join(','),
      reglage: choisis.map((k) => s.reglages?.[k]).find(reglageComplet) ?? null,
      nombreCotes,
      erreur: calcul.erreur ?? null,
      groupes: troncons.map((t) => {
        const resultats = t.cotes.map((k) => etats.get(k)).filter(Boolean);
        const erreur = resultats.find((c) => c.etat === 'erreur');
        const aChercher = resultats.some((c) => c.etat === 'aChercher');
        return {
          cotes: texteCotes(t.cotes),
          texte: `${texteReglageTalus(t.reglage, Boolean(s.terrainId))}${(t.reglage.sens ?? 'auto') === 'auto' && t.nature ? ` · en ${t.nature === 'deblai' ? 'déblai' : 'remblai'}` : ''}`,
          etat: erreur ? 'erreur' : aChercher ? 'aChercher' : 'ok',
          message: erreur?.message ?? (aChercher ? 'à chercher sur le terrain' : null),
        };
      }),
    };
  });
  return {
    sources: projet.surfaces.filter((s) => estMontre(projet, s, 'surface') && estSurfaceFichier(s) && s.type !== 'talus').map((s) => ({ id: s.id, nom: s.nom })),
    terrains: projet.surfaces.filter((s) => estMontre(projet, s, 'surface') && trianglesDeSurface(s.id).length > 0).map((s) => ({ id: s.id, nom: s.nom })),
    talus,
  };
}

const ecranTalusSurface = creerEcranTalusSurface(document.querySelector('#talus-surfaces'), {
  nouveauTalusSurface: (sourceId) => {
    const source = projet.surfaces.find((s) => s.id === sourceId);
    if (!source || refuserEnLectureSeule()) return;
    const surface = { id: nouvelIdentifiant(), nom: avecPrefixe(`${sansPrefixe(source.nom, PREFIXE_SURFACE)} talus`, PREFIXE_SURFACE), type: 'talus', sourceId, terrainId: null, reglages: {}, nomFichier: source.nom, points: source.points.map((p) => ({ ...p })), faces: source.faces.map((f) => [...f]) };
    projet.surfaces.push(surface);
    talusSurface.actifId = surface.id;
    talusSurface.choisis = new Set();
    editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
    afficherMessage('Touche les côtés de la surface sur le plan', 3000);
    modifie();
  },
  choisirCotesTalus: (id) => {
    if (talusSurface.actifId === id && choixCotesTalusActif()) {
      talusSurface.actifId = null;
      talusSurface.choisis = new Set();
    } else {
      talusSurface.actifId = id;
      talusSurface.choisis = new Set();
      afficherMessage('Touche les côtés de la surface sur le plan', 3000);
    }
    recalculer();
  },
  toutChoisirTalus: (id) => {
    const surface = projet.surfaces.find((s) => s.id === id);
    const n = surface ? calculDuTalusSurface(surface).contour?.length ?? 0 : 0;
    talusSurface.choisis = new Set(Array.from({ length: n }, (_, k) => k));
    recalculer();
  },
  rienChoisirTalus: () => {
    talusSurface.choisis = new Set();
    recalculer();
  },
  appliquerTalus: (id, reglage) => {
    const surface = projet.surfaces.find((s) => s.id === id);
    if (!surface || talusSurface.choisis.size === 0) return;
    if (!reglageComplet(reglage)) {
      afficherMessage('Pente du talus à choisir', 3000);
      return;
    }
    surface.reglages ??= {};
    const propre = { horizontal: reglage.horizontal, vertical: reglage.vertical, sens: ['remblai', 'deblai'].includes(reglage.sens) ? reglage.sens : 'auto', longueur: reglage.longueur > 0 ? reglage.longueur : null, altitudeSol: Number.isFinite(reglage.altitudeSol) ? reglage.altitudeSol : null };
    for (const k of talusSurface.choisis) surface.reglages[k] = { ...propre };
    modifie();
  },
  enleverTalus: (id) => {
    const surface = projet.surfaces.find((s) => s.id === id);
    if (!surface) return;
    for (const k of talusSurface.choisis) delete surface.reglages?.[k];
    modifie();
  },
  reglerTerrainTalus: (id, terrainId) => {
    const surface = projet.surfaces.find((s) => s.id === id);
    if (!surface) return;
    surface.terrainId = terrainId || null;
    modifie();
  },
  supprimerTalusSurface: (id) => {
    const surface = projet.surfaces.find((s) => s.id === id);
    if (!surface || !confirm(`Supprimer « ${surface.nom} » (la surface importée reste) ?`)) return;
    projet.surfaces = projet.surfaces.filter((s) => s.id !== id);
    if (talusSurface.actifId === id) talusSurface.actifId = null;
    editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
    modifie();
  },
});

/**
 * Talus des surfaces, à implanter (Terrain › Implanter › Talus) : un par tronçon (côtés voisins
 * réglés pareil). [{ valeur: « id:n° du tronçon », nom, texte }].
 */
function talusDesSurfacesAImplanter() {
  return projet.surfaces.filter((s) => s.type === 'talus').flatMap((s) => {
    const calcul = calculDuTalusSurface(s);
    if (!calcul.contour) return [];
    const nature = { remblai: ' · en remblai', deblai: ' · en déblai' };
    // Sens « auto » : un tronçon par passage du remblai au déblai (Implanter doit savoir si la ligne est le haut ou le bas).
    return tronconsAImplanter(calcul.contour, s.reglages ?? {}, calcul.talus).map((t, i) => ({ valeur: `${s.id}:${i}`, nom: `${s.nom} · ${texteCotes(t.cotes)}`, texte: `${texteReglageTalus(t.reglage, Boolean(s.terrainId))}${(t.reglage.sens ?? 'auto') === 'auto' ? nature[t.nature] ?? '' : ''}` }));
  });
}

/**
 * Ouvre un tronçon de talus d'une surface dans Implanter › Talus : la ligne = les côtés (sens du
 * contour, talus à droite), les réglages = pente, haut / bas (remblai / déblai ; auto : selon le
 * terrain au milieu du tronçon), longueur et terrain de référence (sans terrain : sol plat à la canne).
 */
function ouvrirTalusSurface(valeur) {
  const [id, numero] = String(valeur).split(':');
  const surface = projet.surfaces.find((s) => s.id === id);
  const calcul = surface ? calculDuTalusSurface(surface) : null;
  const troncon = calcul?.contour ? tronconsAImplanter(calcul.contour, surface.reglages ?? {}, calcul.talus)[Number(numero)] : null;
  if (!troncon) return;
  const { reglage } = troncon;
  let ligneEst = (troncon.nature ?? reglage.sens) === 'deblai' ? 'bas' : 'haut';
  if (troncon.nature == null && (reglage.sens ?? 'auto') === 'auto') {
    const altitudeDuTerrain = altitudeDeSurface(surface.terrainId);
    const m = troncon.sommets[Math.floor(troncon.sommets.length / 2)];
    const zTerrain = altitudeDuTerrain?.(m.est, m.nord);
    if (zTerrain != null) ligneEst = m.altitude >= zTerrain ? 'haut' : 'bas';
    else afficherMessage('Sens « auto » sans terrain : talus pris depuis le haut (remblai), à vérifier', 4000);
  }
  const mm = (x) => Math.round(x * 1000) / 1000;
  const sommets = troncon.sommets.map((p) => ({ est: mm(p.est), nord: mm(p.nord), altitude: p.altitude != null ? mm(p.altitude) : null, ...(p.nom ? { nom: p.nom } : {}) }));
  implanter.ligne = nouvelleLigneAImplanter(`${surface.nom} · ${texteCotes(troncon.cotes)}`, sommets, null, { parSegment: false });
  implanter.ligneAValider = false;
  implanter.pointsLigne = [];
  implanter.talusId = null;
  terrain.talus = { ...terrain.talus, horizontal: reglage.horizontal, vertical: reglage.vertical, ligneEst, cote: 'droite', longueur: reglage.longueur ?? null, terrainId: surface.terrainId ?? null, altitudeSurfaceId: null };
  retenirReglagesTerrain();
  montrerImplantation();
}

/** Sommets de tous les dessins, prêts à implanter (« PF1-1 »…, avec leur altitude). */
function pointsDesDessins() {
  return projet.dessins.filter((d) => estMontre(projet, d, 'dessin')).flatMap((d) => pointsDuDessin(d, projet.dessins));
}

/** Dessins montrés sur le plan : ceux cochés dans « Afficher » (et toujours celui en cours). */
function dessinsVisibles() {
  const cachees = idsMasques();
  return projet.dessins.filter((d) => !cachees.has(d.id) || (piloteActif() && d.id === pilote.dessinId));
}

/** Données de l'écran Calculs › Dessin : les dessins (côtés, aire, altitudes) et le pilote. */
function donneesDessin() {
  return {
    dessins: projet.dessins.map((d) => {
      const ferme = estFerme(d) && d.sommets.length >= 3;
      const surface = projet.surfaces.find((s) => s.dessinId === d.id);
      return {
        ...d,
        perimetre: longueursCotes(d.sommets, ferme).reduce((somme, l) => somme + l, 0),
        aire: ferme ? airePolygone(d.sommets) : 0,
        altitudes: altitudesDuDessin(d),
        noms: pointsDuDessin(d, projet.dessins).map((p) => p.nom),
        // Plateforme, bâtiment : sa surface de terrassement (nom, et pourquoi elle n'est pas à jour), ou
        // pourquoi on ne peut pas encore la créer.
        surface: surface ? { nom: surface.nom, erreur: surface.erreurDessin ?? null } : null,
        empecheSurface: estFerme(d) ? (surfaceDuDessin(d, projet.dessins).erreur ?? null) : null,
        // Talus jusqu'au terrain (0.108.0) : réglages et terrains possibles (levés et surfaces avec triangles).
        talus: d.talus ?? null,
        terrains: ferme ? projet.surfaces.filter((s) => estMontre(projet, s, 'surface') && !s.dessinId && trianglesDeSurface(s.id).length > 0).map((s) => ({ id: s.id, nom: s.nom })) : [],
      };
    }),
    pentesTalus: PENTES_TALUS,
    pilote,
    recepteur: recepteurDisponible(),
  };
}

const ecranDessin = creerEcranDessin(document.querySelector('#dessins'), {
  nouveauDessin: () => {
    const type = 'dessin';
    const nom = nomDessin(type, projet.dessins);
    // numero : le 1 de « PF1-1 » (noms des sommets à implanter), gardé même si le dessin est renommé.
    const dessin = { id: nouvelIdentifiant(), nom, numero: Number(nom.split(' ').at(-1)), type, ferme: false, sommets: [], hauteur: { mode: 'fixe', altitude: null, pente: null } };
    projet.dessins.push(dessin);
    pilote = nouveauPilote(dessin);
    modifie();
  },
  dessiner: (id) => {
    const dessin = dessinDe(id);
    if (!dessin) return;
    pilote = nouveauPilote(dessin);
    // Figure fermée : on la rouvre pour continuer (sa surface attend qu'elle soit refermée).
    if (dessin.ferme) {
      dessin.ferme = false;
      modifie();
      return;
    }
    recalculer();
  },
  fermerFigure: () => {
    const dessin = dessinDe(pilote?.dessinId);
    if (!dessin || dessin.sommets.length < 3) return;
    dessin.ferme = true;
    pilote = null;
    afficherMessage(`« ${dessin.nom} » fermé : « Créer la surface » est possible`, 3000);
    modifie();
  },
  terminerDessin: () => {
    pilote = null;
    recalculer();
  },
  supprimerDessin: (id) => {
    const dessin = dessinDe(id);
    const avecSurface = projet.surfaces.some((s) => s.dessinId === id);
    if (!dessin || !confirm(`Supprimer « ${dessin.nom} »${avecSurface ? ' et son levé « Surface » (avec ses points)' : ''} ?`)) return;
    projet.dessins = projet.dessins.filter((d) => d.id !== id);
    if (pilote?.dessinId === id) pilote = null;
    modifie(); // sa surface part avec lui (voir synchroniserSurfacesDessins)
  },
  creerSurfaceDessin: (id) => {
    const dessin = dessinDe(id);
    if (!dessin || projet.surfaces.some((s) => s.dessinId === id)) return;
    const { points, erreur } = surfaceDuDessin(dessin, projet.dessins);
    if (erreur) {
      afficherMessage(`Surface impossible : ${erreur}`, 4000);
      return;
    }
    // Un levé « Surface » (0.77.0) : rangé avec les levés, complété au RX2 dans Terrain › Lever.
    const surface = creerLeveeDuDessin(projet, dessin, points);
    projet.calculs = calculsAutomatiques(projet.calculs, projet.surfaces, surface);
    editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
    afficherMessage(`Levé « ${surface.nom} » créé (Terrain › Lever, et Volumes)`, 4000);
    modifie();
  },
  renommerDessin: (id, nom) => {
    const dessin = dessinDe(id);
    if (!dessin || !nom) return;
    dessin.nom = nom;
    modifie();
  },
  choisirAccrocheDessin: (mode) => {
    if (!pilote) return;
    pilote.accroche = MODES_ACCROCHE.includes(mode) ? mode : 'point';
    recalculer();
  },
  // Chaque clic tourne de l'angle inscrit (cumulé) ; « Tout droit » : dans le prolongement du côté précédent.
  tournerCote: ({ angle, sens }) => {
    const dessin = dessinDe(pilote?.dessinId);
    if (!dessin || dessin.sommets.length < 2) return;
    if (sens === 'droit') pilote.tourne = 0;
    else {
      const degres = lireNombreTape(angle);
      if (degres == null || !(degres > 0 && degres <= 180)) {
        afficherMessage('Angle illisible : un nombre de degrés entre 0 et 180 (90 = d\'équerre)', 4000);
        return;
      }
      pilote.angle = String(angle).trim();
      // On part de la direction actuelle (tournée, touchée sur le plan ou vers le RX2), sinon du
      // prolongement du côté précédent ; « tourne » est compté depuis ce prolongement, entre −180° et +180°.
      const precedent = gisement(dessin.sommets.at(-2), dessin.sommets.at(-1));
      const depuis = pilote.direction == null || precedent == null ? 0 : ((pilote.direction - precedent) * 360) / 400;
      const total = depuis + (sens === 'droite' ? degres : -degres);
      pilote.tourne = ((((total + 180) % 360) + 360) % 360) - 180;
    }
    appliquerTourne(dessin);
    recalculer();
  },
  // Altitude du prochain sommet (tapée à côté de la distance).
  reglerAltitudePilote: (texte) => {
    if (!pilote) return;
    pilote.altitude = texte.trim();
    // Une altitude tapée remplace « idem » ou « pente » (qui se choisissent en touchant leur bouton).
    if (pilote.altitude !== '') pilote.altitudeChoix = 'tapee';
  },
  // « = dernier point » ou « pente depuis le dernier » (0.84.0) : touché une 2e fois, retour à l'altitude tapée.
  choisirAltitudePilote: (valeur) => {
    if (!pilote) return;
    pilote.altitudeChoix = pilote.altitudeChoix === valeur ? 'tapee' : valeur;
    pilote.altitude = '';
    recalculer();
  },
  reglerPentePilote: (texte) => {
    if (pilote) pilote.pente = texte.trim();
  },
  reglerDistance: (texte) => {
    if (!pilote || pilote.distance === texte.trim()) return;
    pilote.distance = texte.trim();
    montrerPilote();
  },
  ajouterSommetPilote: () => {
    const dessin = dessinDe(pilote?.dessinId);
    const distance = lireNombreTape(pilote?.distance);
    if (!dessin || dessin.sommets.length === 0) return;
    if (pilote.direction == null) {
      afficherMessage(dessin.sommets.length === 1 ? 'Donne d\'abord la direction : touche le plan, ou vers le GNSS' : 'Donne d\'abord la direction : tourne à gauche ou à droite, ou touche le plan', 4000);
      return;
    }
    if (!(distance > 0)) {
      afficherMessage('Distance illisible : un nombre de mètres plus grand que 0', 4000);
      return;
    }
    const tapee = lireNombreTape(pilote.altitude);
    if (tapee === undefined) {
      afficherMessage('Altitude illisible : écris un nombre, ou laisse vide', 4000);
      return;
    }
    const choisie = altitudeSelonChoix(dessin, { choix: pilote.altitudeChoix, tapee, pente: lireNombreTape(pilote.pente), distance });
    if (choisie.erreur) {
      afficherMessage(`Altitude : ${choisie.erreur}`, 4000);
      return;
    }
    const altitude = altitudeProchainSommet(dessin, choisie.altitude);
    pilote.altitude = '';
    ajouterSommetDessin({ ...pointSelonGisement(dessin.sommets.at(-1), pilote.direction, distance), altitude });
  },
  sommetRx2: () => {
    const reponse = prendrePointRecepteur();
    if (!reponse.ok) {
      refuser(`Point refusé : ${reponse.raison}`);
      return;
    }
    sonValidation();
    ajouterSommetDessin(reponse.point, 'GNSS');
  },
  directionRx2: () => {
    const dessin = dessinDe(pilote?.dessinId);
    const reponse = prendrePointRecepteur();
    if (!reponse.ok) {
      refuser(`Point refusé : ${reponse.raison}`);
      return;
    }
    const gon = dessin?.sommets.length ? gisement(dessin.sommets.at(-1), reponse.point) : null;
    if (gon == null) {
      afficherMessage('Le GNSS est sur le dernier sommet : éloigne-toi dans la direction voulue', 4000);
      return;
    }
    sonValidation();
    pilote.direction = gon;
    pilote.reference = 'vers le GNSS';
    pilote.tourne = 0;
    recalculer();
  },
  rectangleDessin: ({ longueur, largeur, cote }) => {
    const dessin = dessinDe(pilote?.dessinId);
    if (!dessin || dessin.sommets.length !== 1) return;
    if (pilote.direction == null) {
      afficherMessage('Rectangle : donne d\'abord la direction de la longueur (touche le plan, ou vers le GNSS)', 4000);
      return;
    }
    const a = dessin.sommets[0];
    const { sommets, erreur } = rectangle(a, pointSelonGisement(a, pilote.direction, 1), lireNombreTape(longueur), lireNombreTape(largeur), cote);
    if (erreur) {
      afficherMessage(`Rectangle : ${erreur}`, 4000);
      return;
    }
    dessin.sommets = sommets.map((s, i) => (i === 0 ? a : { est: auMillimetre(s.est), nord: auMillimetre(s.nord), altitude: null }));
    // Un rectangle est une figure fermée : le dessin est terminé.
    if (dessin.type === 'dessin') dessin.ferme = true;
    pilote = null;
    modifie();
  },
  annulerSommet: () => {
    const dessin = dessinDe(pilote?.dessinId);
    if (!dessin?.sommets.length) return;
    dessin.sommets.pop();
    pilote.direction = null;
    pilote.reference = null;
    pilote.tourne = 0;
    modifie();
  },
  choisirModeHauteur: (valeur) => {
    const [id, mode] = valeur.split(':');
    const dessin = dessinDe(id);
    if (!dessin) return;
    dessin.hauteur.mode = mode === 'sommets' ? 'sommets' : 'fixe';
    modifie();
  },
  // Talus jusqu'au terrain (0.108.0) : marche / arrêt, terrain, pente du remblai et du déblai.
  reglerTalusDessin: (id, champ, valeur) => {
    const dessin = dessinDe(id);
    if (!dessin) return;
    const pente = (texte) => {
      const choisie = PENTES_TALUS.find(([cle]) => cle === texte);
      if (choisie) return { horizontal: choisie[1], vertical: choisie[2] };
      // Tapée : « 5/4 » (H/V).
      const lu = /^\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*$/.exec(String(texte));
      if (!lu) {
        afficherMessage(`Pente « ${texte} » illisible : écris H/V, par exemple 5/4`, 4000);
        return null;
      }
      const [h, v] = [Number(lu[1].replace(',', '.')), Number(lu[2].replace(',', '.'))];
      return h > 0 && v > 0 ? { horizontal: h, vertical: v } : null;
    };
    dessin.talus ??= { actif: false, terrainId: null, remblai: { horizontal: 3, vertical: 2 }, deblai: { horizontal: 3, vertical: 2 } };
    if (champ === 'actif') dessin.talus.actif = Boolean(valeur);
    else if (champ === 'terrainId') dessin.talus.terrainId = valeur || null;
    else if (champ === 'remblai' || champ === 'deblai') {
      const lue = pente(valeur);
      if (!lue) return;
      dessin.talus[champ] = lue;
    }
    modifie();
  },
  reglerHauteur: (id, champ, texte) => {
    const dessin = dessinDe(id);
    if (!dessin) return;
    const h = dessin.hauteur;
    if (champ === 'cote' || champ === 'depuis') {
      h.pente = { pourcent: h.pente?.pourcent ?? 0, cote: h.pente?.cote ?? 0, depuis: h.pente?.depuis ?? 0, [champ]: Number(texte) };
      modifie();
      return;
    }
    const valeur = lireNombreTape(texte);
    if (valeur === undefined) {
      afficherMessage(`${champ === 'altitude' ? 'Altitude' : 'Pente'} illisible : écris un nombre, ou laisse vide`, 4000);
      return;
    }
    if (champ === 'altitude') h.altitude = valeur;
    else h.pente = valeur ? { cote: h.pente?.cote ?? 0, depuis: h.pente?.depuis ?? 0, pourcent: valeur } : null;
    modifie();
  },
  // Altitude d'un sommet changée dans « Voir les sommets » : le dessin passe « par sommet ».
  altitudeSommet: (id, numero, texte) => {
    const dessin = dessinDe(id);
    const valeur = lireNombreTape(texte);
    if (!dessin?.sommets[numero]) return;
    if (valeur === undefined) {
      afficherMessage(`Altitude du sommet ${numero + 1} illisible : écris un nombre, ou laisse vide`, 4000);
      return;
    }
    passerParSommet(dessin);
    dessin.sommets[numero].altitude = valeur;
    modifie();
  },
});

// Lignes suivies en Guidage (0.154.0, Expert) : 2 au plus, choisies en touchant le plan (toutes les
// lignes : plans DXF, levés, dessins) ; pour chacune, le bout de l'outil mesuré (G ou D). En mémoire
// seulement (oubliées au redémarrage).
// 0.171.0 : `place` = 0 (L1, bord G, violet) ou 1 (L2, bord D, orange) ; `choix` = place en cours de choix, ou null.
// 0.188.0 : candidat = ligne touchée mais pas encore validée ({ place, sommets }).
const lignesGuidage = { liste: [], choix: null, candidat: null };
function choixLignesGuidageActif() {
  return lignesGuidage.choix !== null && ongletContexte === 'terrain' && terrain.mode === 'lame' && lameActive();
}

/** Toucher du plan pendant le choix des lignes du Guidage : la ligne touchée est ajoutée (2 au plus). */
function toucherPourLigneGuidage(position, tolerance) {
  const lignes = avecToutesLesLignes('croisement', sourcesDesPlans(plansAccrochables(), position, tolerance)).lignes;
  const trouve = accrocherTrait(position, tolerance, lignes);
  if (!trouve) {
    afficherMessage('Aucune ligne sous le doigt (plan DXF, levé, dessin)', 3000);
    return;
  }
  // 0.188.0 : toucher = proposer la ligne (en pointillé sur le plan) ; elle n'est gardée qu'avec « Valider ».
  lignesGuidage.candidat = { place: lignesGuidage.choix, sommets: trouve.sommets.map((p) => ({ est: p.est, nord: p.nord })) };
  afficherMessage('Ligne touchée : touche « Valider » (ou une autre ligne)', 3000);
  recalculer();
}

/** Valide la ligne touchée : elle est gardée et on sort du choix. */
function validerLigneGuidage() {
  const c = lignesGuidage.candidat;
  if (!c) return;
  lignesGuidage.liste = lignesGuidage.liste.filter((l) => l.place !== c.place);
  lignesGuidage.liste.push({ place: c.place, sommets: c.sommets, bout: c.place === 0 ? 'gauche' : 'droite' });
  sonValidation();
  lignesGuidage.choix = null;
  lignesGuidage.candidat = null;
  recalculer();
}

/** Valeur voisine dans une liste croissante : pas = +1 (suivante) ou −1 (précédente), bornée aux extrémités. */
function voisinDansListe(liste, valeur, pas) {
  let i = liste.findIndex((v) => v === Number(valeur));
  if (i < 0) i = liste.reduce((meilleur, v, k) => (Math.abs(v - valeur) < Math.abs(liste[meilleur] - valeur) ? k : meilleur), 0);
  return liste[Math.max(0, Math.min(liste.length - 1, i + (pas > 0 ? 1 : -1)))];
}

// Delta Z de la surface (0.152.0, dès Intermédiaire) : la surface suivie est montée (+) ou descendue
// (−) de ce décalage, en Implanter › Surface et en Guidage ; jamais enregistré : 0 à chaque démarrage.
let deltaSurface = 0;

// --- Guidage de lame à 2 RX2 (Terrain › Lame, voir topo/lame.js et leve/lame-ecran.js) ---

// Recherche rapide de l'altitude de la surface suivie (refaite quand ses triangles changent).
let chercheurLame = { triangles: null, chercher: null };
// Dernières positions du milieu de la lame { est, nord, temps } : sens de marche du profil en long.
const historiqueLame = [];

/** Pourquoi un récepteur ne peut pas guider (texte), ou null s'il est prêt (RTK fixe, inclinaison prête). */
function raisonRecepteurLame(etat, nom) {
  if (!etat?.connecte) return `${nom} : pas connecté`;
  if (!etat.recu || !etat.position) return `${nom} : en attente de la position`;
  if (!etat.autorise) return `${nom} : ${etat.raison ?? 'position pas fiable'}`;
  return null;
}

/**
 * Guidage de la lame avec les 2 derniers états reçus : { raison (texte ou null), guidage (axe G – D),
 * long (axe Arr – Av), coupe (G – D), coupeLong (Arr – Av), coins: { gauche, droite } (pour le plan) },
 * ou null hors du mode Lame.
 */
function calculerLame() {
  if (!ecranLeve || terrain.mode !== 'lame' || !lameActive()) return null;
  if (outilAUnGnss()) return calculerOutilUnGnss();
  const [etatG, etatD] = terrain.lame.inverse ? [etatRecepteur2, etatRecepteur] : [etatRecepteur, etatRecepteur2];
  const [nomG, nomD] = terrain.lame.inverse ? ['Gauche (récepteur 2)', 'Droite (récepteur 1)'] : ['Gauche (récepteur 1)', 'Droite (récepteur 2)'];
  const lame = etatG?.position && etatD?.position ? { gauche: etatG.position, droite: etatD.position } : null;
  const surface = projet.surfaces.find((s) => s.id === terrain.lame.surfaceId);
  const triangles = surface ? trianglesDeSurface(surface.id) : [];
  const raison = (!surface && 'Choisis la surface à suivre')
    || (triangles.length === 0 && 'Ce levé n\'a pas encore de triangles')
    || raisonRecepteurLame(etatG, nomG)
    || raisonRecepteurLame(etatD, nomD);
  if (raison) return { raison, guidage: null, coins: lame };
  // 0.151.0 : axe G – D à « axe » m de la lame, coupe Arr – Av au milieu (Bull : perpendiculaire à
  // la lame ; Grader : sens de marche, perpendiculaire à la lame à l'arrêt).
  const sens = sensAvantLame(lame);
  if (!sens) return { raison: 'les deux récepteurs sont au même endroit', guidage: null, coins: lame };
  const points = pointsGuidageLame(lame.gauche, lame.droite, sens, reglagesOutilLame());
  return { ...guidageDesPoints(points, triangles, { gauche: points.gauche, droite: points.droite }, sens), penteEngin: penteDeLEngin(), exageration: terrain.lame.exagerationCoupe };
}

/**
 * Pente de l'engin (0.171.0) : celle du 1er GNSS (1 GNSS : le seul ; 2 GNSS : « la pente du 1er », demande du 09.11),
 * en % vers l'avant (+ = nez en l'air), ou null (pas de cap ou d'inclinaison prête).
 */
function penteDeLEngin() {
  const e = etatRecepteur;
  if (!e?.connecte || !e.inclinaisonPrete || e.cap == null) return null;
  return penteEngin({ cap: e.cap, inclinaison: e.inclinaison ?? 0, directionInclinaison: e.directionInclinaison ?? 0 });
}

/**
 * Outil à 1 GNSS (0.142.0) : râteau ou Bull à 1 récepteur. Les bouts gauche / droit (sur l'axe G – D)
 * jouent le rôle des 2 GNSS du Bull ; mêmes écarts, dévers et coupes. Voir topo/outil.js.
 */
function calculerOutilUnGnss() {
  const etat = etatRecepteur;
  const machine = terrain.lame.machine === 'rateau' ? 'rateau' : 'bull';
  const dims = reglagesOutilLame();
  const surface = projet.surfaces.find((s) => s.id === terrain.lame.surfaceId);
  const triangles = surface ? trianglesDeSurface(surface.id) : [];
  const penche = (etat?.inclinaison ?? 0) > 0.2;
  const raison = (!surface && 'Choisis la surface à suivre')
    || (triangles.length === 0 && 'Ce levé n\'a pas encore de triangles')
    || raisonRecepteurLame(etat, 'GNSS')
    || (!etat.inclinaisonPrete && 'GNSS : inclinaison pas prête (le cap et la pente de l\'outil en dépendent)')
    || (etat.cap == null && 'GNSS : pas de cap reçu')
    || (penche && etat.directionInclinaison == null && 'GNSS : direction de l\'inclinaison pas reçue (mets Topo Android à jour)')
    || (!(dims.gauche + dims.droite > 0.1) && `Tape les distances de l'outil (⚙ : gauche, droite${machine === 'rateau' ? ', avant, arrière' : ''})`);
  if (raison) return { raison, guidage: null, coins: null, unGnss: true };
  const points = pointsOutil(etat.position, { cap: etat.cap, inclinaison: etat.inclinaison ?? 0, directionInclinaison: etat.directionInclinaison ?? 0 }, dims);
  // Bull à 1 GNSS : lame vue de côté = un seul point (le milieu), avant = perpendiculaire à la lame.
  const sensLame = machine === 'bull' ? avantDeLaLame(points.gauche, points.droite) : null;
  const resultat = guidageDesPoints(points, triangles, { gauche: points.gauche, droite: points.droite, contour: machine === 'rateau' ? points.coins : null }, sensLame);
  if (resultat.guidage) {
    // Écart au centre de l'outil (même formule qu'un coin : altitude de la surface − altitude du point).
    const surfaceBase = chercheurLame.chercher(points.centre.est, points.centre.nord);
    const surfaceCentre = surfaceBase == null ? null : surfaceBase + deltaSurface;
    resultat.guidage.centre = { ecart: surfaceCentre == null ? null : surfaceCentre - points.centre.altitude };
  }
  return { ...resultat, unGnss: true, penteEngin: penteDeLEngin(), exageration: terrain.lame.exagerationCoupe };
}

/**
 * Réglages de l'outil de la machine choisie (m) : gauche, droite (outil à 1 GNSS), avant, arrière
 * (longueur de la coupe Arr – Av depuis le GNSS) et axe (place de l'axe G – D, + devant ; râteau :
 * mi-longueur s'il n'est pas tapé).
 */
function reglagesOutilLame() {
  const machine = ['bull', 'rateau'].includes(terrain.lame.machine) ? terrain.lame.machine : 'grader';
  const r = terrain.lame.outils[machine] ?? {};
  const nombre = (v, defaut) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : defaut);
  return {
    gauche: nombre(r.gauche, 0),
    droite: nombre(r.droite, 0),
    avant: nombre(r.avant, 0),
    arriere: nombre(r.arriere, 0),
    axe: machine === 'rateau' ? (r.axe == null ? null : nombre(r.axe, null)) : nombre(r.axe, 0),
  };
}

/**
 * Écarts et coupes des 4 points guidés (0.151.0) : gauche, droite (axe G – D), arriere, avant
 * (axe Arr – Av). coins : ce qui est montré sur le plan.
 */
function guidageDesPoints(points, triangles, coins, sensLame = null) {
  if (chercheurLame.triangles !== triangles) chercheurLame = { triangles, chercher: chercheurAltitude(triangles) };
  const tolerances = terrain.lame.tolerances;
  // Delta Z de la surface (0.152.0) : la surface suivie est décalée ; la surface de base reste sur les coupes.
  const delta = deltaSurface;
  const altitudeSurface = delta ? (est, nord) => {
    const z = chercheurLame.chercher(est, nord);
    return z == null ? null : z + delta;
  } : chercheurLame.chercher;
  const guidage = guidageLame({ gauche: points.gauche, droite: points.droite, altitudeSurface, tolerances });
  if (guidage.erreur) return { raison: guidage.erreur, guidage: null, coins };
  // Coupes : l'outil + 1 m à gauche / droite et 2 m devant / derrière au départ (0.152.0).
  // 0.190.0 : les boutons − / + de la coupe multiplient les marges (la coupe est plus ou moins large autour de l'outil).
  const facteurMarges = terrain.lame.zoomMarges ?? 1;
  const marges = Object.fromEntries(Object.entries(terrain.lame.marges).map(([cle, valeur]) => [cle, Math.max(valeur, 0.5) * facteurMarges]));
  const coupe = avecIfc(coupeDecalee(coupeEntre(triangles, points.gauche, points.droite, [marges.gauche, marges.droite]), delta));
  let long;
  let coupeLong;
  if (sensLame) {
    // Lame (Grader, Bull, 0.153.1) : vue de côté, un seul point = le milieu du bas de la lame ; le
    // terrain de « derrière » m derrière à « devant » m devant ; l'écart au milieu seulement.
    const { milieu, arriere, avant } = coupeMilieuLame(points.gauche, points.droite, sensLame, marges.derriere, marges.devant);
    const surfaceMilieu = altitudeSurface(milieu.est, milieu.nord);
    const ecart = surfaceMilieu == null ? null : surfaceMilieu - milieu.altitude;
    long = { milieu: { ecart, classe: classeEcartLame(ecart, tolerances) } };
    const brute = coupeEntre(triangles, arriere, avant, 0);
    coupeLong = brute ? avecIfc(coupeDecalee({ ...brute, centre: { distance: marges.derriere, altitude: milieu.altitude } }, delta)) : null;
  } else {
    // Râteau : Arr – Av comme G – D, l'arrière à gauche ; le « dévers » est la pente vers l'avant.
    const calcul = guidageLame({ gauche: points.arriere, droite: points.avant, altitudeSurface, tolerances });
    long = calcul.erreur ? null : calcul;
    coupeLong = calcul.erreur ? null : avecIfc(coupeDecalee(coupeEntre(triangles, points.arriere, points.avant, [marges.derriere, marges.devant]), delta));
  }
  // Lignes suivies (0.154.0) : écart en plan du bout choisi à la ligne, sur l'axe G – D, et place du
  // croisement sur la coupe G – D (distance depuis le début de la coupe).
  const lignes = [...lignesGuidage.liste].sort((a, b) => a.place - b.place).map((l) => {
    const bout = l.bout === 'gauche' ? points.gauche : points.droite;
    const ecart = ecartAUneLigne(bout, points.gauche, points.droite, l.sommets);
    return {
      nom: `L${l.place + 1}`,
      slot: l.place,
      bout: l.bout,
      ecart,
      classe: ecart == null ? null : classeEcartLame(ecart, tolerances),
      surCoupe: ecart == null ? null : marges.gauche + (l.bout === 'gauche' ? 0 : guidage.largeur) + ecart,
    };
  });
  return {
    raison: null,
    guidage,
    long,
    lignes,
    coupe,
    coupeLong,
    coins,
    bords: bordsDeLaLame(points.gauche, points.droite, triangles),
    toleranceVert: tolerances.vert,
  };
}

/** Coupe du Guidage avec la surface décalée de "delta" (m) ; la surface de base gardée à part. */
/** Coupe du Guidage avec les maquettes IFC affichées qu'elle traverse (0.262.0) : coupe.ifc. */
function avecIfc(coupe) {
  if (!coupe?.debut || !(projet.plansDxf ?? []).some(estPlanIfc)) return coupe;
  return { ...coupe, ifc: objetsIfcSurCoupe(projet.plansDxf, coupe.debut, coupe.fin) };
}

function coupeDecalee(coupe, delta) {
  if (!coupe || !delta) return coupe;
  return { ...coupe, morceauxBase: coupe.morceaux, morceaux: decalerProfil(coupe.morceaux, delta), delta };
}

/**
 * Sens « vers l'avant » d'une lame à 2 GNSS : Bull = perpendiculaire à la lame ; Grader = sens de
 * marche (dernières positions du milieu), perpendiculaire à la lame à l'arrêt.
 */
function sensAvantLame(lame) {
  const milieu = pointDeProfil(lame.gauche, lame.droite, 'milieu');
  const maintenant = performance.now();
  historiqueLame.push({ est: milieu.est, nord: milieu.nord, temps: maintenant });
  while (historiqueLame.length > 0 && maintenant - historiqueLame[0].temps > 10_000) historiqueLame.shift();
  const azimut = directionDeMarche(historiqueLame, { distanceMin: 1, dureeMax: 5000 });
  return sensCoupeLame(terrain.lame.machine, lame.gauche, lame.droite, azimut);
}

/** Écran Lame et lame sur le plan, avec les derniers états des 2 récepteurs. */
function montrerLame() {
  const lame = calculerLame();
  derniereLame = lame;
  if (lame) ecranLeve.mettreAJourLame(lame);
  const surPlan = lame?.coins && ongletContexte === 'terrain'
    ? { ...lame.coins, classeGauche: lame.guidage?.gauche.classe ?? null, classeDroite: lame.guidage?.droite.classe ?? null }
    : null;
  plan.afficherLame(surPlan);
}

let derniereLame = null; // dernier calcul du guidage (pour le bip-bip)

/**
 * Bip-bip de hauteur (0.107.0, voir topo/bip.js) : Implanter Altitude ou Surface (tolérance 2 cm,
 * comme le vert de l'écart) et Guidage (le coin de lame le plus loin, tolérance « vert » de la lame).
 * Silence ailleurs, ou si le bip est coupé (bouton 🔔 / 🔕).
 */
function mettreAJourBip(controle) {
  let rythme = null;
  if (terrain.bip !== false && ongletContexte === 'terrain') {
    if (terrain.mode === 'controler' && ['surface', 'altitude'].includes(terrain.implantation)) rythme = rythmeBip(controle?.ecart ?? null, 0.02);
    else if (terrain.mode === 'lame' && derniereLame?.guidage) {
      const { gauche, droite } = derniereLame.guidage;
      const ecarts = [gauche?.ecart, droite?.ecart].filter((e) => e != null && Number.isFinite(e));
      const plusLoin = ecarts.sort((a, b) => Math.abs(b) - Math.abs(a))[0] ?? null;
      rythme = rythmeBip(plusLoin, terrain.lame.tolerances.vert);
    }
  }
  piloterBip(rythme);
}

/** Vrai pendant l'autocontrôle (Terrain › Contrôle). */
function enAutocontrole() {
  return Boolean(ecranLeve) && terrain.mode === 'autocontrole';
}

/**
 * Ajoute des points à la liste des points de contrôle (sans nom en double) : message, puis
 * { erreur } si certains n'ont pas été ajoutés, sinon null.
 */
function ajouterAuxPointsControle(points) {
  const { ajoutes, deja, sansNom } = ajouterPointsControle(projet.pointsControle, points, nouvelIdentifiant);
  if (ajoutes > 0) {
    afficherMessage(`${ajoutes} point(s) de contrôle ajouté(s)`);
    modifie();
  }
  const refus = [deja.length > 0 ? `déjà dans la liste : ${deja.slice(0, 5).join(', ')}${deja.length > 5 ? '…' : ''}` : '', sansNom > 0 ? `${sansNom} point(s) sans nom` : ''].filter(Boolean);
  return refus.length > 0 ? { erreur: `Pas ajouté(s) : ${refus.join(' ; ')}` } : null;
}

/**
 * Noms en double à l'import (0.219.0) : fenêtre « Ignorer / Renommer / Importer quand même » s'il y en a.
 * Renvoie { points (à importer), mode ('ignorer', 'renommer', 'garder' ou null si on annule), renommes }.
 */
async function choisirTraitementDoublons(existants, points, nomFichier) {
  const doubles = nomsEnDouble(existants, points);
  if (doubles.length === 0) return { points, mode: 'garder', renommes: [] };
  const liste = `${doubles.slice(0, 5).join(', ')}${doubles.length > 5 ? '…' : ''}`;
  const choix = await demanderChoix({
    titre: `${doubles.length} nom(s) en double (dans « ${nomFichier} » ou déjà dans le projet)`,
    texte: `Noms : ${liste}. Les autres points sont importés dans tous les cas.`,
    boutons: [
      { cle: 'ignorer', texte: 'Ignorer les doublons', detail: 'Le premier point de chaque nom est gardé', principal: true },
      { cle: 'renommer', texte: 'Renommer', detail: 'Ajoute -2, -3… au nom des doublons' },
      { cle: 'garder', texte: 'Importer quand même', detail: 'Plusieurs points peuvent avoir le même nom' },
      { cle: 'annuler', texte: 'Annuler l\'import' },
    ],
  });
  if (!choix || choix === 'annuler') return { points, mode: null, renommes: [] };
  if (choix === 'ignorer') return { points: sansDoublons(existants, points), mode: 'ignorer', renommes: [] };
  if (choix === 'renommer') {
    const { points: renommes, renommes: liste2 } = renommerDoublons(existants, points);
    return { points: renommes, mode: 'renommer', renommes: liste2 };
  }
  return { points, mode: 'garder', renommes: [] };
}

/**
 * Fichier de points (CSV, TXT) ajouté aux points de contrôle (Projet › Import › « Points de contrôle »,
 * ou Terrain › Contrôle › ⚙). Renvoie { erreur } ou null.
 */
async function importerPointsControle(fichier) {
  try {
    const { points: lus, erreurs } = lirePoints(await fichier.text());
    // 0.208.0 : le reste du fichier est bien importé même si certains noms existent déjà ; le résumé le dit.
    // 0.219.0 : noms déjà pris : on demande (ignorer / renommer / importer quand même).
    const existants = projet.pointsControle.map((p) => p.nom);
    const { points, mode, renommes } = await choisirTraitementDoublons(existants, lus, fichier.name);
    if (mode === null) return { info: '', erreur: '' };
    const { ajoutes, deja, sansNom } = ajouterPointsControle(projet.pointsControle, points, nouvelIdentifiant, { garderDoublons: mode === 'garder' });
    if (ajoutes > 0) modifie();
    const morceaux = [`${ajoutes} ${ajoutes > 1 ? 'points ajoutés' : 'point ajouté'}`];
    if (renommes.length > 0) morceaux.push(`${renommes.length} renommé(s) : ${renommes.slice(0, 5).map((r) => `${r.avant} → ${r.apres}`).join(', ')}${renommes.length > 5 ? '…' : ''}`);
    if (deja.length > 0) morceaux.push(`${deja.length} déjà dans la liste, non ajouté(s) : ${deja.slice(0, 10).join(', ')}${deja.length > 10 ? '…' : ''}`);
    if (sansNom > 0) morceaux.push(`${sansNom} sans nom, non ajouté(s)`);
    if (erreurs.length > 0) morceaux.push(`${erreurs.length} ligne(s) illisible(s) : ${erreurs.slice(0, 5).map((e) => `ligne ${e.ligne}`).join(', ')}${erreurs.length > 5 ? '…' : ''}`);
    const alerte = deja.length > 0 || sansNom > 0 || erreurs.length > 0;
    return { info: morceaux.join(' ; '), erreur: alerte ? morceaux.join(' ; ') : '' };
  } catch (erreur) {
    return { info: '', erreur: `impossible de lire « ${fichier.name} » : ${erreur.message}` };
  }
}

/** Nom de cet appareil (partage Drive), noté dans chaque contrôle ; '' s'il n'est pas donné. */
function nomDeLAppareil() {
  return partage?.appareil()?.nom ?? '';
}

/**
 * Journal de l'appareil (0.119.0, recap des contrôles, voir recap/journal.js) : note ce qui vient
 * d'être fait dans le projet ouvert (ouverture, point levé, implantation, contrôle).
 */
function noterJournal(evenement) {
  const journal = lireJournal(appareilDuJournal());
  noter(journal, { id: projet.id, nom: titreProjet(projet) }, evenement);
  ecrireJournal(journal);
}

/** Vrai si cet appareil a fait un contrôle de ce projet aujourd'hui, dans la durée du projet. */
function controleRecentIci() {
  return aUnControleRecent(projet.controles, nomDeLAppareil(), new Date(), delaiControleMs(projet));
}

/**
 * « Enregistrer le contrôle » : position vérifiée par l'appli Android (RTK fixe, inclinaison prête),
 * écarts avec le point connu, couleur selon les tolérances du projet ; puis retour à la liste.
 */
function enregistrerControle() {
  const point = autocontrole.cible;
  if (!point) return;
  const reponse = prendrePointRecepteur();
  if (!reponse.ok) {
    refuser(`Contrôle refusé : ${reponse.raison}`);
    return;
  }
  const { est, nord, altitude, ...gnss } = reponse.point;
  const mesure = { est, nord, altitude };
  const ecarts = ecartsControle(point, mesure);
  const resultat = resultatControle(ecarts, projet.tolerancesControle);
  projet.controles.push({
    id: nouvelIdentifiant(),
    type: 'mesure',
    pointId: point.id,
    nom: point.nom,
    connu: { est: point.est, nord: point.nord, altitude: point.altitude ?? null },
    mesure,
    ecarts,
    resultat,
    gnss,
    appareil: nomDeLAppareil(),
    remarque: '',
    le: new Date().toISOString(),
  });
  noterJournal({ type: 'controle', controle: projet.controles.at(-1) });
  if (resultat.global === 'rouge') {
    vibrer([80, 80, 80]);
    sonRefus();
  } else {
    vibrer(60);
    sonValidation();
  }
  const mots = { vert: 'OK', orange: 'limite', rouge: 'HORS TOLÉRANCE' };
  const hauteur = ecarts.hauteur != null ? ` · haut. ${formaterNombre(ecarts.hauteur)} m` : '';
  const detail = `${point.nom} : plan ${formaterNombre(ecarts.plan)} m${hauteur}`;
  afficherMessage(`${point.nom} : ${mots[resultat.global]} (plan ${formaterNombre(ecarts.plan)} m${hauteur})`, 5000);
  autocontrole.cible = null;
  modifie();
  // Orange : avertissement ; rouge : contacter le géomètre (demande du 26.10.2026). Un OK pour fermer.
  if (resultat.global === 'orange') {
    demanderChoix({ titre: '⚠ Contrôle à la limite', texte: `${detail}. Écart entre les deux tolérances : avertissement.`, boutons: [{ cle: 'ok', texte: 'OK', principal: true }] });
  } else if (resultat.global === 'rouge') {
    demanderChoix({ titre: 'Hors tolérance', texte: `${detail}. Contacte le géomètre.`, boutons: [{ cle: 'ok', texte: 'OK', principal: true }] });
  }
}

/**
 * Rappel du contrôle, à la connexion du RX2 (ou à l'ouverture d'un projet, RX2 déjà connecté) :
 * s'il n'y a pas eu de contrôle réussi aujourd'hui, ou depuis 4 h (voir topo/controle.js).
 * « Oui » ouvre Terrain › Contrôle ; « Non » note le refus dans le projet (CSV, PDF, Drive).
 */
let rappelEnCours = false;
let dernierRappel = 0; // date du dernier rappel montré (ms)
// 0.233 (13.11) : à l'ouverture d'un projet ou à la connexion du récepteur, on attend 10 s avant de proposer le contrôle
// (le temps que le RTK se fixe) ; si entre-temps le récepteur est déconnecté ou un autre projet ouvert, rien n'est proposé.
const ATTENTE_RAPPEL_CONTROLE_MS = 10_000;
let minuterieRappel = null;
function proposerControleApresDelai() {
  clearTimeout(minuterieRappel);
  const projetAttendu = projet;
  minuterieRappel = setTimeout(() => {
    minuterieRappel = null;
    if (projet === projetAttendu && etatRecepteur?.connecte) proposerControle();
  }, ATTENTE_RAPPEL_CONTROLE_MS);
}
// 0.539.0 (n° 203) : le bandeau « Aucun contrôle réussi aujourd'hui » (projet sans point de contrôle) seulement à
// l'ouverture d'un levé, et jamais pendant un outil du crayon (il cachait le résultat de « Relier »).
const DUREE_RAPPEL_A_L_OUVERTURE_MS = 20_000;
async function proposerControle({ bandeauSeul = false } = {}) {
  if (!ecranLeve || rappelEnCours || !controleNecessaire(projet.controles, new Date(), delaiControleMs(projet), nomDeLAppareil())) return;
  if (outilDuPlanEnCours()) return;
  if (bandeauSeul && projet.pointsControle.length > 0) return;
  rappelEnCours = true;
  dernierRappel = Date.now();
  const projetDuRappel = projet;
  const aujourdHui = projet.controles.some((c) => estControleReussi(c) && new Date(c.le).toDateString() === new Date().toDateString());
  const texte = aujourdHui ? `Dernier contrôle réussi il y a plus de ${Number((delaiControleMs(projet) / 3600000).toFixed(2))} h.` : 'Aucun contrôle réussi aujourd\'hui.';
  // Pas de point de contrôle dans le projet : un simple bandeau (0.114.0, avant une fenêtre qui
  // bloquait l'écran) ; rien n'est noté (demande du 26.10.2026).
  if (projet.pointsControle.length === 0) {
    // 0.239.0 : seulement dans Lever (ou Contrôle), en haut du plan : plus sur le menu, Importer, Exporter…
    const mode = document.body.dataset.modeTerrain;
    const aLOuverture = Date.now() - leveOuvertLe < DUREE_RAPPEL_A_L_OUVERTURE_MS;
    if (document.body.dataset.onglet === 'terrain' && ((mode === 'lever' && aLOuverture) || mode === 'autocontrole')) {
      afficherMessage(`${texte} Aucun point de contrôle dans ce projet.`, 6000);
    }
    rappelEnCours = false;
    return;
  }
  const choix = await demanderChoix({
    titre: 'Faire le contrôle ?',
    texte,
    boutons: [
      { cle: 'oui', texte: 'Oui, faire le contrôle', principal: true },
      { cle: 'non', texte: 'Non', detail: '⚠ le géomètre sera averti' },
    ],
  });
  rappelEnCours = false;
  if (projet !== projetDuRappel) return; // un autre projet a été ouvert entre-temps
  if (choix === 'oui') {
    terrain.mode = 'autocontrole';
    retenirReglagesTerrain();
    afficherOnglet('terrain');
    recalculer();
    return;
  }
  projet.controles.push({ id: nouvelIdentifiant(), type: 'refus', appareil: nomDeLAppareil(), le: new Date().toISOString() });
  noterJournal({ type: 'controle', controle: projet.controles.at(-1) });
  afficherMessage('Refus enregistré : le géomètre sera au courant', 5000);
  modifie();
}

/** Terrain › Contrôle : toucher un point de contrôle sur le plan le choisit (comme dans la liste). */
function toucherPourControle(position, tolerance) {
  const trouve = accrocher('point', position, tolerance, { lignes: [], cercles: [], points: projet.pointsControle });
  const point = trouve && projet.pointsControle.find((p) => p.nom === trouve.nom);
  if (!point) {
    afficherMessage('Aucun point de contrôle sous le doigt', 3000);
    return;
  }
  if (!recepteurDisponible()) {
    fichePointControle(point);
    return;
  }
  autocontrole.cible = { ...point };
  // 0.188.0 : déjà en guidage, on change de point en gardant le zoom (le cadrage ne se fait qu'au début du guidage).
  const dejaEnGuidage = document.body.classList.contains('vue-implantation');
  montrerImplantation();
  if (!dejaEnGuidage) requestAnimationFrame(cadrerSurImplantation);
}

/** Données de l'écran Terrain › Contrôle (voir leve/controle-ecran.js). */
function donneesAutocontrole() {
  const controles = projet.controles;
  const dates = controles.filter(estControleReussi).map((c) => c.le).sort();
  return {
    points: projet.pointsControle.map((p) => {
      const dernier = [...controles].reverse().find((c) => c.type === 'mesure' && c.pointId === p.id);
      const nbPhotos = (projet.photosControle ?? []).filter((ph) => ph.pointId === p.id).length;
      return { ...p, nbPhotos, dernier: dernier ? { global: dernier.resultat.global, le: dernier.le } : null };
    }),
    cible: autocontrole.cible,
    tolerances: projet.tolerancesControle,
    controles: [...controles].sort((a, b) => (a.le < b.le ? 1 : -1)).slice(0, 30),
    nbControles: controles.length,
    necessaire: controleNecessaire(controles, new Date(), delaiControleMs(projet), nomDeLAppareil()),
    delaiHeures: delaiControleMs(projet) / 3600000,
    dernierReussi: dates.at(-1) ?? null,
  };
}

/** Vrai pendant l'implantation d'un talus (Terrain › Implanter › Talus). */
function enTalus() {
  return Boolean(ecranLeve) && terrain.mode === 'controler' && terrain.implantation === 'talus';
}

/**
 * Nouvelle ligne à implanter (dans le sens des sommets, sans décalage). 0.384.0 (demande du 01.12) : segment par segment
 * au départ (le segment touché, sinon le 1er) ; « Toute » reste au choix. Talus et Réseaux : toute la ligne (parSegment false).
 */
function nouvelleLigneAImplanter(nom, sommets, segmentTouche, { parSegment = true } = {}) {
  const segment = parSegment && sommets.length > 2 ? Math.max(0, Math.min(sommets.length - 2, segmentTouche ?? 0)) : null;
  return { nom, sommets, segmentTouche, segment, inverse: false, decalage: 0, altitudes: { debut: null, fin: null } };
}

/** Sommets de la ligne à implanter : toute la ligne ou le segment choisi, dans le sens choisi. */
function sommetsDeLaLigne() {
  const { sommets, segment, inverse } = implanter.ligne;
  return sommetsChoisis(sommets, { segment, inverse });
}

/**
 * Implantation d'une ligne, à chaque état du récepteur : décalage par rapport à la ligne (ou à sa
 * parallèle), position le long, altitude. Gris si la position n'est pas fiable.
 */
function calculerImplantationLigne(etat, orientation = null) {
  const ligne = implanter.ligne;
  if (!ligne) return null;
  const position = etat.connecte && etat.recu ? etat.position : null;
  if (!position) return { message: etat.connecte ? 'En attente de la position…' : 'Récepteur non connecté' };
  const g = guidageLigne(position, sommetsDeLaLigne(), { decalageVoulu: ligne.decalage, altitudes: altitudesDesBouts() });
  if (!g) return { message: 'Ligne sans longueur' };
  const fiable = Boolean(etat.autorise);
  const ecartAltitude = fiable && g.altitude != null ? ecartSurface(g.altitude, position.altitude) : null;
  return {
    ligne: g,
    classe: fiable ? classeDistance(Math.abs(g.ecart)) : 'pas-fiable',
    // Gauche / droite (0.118.0) : vert / orange / rouge selon la tolérance en plan du Contrôle.
    classeLaterale: fiable ? classeTolerance(g.ecart, projet.tolerancesControle?.plan ?? TOLERANCES_PAR_DEFAUT.plan) : 'pas-fiable',
    // Début / fin (0.118.1) : même tolérance, sur l'écart au bout le plus proche (vert = arrivé au bout).
    // 0.118.3 : gris (« loin ») à plus de 1 m des deux bouts, pour ne pas être rouge tout le temps.
    classeBout: !fiable ? 'pas-fiable' : ecartAuBout(g.abscisse, g.longueur) > 1 ? 'loin' : classeTolerance(ecartAuBout(g.abscisse, g.longueur), projet.tolerancesControle?.plan ?? TOLERANCES_PAR_DEFAUT.plan),
    ecartAltitude,
    classeAltitude: ecartAltitude == null ? null : classeEcart(ecartAltitude),
    // 0.123 : de combien de degrés se tourner pour être dans l'axe de la ligne (+ = vers la droite) ; null sans cap.
    virage: virageVersLigne(orientation?.azimut ?? null, sommetsDeLaLigne(), g.segment),
    // 0.236.0 : réseau implanté : profil en long, seulement à moins de 1 m de la ligne (G / D).
    // 0.249.0 : toute ligne (pas seulement un réseau) : profil en long à moins de 1 m, avec la case « Cana » pour les réseaux qui la croisent.
    profilReseau: Math.abs(g.ecart) < 1 ? (ligne.reseauId ? profilEnLongDuReseau(position) : profilEnLongDeLaLigne(position)) : null,
    positionProfil: (dernierePositionProfil = position),
    message: null,
  };
}

/**
 * Profil en long (SVG) d'une ligne à implanter (0.249.0, demande du 16.11) : le terrain de la surface choisie, la ligne (son altitude
 * le long d'elle, sa pente) et la canne, ±20 m autour d'elle. Case « Cana » : les réseaux qui croisent la ligne en plus.
 * null sans altitudes sur la ligne (ni tapées au début et à la fin, ni dans le plan 3D) ou sans altitude de la canne.
 */
function profilEnLongDeLaLigne(position, grand = null) {
  const ligne = implanter.ligne;
  const sommets = sommetsDeLaLigne();
  if (!ligne || sommets.length < 2 || position.altitude == null) return null;
  const altitudes = altitudesDesBouts();
  const avecZ = [];
  let cumul = 0;
  for (let i = 0; i < sommets.length; i++) {
    if (i > 0) cumul += Math.hypot(sommets[i].est - sommets[i - 1].est, sommets[i].nord - sommets[i - 1].nord);
    const fe = altitudeSurLigne(cumul, sommets, altitudes);
    if (fe == null) return null;
    avecZ.push({ est: sommets[i].est, nord: sommets[i].nord, fe });
  }
  const pseudo = { id: '__ligne', type: '', nom: ligne.nom, diametre: 0.03, sommets: avecZ, tranchee: null };
  // Terrain le long de la ligne : recalculé seulement si la surface ou la ligne changent.
  const cle = `${terrain.surfaceId ?? ''}|${ligne.decalage ?? 0}|${ligne.inverse ? 1 : 0}|${avecZ.length}|${avecZ[0].est}`;
  if (ligne.terrainProfilCle !== cle) {
    ligne.terrainProfilCle = cle;
    ligne.terrainProfil = [];
    const triangles = terrain.surfaceId ? trianglesDeSurface(terrain.surfaceId) : [];
    let cumulTerrain = 0;
    for (let i = 0; i + 1 < avecZ.length; i++) {
      const [a, b] = [avecZ[i], avecZ[i + 1]];
      if (triangles.length > 0) for (const m of profilSurface(triangles, a, b)) ligne.terrainProfil.push(m.map((p) => ({ d: cumulTerrain + p.distance, z: p.altitude })));
      cumulTerrain += Math.hypot(b.est - a.est, b.nord - a.nord);
    }
  }
  const sur = positionSurLigne(position, avecZ);
  if (!sur) return null;
  const d = Math.min(Math.max(sur.abscisse, 0), sur.longueur);
  const demi = 20;
  const d0 = Math.min(Math.max(d - demi, 0), Math.max(sur.longueur - 2 * demi, 0));
  const fenetre = sur.longueur <= 2 * demi ? null : { d0, d1: d0 + 2 * demi };
  const croisements = terrain.cana && aAcces('intermediaire') ? croisementsSurAxe([...tousLesReseaux(), pseudo], '__ligne') : [];
  const commun = { reseau: pseudo, terrain: ligne.terrainProfil, croisements, ifc: ifcLeLongDeLaLigne(ligne, avecZ), position: { d, fe: position.altitude } };
  // 0.527.0 (n° 193) : en grand, toute la ligne ; { svg, exageration, d, z, zLigne } pour la fenêtre.
  if (grand) return { ...svgCoupeAxe({ ...commun, ...grand }), d, z: position.altitude, zLigne: altitudeSurLigne(d, sommets, altitudes) };
  return svgCoupeAxe({ ...commun, fenetre, hauteur: 170 }).svg;
}

/**
 * Maquettes IFC coupées le long de la ligne implantée (0.262.0), gardées sur la ligne et refaites seulement si la ligne ou ce qui est
 * affiché des maquettes change (le profil en long se redessine 5 fois par seconde).
 */
function ifcLeLongDeLaLigne(ligne, sommets) {
  const cle = `${signatureIfc(projet.plansDxf)}|${sommets.map((p) => `${p.est},${p.nord}`).join(';')}`;
  if (ligne.ifcProfilCle !== cle) {
    ligne.ifcProfilCle = cle;
    ligne.ifcProfil = objetsIfcLeLong(projet.plansDxf, sommets);
  }
  return ligne.ifcProfil;
}

/** Profil en long (SVG) du réseau en cours d'implantation, avec la canne (altitude mesurée) : ±20 m autour d'elle. */
function profilEnLongDuReseau(position, grand = null) {
  const ligne = implanter.ligne;
  const reseau = tousLesReseaux().find((r) => r.id === ligne.reseauId);
  if (!reseau || position.altitude == null) return null;
  // Le terrain le long du réseau est calculé une fois (la surface ne change pas pendant l'implantation).
  if (!ligne.terrainProfil) {
    ligne.terrainProfil = [];
    let cumul = 0;
    for (let i = 0; i + 1 < reseau.sommets.length; i++) {
      const [a, b] = [reseau.sommets[i], reseau.sommets[i + 1]];
      if (reseau.surfaceId) for (const m of profilSurface(trianglesDeSurface(reseau.surfaceId), a, b)) ligne.terrainProfil.push(m.map((p) => ({ d: cumul + p.distance, z: p.altitude })));
      cumul += Math.hypot(b.est - a.est, b.nord - a.nord);
    }
  }
  const sur = positionSurLigne(position, reseau.sommets);
  if (!sur) return null;
  const d = Math.min(Math.max(sur.abscisse, 0), sur.longueur);
  const demi = 20;
  const fenetre = sur.longueur <= 2 * demi ? null : { d0: Math.min(Math.max(d - demi, 0), sur.longueur - 2 * demi), d1: Math.min(Math.max(d - demi, 0), sur.longueur - 2 * demi) + 2 * demi };
  const commun = { reseau, terrain: ligne.terrainProfil, ifc: ifcLeLongDeLaLigne(ligne, reseau.sommets), position: { d, fe: position.altitude } };
  if (grand) return { ...svgCoupeAxe({ ...commun, ...grand }), d, z: position.altitude, zLigne: null };
  return svgCoupeAxe({ ...commun, fenetre, hauteur: 170 }).svg;
}

/**
 * 0.527.0 (n° 193, dès Base) : le profil en long d'Implanter › Ligne en grand (toute la ligne), pour la fenêtre
 * `leve/profil-grand.js`. options : { largeur, hauteur, exageration }. null sans position ou sans altitudes.
 */
function profilEnLongEnGrand(options) {
  const ligne = implanter.ligne;
  const position = dernierePositionProfil;
  if (!ligne || !position) return null;
  const dessin = ligne.reseauId ? profilEnLongDuReseau(position, options) : profilEnLongDeLaLigne(position, options);
  return dessin ? { ...dessin, titre: ligne.nom || 'Ligne' } : null;
}
let dernierePositionProfil = null; // dernière position de la canne qui a servi au petit profil
// Toucher le petit profil du bas (il est redessiné 5 fois par seconde : on écoute sa zone, pas le dessin).
document.addEventListener('click', (evenement) => {
  if (evenement.target.closest?.('[data-vivant="profil-reseau"]') && implanter.ligne) ouvrirProfilGrand({ dessiner: profilEnLongEnGrand });
});

/**
 * Angle à tourner (degrés, + = vers la droite, de -180 à 180) pour que le devant du GNSS soit dans
 * l'axe du segment de la ligne (dans le sens de l'implantation). null si le cap est inconnu.
 */
function virageVersLigne(azimut, sommets, segment) {
  const a = sommets[segment];
  const b = sommets[segment + 1];
  if (azimut == null || !a || !b) return null;
  const axe = (Math.atan2(b.est - a.est, b.nord - a.nord) * 180) / Math.PI;
  return ((((axe - azimut) % 360) + 540) % 360) - 180;
}

/** « Enregistrer l'implantation » sur une ligne : position mesurée, abscisse, décalage, écarts. */
function enregistrerImplantationLigne() {
  const ligne = implanter.ligne;
  if (!ligne) return;
  const reponse = prendrePointRecepteur();
  if (!reponse.ok) {
    refuser(`Implantation refusée : ${reponse.raison}`);
    return;
  }
  const { est, nord, altitude, ...gnss } = reponse.point;
  const mesure = { est, nord, altitude, gnss };
  const g = guidageLigne(mesure, sommetsDeLaLigne(), { decalageVoulu: ligne.decalage, altitudes: altitudesDesBouts() });
  const ecarts = ecartsImplantation(g.cible, mesure);
  projet.implantations.push({
    id: nouvelIdentifiant(),
    nom: `${ligne.nom} · ${formaterNombre(g.abscisse)}`,
    type: 'ligne',
    cible: g.cible,
    mesure,
    ecarts,
    ligne: { nom: ligne.nom, abscisse: g.abscisse, decalage: g.ecart },
    le: new Date().toISOString(),
  });
  noterJournal({ type: 'implantation', controleRecent: controleRecentIci() });
  vibrer(60);
  sonValidation();
  const cote = Math.abs(g.ecart) < 0.0005 ? 'sur la ligne' : `${formaterNombre(Math.abs(g.ecart))} m ${g.ecart > 0 ? 'à droite' : 'à gauche'}`;
  const hauteur = ecarts.dAltitude != null ? ` · dH ${formaterNombre(ecarts.dAltitude)} m` : '';
  afficherMessage(`Implanté à ${formaterNombre(g.abscisse)} m du début, ${cote}${hauteur}`, 4000);
  modifie();
}

// --- Implantation d'un talus (Terrain › Implanter › Talus ; calculs dans topo/talus.js) ---

/**
 * Nombre positif tapé (pente, longueur, m) : le nombre, ou null si le champ est vide.
 * Renvoie undefined (et prévient) s'il est illisible ou pas plus grand que 0.
 */
function lireNombrePositif(texte, quoi) {
  const nettoye = String(texte ?? '').trim().replace(',', '.');
  if (!nettoye) return null;
  const nombre = Number(nettoye);
  if (Number.isFinite(nombre) && nombre > 0) return nombre;
  alert(`${quoi} « ${texte} » illisible : écris un nombre plus grand que 0, ou laisse vide.`);
  return undefined;
}

/** Ligne et réglages du talus en cours, pour « Mes talus » (copies : rien n'est partagé). */
function copieDuTalus() {
  const { nom, sommets, segment, inverse, altitudes } = implanter.ligne;
  return {
    ligne: { nom, sommets: sommets.map((p) => ({ est: p.est, nord: p.nord, altitude: p.altitude ?? null, ...(p.nom ? { nom: p.nom } : {}) })), segment, inverse, altitudes: { ...altitudes } },
    reglages: { ...terrain.talus },
  };
}

/** Talus de « Mes talus » ouvert : ses changements (sens, segment, altitudes, réglages) y sont gardés. */
function garderTalusOuvert() {
  if (!enTalus() || !implanter.talusId || !implanter.ligne) return;
  const talus = projet.talus.find((t) => t.id === implanter.talusId);
  if (!talus) return;
  Object.assign(talus, copieDuTalus());
  enregistrerBientot();
}

// Recherche rapide de l'altitude d'une surface (voir chercheurAltitude), préparée une fois par surface calculée.
const chercheursAltitude = new WeakMap();
function altitudeDeSurface(id) {
  const triangles = id ? trianglesDeSurface(id) : [];
  if (triangles.length === 0) return null;
  if (!chercheursAltitude.has(triangles)) chercheursAltitude.set(triangles, chercheurAltitude(triangles));
  return chercheursAltitude.get(triangles);
}

/** Ce qu'il faut pour calculer le talus : sa ligne, l'altitude de la ligne et celle du terrain (ou null). */
function donneesTalus() {
  const sommets = sommetsDeLaLigne();
  const reglages = terrain.talus;
  return {
    sommets,
    reglages,
    altitudeLigne: sourceAltitudeLigne(sommets, altitudesDesBouts(), altitudeDeSurface(reglages.altitudeSurfaceId)),
    altitudeTerrain: altitudeDeSurface(reglages.terrainId),
  };
}

/** Talus en mots, pour le CSV et les messages : « 3/2 haut droite ». */
function texteTalus(reglages) {
  return `${textePente(reglages)} ${reglages.ligneEst} ${reglages.cote}`;
}

/**
 * Implantation d'un talus, à chaque état du récepteur : entrée en terre (s'éloigner / se
 * rapprocher de la ligne), monter / descendre par rapport au talus, profil en travers.
 */
function calculerImplantationTalus(etat) {
  if (!implanter.ligne) return null;
  const position = etat.connecte && etat.recu ? etat.position : null;
  if (!position) return { message: etat.connecte ? 'En attente de la position…' : 'Récepteur non connecté' };
  const { sommets, reglages, altitudeLigne, altitudeTerrain } = donneesTalus();
  const g = guidageTalus(position, sommets, reglages, { altitudeLigne, altitudeTerrain });
  if (g.message) return { message: g.message, talus: g };
  const fiable = Boolean(etat.autorise);
  const ecartAltitude = fiable && g.altitudeTalusCanne != null ? ecartSurface(g.altitudeTalusCanne, position.altitude) : null;
  // Profil du terrain en travers (de la ligne vers le talus), pour la coupe : surface, sinon rien.
  const debut = Math.min(0, g.distance) - 1;
  const fin = Math.max(g.distanceVoulue, g.distance, 0) + 1;
  const profil = [];
  if (altitudeTerrain) {
    const pas = (fin - debut) / 60;
    for (let d = debut; d <= fin + 1e-9; d += pas) {
      const altitude = altitudeTerrain(g.pied.est + g.direction.est * d, g.pied.nord + g.direction.nord * d);
      if (altitude != null) profil.push({ distance: d, altitude });
    }
  }
  return {
    talus: g,
    reglages,
    classe: fiable ? classeDistance(Math.abs(g.ecartDistance)) : 'pas-fiable',
    ecartAltitude,
    classeAltitude: ecartAltitude == null ? null : classeEcart(ecartAltitude),
    altitudeCanne: fiable ? position.altitude : null,
    profil,
    message: null,
  };
}

/** « Enregistrer l'implantation » d'un talus : l'entrée en terre (ou le bord du talus) et les écarts. */
function enregistrerImplantationTalus() {
  if (!implanter.ligne) return;
  const reponse = prendrePointRecepteur();
  if (!reponse.ok) {
    refuser(`Implantation refusée : ${reponse.raison}`);
    return;
  }
  const { est, nord, altitude, ...gnss } = reponse.point;
  const mesure = { est, nord, altitude, gnss };
  const { sommets, reglages, altitudeLigne, altitudeTerrain } = donneesTalus();
  const g = guidageTalus(mesure, sommets, reglages, { altitudeLigne, altitudeTerrain });
  if (g.message) {
    refuser(`Implantation refusée : ${g.message}`);
    return;
  }
  const ecarts = ecartsImplantation(g.cible, mesure);
  const nomTalus = projet.talus.find((t) => t.id === implanter.talusId)?.nom ?? implanter.ligne.nom;
  const sur = g.auBord ? 'bord du talus' : 'entrée en terre';
  const accord = g.auBord ? 'enregistré' : 'enregistrée';
  projet.implantations.push({
    id: nouvelIdentifiant(),
    nom: `${nomTalus} · ${sur} · ${formaterNombre(g.abscisse)}`,
    type: 'talus',
    cible: g.cible,
    mesure,
    ecarts,
    ligne: { nom: implanter.ligne.nom, abscisse: g.abscisse, decalage: g.distance * (reglages.cote === 'gauche' ? -1 : 1) },
    talus: { texte: texteTalus(reglages), distanceVoulue: g.distanceVoulue, auBord: g.auBord, solPlat: g.solPlat },
    le: new Date().toISOString(),
  });
  noterJournal({ type: 'implantation', controleRecent: controleRecentIci() });
  vibrer(60);
  sonValidation();
  afficherMessage(`${sur[0].toUpperCase()}${sur.slice(1)} ${accord} (+${formaterNombre(g.abscisse)} m) : écart ${formaterNombre(ecarts.distance)} m`, 4000);
  modifie();
}

// Zone du talus sur le plan : calculée seulement quand la ligne, ses réglages ou les surfaces changent.
let zoneTalusMemoire = { cle: null, zone: null };
function zoneDuTalus() {
  if (!enTalus() || !implanter.ligne || !talusComplet(terrain.talus)) return null;
  const donnees = donneesTalus();
  const { reglages } = donnees;
  const cle = JSON.stringify([donnees.sommets, reglages, altitudesDesBouts()]);
  const surfaces = [trianglesDeSurface(reglages.terrainId), trianglesDeSurface(reglages.altitudeSurfaceId)];
  if (zoneTalusMemoire.cle !== cle || zoneTalusMemoire.surfaces?.some((t, i) => t !== surfaces[i])) {
    const longueur = longueurPolyligne(donnees.sommets);
    zoneTalusMemoire = { cle, surfaces, zone: zoneTalus(donnees.sommets, reglages, { ...donnees, pas: Math.max(0.5, longueur / 200) }) };
  }
  return zoneTalusMemoire.zone;
}

/**
 * Lignes de rupture et contours des levés montrés sur le plan (cases cochées dans « Afficher »),
 * pour les implanter comme une ligne DXF (0.90.1). Chaque ligne : { nom (« L-HT-1 · LV-Stock 1 »),
 * points: [{ est, nord, altitude }], ferme }, dans la forme qu'attend accrocherTrait.
 */
function lignesDesLeves() {
  const montrees = new Set(listesDePoints(projet).filter((l) => l.visible).map((l) => l.id));
  const lignes = [];
  for (const levee of [...projet.surfaces, ...(projet.autres ?? [])]) {
    if (estImportee(levee) || !montrees.has(levee.id)) continue;
    const parNom = new Map(pointsDuLeve(levee.leveId).map((p) => [p.nom, p]));
    const sommets = (noms) => noms.map((nom) => parNom.get(nom)).filter(Boolean).map((p) => ({ est: p.est, nord: p.nord, altitude: p.altitude ?? null }));
    const ajouter = (nom, noms, ferme) => {
      const points = sommets(noms);
      if (points.length < 2) return;
      lignes.push({ nom: `${nom} · ${levee.nom}`, points, ferme: ferme && points.length >= 3 });
    };
    if ((levee.contour ?? []).length >= 3) ajouter('Contour', levee.contour, true);
    (levee.lignesRupture ?? []).forEach((ligne, index) => ajouter(nomDeLigne(ligne, index), ligne.noms, ligne.fermee));
  }
  return lignes;
}

/**
 * Accroche « Croisement » (0.152.0) : toutes les lignes comptent (plans DXF montrés, lignes de rupture
 * et contours des levés montrés, côtés des dessins) ; ajoutées aux sources d'une autre accroche.
 */
function avecToutesLesLignes(mode, sources) {
  if (mode !== 'croisement') return sources;
  const dessins = dessinsVisibles().filter((d) => d.type !== 'points' && d.sommets.length >= 2).map((d) => ({ points: d.sommets, ferme: estFerme(d) && d.sommets.length >= 3 }));
  return { ...sources, lignes: [...(sources.lignes ?? []), ...lignesDesLeves(), ...dessins] };
}

/** Toucher du plan pendant l'implantation d'une ligne : une ligne du DXF, ou un point de plus. */
/** 0.426.0 (n° 88) : Implanter › Surface (dès Intermédiaire) : on attend que l'utilisateur touche la ligne à suivre sur le plan. */
function choixLigneSuivieActif() {
  return Boolean(ecranLeve) && ongletContexte === 'terrain' && terrain.mode === 'controler' && terrain.implantation === 'surface' && implanter.choixLigneSuivie && aAcces('intermediaire');
}

/** Une ligne est suivie en Implanter › Surface (distance affichée à côté du Δ hauteur). */
function ligneSuivieActive() {
  return Boolean(ecranLeve) && terrain.mode === 'controler' && terrain.implantation === 'surface' && Boolean(implanter.ligneSuivie) && aAcces('intermediaire');
}

/**
 * Ligne touchée sur le plan pour « Suivre une ligne » (comme l'accroche « Ligne entière » d'Implanter › Ligne) :
 * côté d'un dessin, ligne d'un levé, puis ligne d'un plan DXF.
 */
function toucherPourLigneSuivie(position, tolerance) {
  const cote = coteSousLeDoigt(position, tolerance, dessinsVisibles().flatMap((d) => cotesDuDessin(d, projet.dessins)));
  const deLeve = cote ? null : accrocherTrait(position, tolerance, lignesDesLeves());
  const deDxf = cote || deLeve ? null : accrocherTrait(position, tolerance, sourcesDesPlans(plansAccrochables(), position, tolerance).lignes);
  const trouve = cote ?? deLeve ?? deDxf;
  if (!trouve) {
    afficherMessage('Aucune ligne (DXF, levé) ni côté de dessin sous le doigt', 3000);
    return;
  }
  const nom = cote ? cote.nom : deLeve ? deLeve.ligne.nom : (deDxf.ligne?.calque ? `${deDxf.ligne.calque} (DXF)` : 'Ligne DXF');
  implanter.ligneSuivie = { nom: nom || 'Ligne', sommets: trouve.sommets.map((p) => ({ est: p.est, nord: p.nord })) };
  implanter.choixLigneSuivie = false;
  recalculer();
  montrerImplantation();
}

function toucherPourLigne(position, tolerance) {
  const mm = (p) => ({ ...p, est: Math.round(p.est * 1000) / 1000, nord: Math.round(p.nord * 1000) / 1000, altitude: p.altitude != null ? Math.round(p.altitude * 1000) / 1000 : null });
  if (terrain.accrocheLigne === 'trait') {
    // Un côté d'un dessin (Calculs › Dessin) d'abord : chaque côté est une ligne à lui seul.
    const cote = coteSousLeDoigt(position, tolerance, dessinsVisibles().flatMap((d) => cotesDuDessin(d, projet.dessins)));
    if (cote) {
      implanter.ligne = nouvelleLigneAImplanter(cote.nom, cote.sommets.map(mm), null);
      implanter.ligneAValider = true;
      implanter.talusId = null;
      implanter.pointsLigne = [];
      montrerImplantation();
      return;
    }
    // Puis une ligne de rupture ou un contour d'un levé montré sur le plan (0.90.1).
    const lignesLeves = lignesDesLeves();
    const deLeve = accrocherTrait(position, tolerance, lignesLeves);
    if (deLeve) {
      implanter.ligne = nouvelleLigneAImplanter(deLeve.ligne.nom, deLeve.sommets.map(mm), deLeve.segment);
      implanter.ligneAValider = true;
      implanter.talusId = null;
      implanter.pointsLigne = [];
      montrerImplantation();
      return;
    }
    const trouve = accrocherTrait(position, tolerance, sourcesDesPlans(plansAccrochables(), position, tolerance).lignes);
    if (!trouve) {
      afficherMessage('Aucune ligne (DXF, levé) ni côté de dessin sous le doigt', 3000);
      return;
    }
    const sommets = trouve.sommets.map(mm);
    const nombre = sommets.length - 1;
    // 0.469.0 : le nom du calque dit quelle ligne a été prise (traits superposés).
    const calque = trouve.ligne?.calque ? ` ${trouve.ligne.calque}` : '';
    implanter.ligne = nouvelleLigneAImplanter(`Ligne DXF${calque} (${nombre} segment${nombre > 1 ? 's' : ''})`, sommets, trouve.segment);
    implanter.ligneAValider = true;
    implanter.talusId = null;
    implanter.pointsLigne = [];
  } else {
    const sources = terrain.accrocheLigne === 'point'
      ? { lignes: [], cercles: [], points: pointsDuProjet() }
      : sourcesDesPlans(plansAccrochables(), position, tolerance);
    const trouve = accrocher(terrain.accrocheLigne, position, tolerance, avecToutesLesLignes(terrain.accrocheLigne, sources));
    if (!trouve) {
      afficherMessage('Rien sous le doigt', 3000);
      return;
    }
    ajouterPointLigne(mm(trouve));
  }
  montrerImplantation();
}

/** Ajoute un point à la ligne en préparation (sauf s'il est à la même place que le précédent). */
function ajouterPointLigne(point) {
  const precedent = implanter.pointsLigne.at(-1);
  if (precedent && Math.hypot(precedent.est - point.est, precedent.nord - point.nord) < 0.001) {
    afficherMessage('Même point que le précédent : pas ajouté', 2500);
    return;
  }
  implanter.pointsLigne.push(point);
}

/**
 * Points du projet que l'on peut implanter : ceux de tous les levés (importés ou levés avec le
 * récepteur) et les points « À implanter ». Un nom pris deux fois : le premier trouvé.
 */
function pointsDuProjet() {
  const vus = new Set();
  const liste = [];
  // 0.255.1 : les points des listes hors du dossier choisi ne sont ni montrés ni accrochables (points de contrôle et à implanter : toujours).
  const lesPoints = projet.leves.filter((l) => estMontre(projet, l, 'leve')).flatMap((l) => l.points);
  for (const point of [...lesPoints, ...projet.aImplanter, ...projet.pointsControle, ...pointsDesDessins()]) {
    if (vus.has(point.nom)) continue;
    vus.add(point.nom);
    liste.push(point);
  }
  return liste;
}

/**
 * Toucher du plan pendant l'implantation d'un point : on cherche le point selon l'accroche choisie
 * (« Point » : les points du projet ; les autres : le plan DXF).
 */
function toucherPourImplantation(position, tolerance) {
  // Réseaux (0.235.0) : la polyligne ou le point touché sert à créer un réseau.
  if (reseauxActif()) {
    reseaux.toucher(position, tolerance);
    return;
  }
  // Mesure rapide (0.158.0) : le point touché (selon l'accroche) s'ajoute à la mesure.
  if (mesureRapideActive()) {
    toucherPourMesureRapide(position, tolerance);
    return;
  }
  // Annotation (0.177.0) : en mode Loupe, toucher le plan y pose la loupe.
  if (annotationActive()) {
    // Toucher un nuage = ouvrir la fiche de cette annotation ; sinon, en mode Manuel, la loupe se pose là.
    const proche = annotationSousLeDoigt(position, tolerance);
    if (proche) montrerEncadreAnnotation(proche.nom);
    else {
      fermerEncadreAnnotation();
      if (annotationEtat.mode === 'loupe') plan.loupe.placerSur(position.est, position.nord);
    }
    return;
  }
  // Choix des côtés d'un talus de surface (Calculs › Dessin, 0.135.0).
  if (choixCotesTalusActif()) {
    toucherCoteTalus(position, tolerance);
    return;
  }
  if (choixLignesGuidageActif()) {
    toucherPourLigneGuidage(position, tolerance);
    return;
  }
  if (choixLigneSuivieActif()) {
    toucherPourLigneSuivie(position, tolerance);
    return;
  }
  if (piloteActif()) {
    toucherPourDessin(position, tolerance);
    return;
  }
  if (enAutocontrole()) {
    toucherPourControle(position, tolerance);
    return;
  }
  if (controlePlan.planId) {
    toucherPourControlePlan(position, tolerance);
    return;
  }
  if (recalage.planId) {
    toucherPourRecalage(position, tolerance);
    return;
  }
  if (demolition.actif) {
    toucherPourDemolition(position);
    return;
  }
  if (pointage.actif) {
    toucherPourPointage(position, tolerance);
    return;
  }
  if (ajoutLevee.actif) {
    toucherPourAjout(position, tolerance);
    return;
  }
  if (enImplantationDeLigne()) {
    toucherPourLigne(position, tolerance);
    return;
  }
  // 0.163.0 : pendant l'implantation d'un point, toucher un autre point ne change rien : on passe par « ← ».
  if (terrain.mode === 'controler' && terrain.implantation === 'point' && implanter.cible) {
    afficherMessage('Implantation en cours : touche ← (en haut à gauche du guidage) pour changer de point', 2500);
    return;
  }
  // 0.214.0 : « Centre pts » : 2 points = le milieu, 3 points = le centre du cercle ; le centre devient le point choisi (fiche + « Implanter »).
  if (terrain.accroche === 'centrepts' && aAcces('intermediaire')) {
    const centre = toucherCentrePoints(position, tolerance);
    if (centre && centre !== 'attente') guiderVersChoix({ nom: '', ...centre });
    montrerImplantation();
    return;
  }
  // « Manuel » : toucher le plan y pose la loupe (le point visé devient la cible).
  if (terrain.accroche === 'manuel') {
    if (aAcces('intermediaire')) plan.loupe.placerSur(position.est, position.nord);
    return;
  }
  const sources = terrain.accroche === 'point'
    ? { lignes: [], cercles: [], points: pointsDuProjet() }
    : sourcesDesPlans(plansAccrochables(), position, tolerance);
  const trouve = accrocher(terrain.accroche, position, tolerance, avecToutesLesLignes(terrain.accroche, sources));
  if (!trouve) {
    const quoi = { point: 'aucun point du projet', sommet: 'aucun sommet', milieu: 'aucune ligne', ligne: 'aucune ligne', croisement: 'aucun croisement de lignes', centre: 'aucun cercle' }[terrain.accroche];
    afficherMessage(`${quoi[0].toUpperCase()}${quoi.slice(1)} sous le doigt`, 3000);
    return;
  }
  const mm = (valeur) => Math.round(valeur * 1000) / 1000;
  // 0.263.0 : coin d'une maquette IFC : altitude = dessus de l'objet touché (Dessus / Dessous dans la fiche).
  const ifc = terrain.accroche === 'point' ? null : objetIfcDuPoint(trouve, terrain.accroche, position, tolerance);
  guiderVersChoix({
    ...trouve,
    est: mm(trouve.est),
    nord: mm(trouve.nord),
    altitude: ifc ? ifc.dessus : trouve.altitude != null ? mm(trouve.altitude) : null,
    ...(ifc ? { ifc: { ...ifc, face: 'dessus' } } : {}),
  });
  montrerImplantation();
}

/**
 * Point choisi (touché sur le plan, pris dans la « Liste » ou tapé) : 0.137.0 (demande du 05.11) : il est
 * montré dans une fiche (nom, altitude) avec le bouton « Implanter » ; le guidage commence seulement
 * après ce bouton (implanterChoix), et le plan reste où il est pour voir ce qu'on a touché.
 */
function guiderVersChoix(choix) {
  implanter.choix = choix;
  implanter.cible = null;
}

// --- Recalage d'un plan DXF (Projet › Imports › Recaler ; calculs dans topo/recalage.js) ---
// recalage : { planId (plan en cours de recalage, ou null), accroche (sur le DXF à recaler), choix
// ({ x, y } : point touché sur le DXF d'origine), accrocheCale (position calée : 'point' = point levé
// ou de contrôle, sinon accroche d'un autre DXF), taper (Est / Nord tapés ouverts), paires (points de
// calage { x, y, est, nord, nom, actif }) }. candidat (0.104.0) : le point touché sur le plan, montré par une
// croix, pas encore validé ({ sorte: 'dxf' ou 'cale', x, y, nom }) ; « Valider » le prend en compte. Pendant le recalage, ce plan est montré tel qu'il a été lu.
// Étapes écrites (0.92.0) : voir recalage/barre.js.
const recalage = { planId: null, accroche: 'sommet', choix: null, candidat: null, accrocheCale: 'point', taper: false, paires: [], zoomLoupe: 4, etapeLoupe: null, methode: 'points', axes: null };

// Calage par axes (0.152.0, Expert) : lignes du plan à caler et lignes calées ({ a, b } : points
// { x, y } du plan / { est, nord } MN95), échelle, 180°, façon (« ligne » touchée ou « points »).
function axesVides() {
  return { lignesPlan: [], lignesCalees: [], echelle: 1, tourne: false, facon: 'ligne', premier: null, miseEchelle: null };
}

/** Plan PDF : 'image' (scanné), 'traits' (vectoriel), sinon null (DXF). */
const sortePdf = (plan) => (plan?.pdf ? (plan.pdf.image ? 'image' : 'traits') : null);
let barreRecalage = null;

/** Plans DXF du projet tels qu'on les utilise : recalés (sauf celui qu'on est en train de recaler). */
function plansDuProjet() {
  // 0.258.0 : tous les plans sont listés ; le dossier choisi ne fait que cocher / décocher (voir appliquerDossierALAffichage).
  // 0.262.0 : une maquette IFC devient le plan coupé à l'altitude choisie par la tablette.
  const altitudeIfc = (projet.plansDxf ?? []).some(estPlanIfc) ? altitudeIfcDeLaTablette().altitude : null;
  // 0.351.0 : dans une affaire, les plans d'une autre affaire ne sont ni listés ni dessinés (ni dans les applis plein écran).
  return (projet.plansDxf ?? [])
    .filter((p) => dansAffaire(projet, p, 'plan'))
    .map((p) => (estPlanIfc(p) ? planIfcCoupe(p, altitudeIfc, p.id === recalage.planId ? null : undefined) : p.id === recalage.planId ? p : planRecale(p)));
}

/**
 * Plans où l'on peut accrocher (accroches Sommet, Milieu, Sur ligne…) : les coins d'une maquette IFC seulement dès
 * Intermédiaire (0.263.0 : implanter sur l'IFC = Intermédiaire, décidé le 17.11).
 */
function plansAccrochables() {
  return [...plansDuProjet().filter((p) => !estPlanIfc(p) || aAcces('intermediaire')), ...plansChantierAccrochablesDuPlan()];
}

/**
 * 0.394.0 : plans de chantier cochés dans le menu Plan (phase choisie) : on y accroche comme sur un DXF (Implanter le
 * plan de chantier, Intermédiaire). Rien avec « Seul » (ils ne sont alors pas dessinés).
 */
function plansChantierAccrochablesDuPlan() {
  if (!aAcces('intermediaire') || elementSeul()) return [];
  const plans = (projet.plansChantier ?? []).filter((pc) => dansAffaire(projet, pc, 'planChantier'));
  if (!plans.length) return [];
  return plansChantierAccrochables(preparerPlansChantier(plans, lireChoixPlansChantier(projet.id)).dessin, projet.symboles);
}

/**
 * Point accroché sur la coupe en plan d'une maquette IFC (0.263.0) : l'objet touché et les altitudes de son dessus et de
 * son dessous à cet endroit ({ plan, nom, type, dessus, dessous }), ou null si le point ne vient pas d'une maquette IFC
 * (même accroche refaite sur les seules maquettes : même point au mm près).
 */
function objetIfcDuPoint(trouve, accroche, position, tolerance) {
  const ifc = plansAccrochables().filter(estPlanIfc);
  if (ifc.length === 0) return null;
  const surIfc = accrocher(accroche, position, tolerance, avecToutesLesLignes(accroche, sourcesDesPlans(ifc, position, tolerance)));
  if (!surIfc || Math.hypot(surIfc.est - trouve.est, surIfc.nord - trouve.nord) > 0.001) return null;
  return objetIfcEn(projet.plansDxf, trouve.est, trouve.nord, altitudeIfcDeLaTablette().altitude);
}

/**
 * Plan tel qu'on l'utilise (dessin, accroches, cadrage) : pour une maquette IFC (0.263.0), sa coupe en plan à sa place
 * (recalée) ; sinon le plan recalé.
 */
function planUtilise(plan) {
  return estPlanIfc(plan) ? planIfcCoupe(plan, altitudeIfcDeLaTablette().altitude) : planRecale(plan);
}

/** Plan tel qu'il a été lu (pendant son recalage) : pour une maquette IFC, sa coupe en plan sans recalage. */
function planTelQueLu(plan) {
  return estPlanIfc(plan) ? planIfcCoupe(plan, altitudeIfcDeLaTablette().altitude, null) : plan;
}

/** Altitude de la coupe en plan des maquettes IFC sur cette tablette : { altitude (m ou null), texte }. */
function altitudeIfcDeLaTablette() {
  const canne = etatRecepteur?.connecte && etatRecepteur?.recu ? arrondiRecepteur(etatRecepteur.position?.altitude) : null;
  return altitudeCoupeIfc((projet.plansDxf ?? []).filter(estPlanIfc), lireChoixCoupeIfc(projet.id), canne);
}

/** Choix de l'altitude de coupe IFC (onglet Plan) : retenu par la tablette, puis plan redessiné. */
function choisirCoupeIfc(choix) {
  enregistrerChoixCoupeIfc(projet.id, choix);
  recalculer();
}

function commencerRecalage(id) {
  const choisi = projet.plansDxf.find((p) => p.id === id);
  if (!choisi) return;
  if (pointage.actif) arreterPointage();
  if (surfaceSwisstopo.actif()) surfaceSwisstopo.arreter();
  if (cadastreAutour.actif()) cadastreAutour.arreter();
  if (batimentsAutour.actif()) batimentsAutour.arreter();
  recalage.planId = id;
  recalage.choix = null;
  recalage.candidat = null;
  recalage.paires = (choisi.recalage?.paires ?? []).map((p) => ({ ...p }));
  recalage.methode = choisi.recalage?.axes && aAcces('expert') ? 'axes' : 'points';
  recalage.axes = axesVides();
  // Accroche « Manuel » (0.130.0) : seulement pour un plan PDF ; d'office pour un PDF scanné.
  recalage.etapeLoupe = null;
  if (sortePdf(choisi) === 'image') recalage.accroche = 'manuel';
  else if (!sortePdf(choisi) && recalage.accroche === 'manuel') recalage.accroche = 'sommet';
  barreRecalage ??= creerBarreRecalage(document.querySelector('#plan .plan-cadre'), {
    choisirAccroche: (mode) => {
      recalage.accroche = mode;
      recalage.candidat = null;
      if (recalage.axes) recalage.axes.candidat = null;
      recalage.etapeLoupe = null;
      montrerRecalage();
    },
    // Réglage fin de la loupe : un pixel de la loupe par toucher.
    deplacerLoupe: (sens) => {
      const [dx, dy] = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] }[sens] ?? [0, 0];
      plan.loupe.deplacerDe(dx, dy);
    },
    zoomLoupe: (zoom) => {
      recalage.zoomLoupe = Number(zoom) || 4;
      plan.loupe.changerZoom(recalage.zoomLoupe);
      montrerRecalage();
    },
    choisirAccrocheCale: (mode) => {
      recalage.accrocheCale = mode;
      if (recalage.axes) recalage.axes.candidat = null;
      montrerRecalage();
    },
    basculerTaper: () => {
      recalage.taper = !recalage.taper;
      montrerRecalage();
    },
    // « en toucher un autre » : retour à l'étape du point sur le DXF à recaler.
    oublierChoix: () => {
      const loin = recalage.choix && loinDuProjet(recalage.choix.x, recalage.choix.y);
      recalage.choix = null;
      recalage.candidat = null;
      montrerRecalage();
      const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
      if (loin && choisi) plan.cadrerSurPlans([choisi]);
    },
    ajouterPaire: ({ est, nord }) => {
      const e = lireNombreTape(String(est).replace(/\s/g, ''));
      const n = lireNombreTape(String(nord).replace(/\s/g, ''));
      if (e == null || n == null) {
        afficherMessage('Est et Nord : écris deux nombres', 4000);
        return;
      }
      ajouterPaireCalage({ est: e, nord: n, nom: `E ${formaterNombre(e)} / N ${formaterNombre(n)}` });
    },
    prendreAuRx2: () => {
      // Même règle qu'un point levé : RTK fixe et inclinaison prête.
      const reponse = prendrePointRecepteur();
      if (!reponse.ok) {
        refuser(`Point refusé : ${reponse.raison}`);
        return;
      }
      ajouterPaireCalage({ est: reponse.point.est, nord: reponse.point.nord, nom: `GNSS ${new Date().toLocaleTimeString('fr-CH')}` });
    },
    basculerPaire: (index, actif) => {
      recalage.paires[index].actif = actif;
      montrerRecalage();
    },
    enleverPaire: (index) => {
      recalage.paires.splice(index, 1);
      montrerRecalage();
    },
    validerCandidat: () => (recalage.methode === 'axes' ? validerCandidatAxes() : validerCandidatRecalage()),
    appliquer: appliquerRecalage,
    // --- Calage par axes (0.152.0, Expert) ---
    choisirMethode: (methode) => {
      recalage.methode = methode === 'axes' && aAcces('expert') ? 'axes' : 'points';
      recalage.candidat = null;
      montrerRecalage();
    },
    choisirFaconAxes: (facon) => {
      recalage.axes.facon = facon === 'points' ? 'points' : 'ligne';
      recalage.axes.premier = null;
      recalage.axes.candidat = null;
      montrerRecalage();
    },
    commencerEchelle: () => {
      recalage.axes.miseEchelle = { points: [] };
      recalage.axes.candidat = null;
      montrerRecalage();
      // 0.223.0 : la vue va sur le plan à caler (avant, on ne voyait que le reste déjà calé et on ne pouvait pas le toucher).
      const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
      if (choisi) requestAnimationFrame(() => plan.cadrerSurPlans([choisi]));
    },
    annulerEchelle: () => {
      recalage.axes.miseEchelle = null;
      recalage.axes.candidat = null;
      montrerRecalage();
      const apercu = apercuRecalageAxes();
      if (apercu) requestAnimationFrame(() => plan.cadrerSurPlans([apercu]));
    },
    echelleUn: () => {
      recalage.axes.echelle = 1;
      montrerRecalage();
    },
    tournerAxes: () => {
      recalage.axes.tourne = !recalage.axes.tourne;
      montrerRecalage();
      // 0.223.0 : le plan tourne autour du croisement : la vue le suit pour qu'on le voie.
      const apercu = apercuRecalageAxes();
      if (apercu) requestAnimationFrame(() => plan.cadrerSurPlans([apercu]));
    },
    effacerLigneAxes: () => {
      const { lignesPlan, lignesCalees } = recalage.axes;
      recalage.axes.premier = null;
      recalage.axes.candidat = null;
      if (lignesPlan.length > lignesCalees.length) lignesPlan.pop();
      else lignesCalees.pop();
      montrerRecalage();
    },
    appliquerAxes: appliquerCalageAxes,
    annulerRecalage: () => annulerRecalage(recalage.planId),
    fermer: () => {
      const enregistrees = JSON.stringify(projet.plansDxf.find((p) => p.id === recalage.planId)?.recalage?.paires ?? []);
      if (JSON.stringify(recalage.paires) !== enregistrees && !confirm('Fermer sans appliquer ? Les points de calage ajoutés seront perdus.')) return;
      arreterRecalage();
    },
  });
  if (estTelephone()) afficherOnglet('plan');
  recalculer();
  requestAnimationFrame(() => plan.cadrerSurPlans([choisi]));
  montrerRecalage();
}

function arreterRecalage() {
  recalage.planId = null;
  recalage.choix = null;
  recalage.candidat = null;
  recalage.taper = false;
  recalage.etapeLoupe = null;
  plan.loupe.cacher();
  barreRecalage?.enlever();
  barreRecalage = null;
  recalculer();
}

/** Redessine la barre du recalage et la croix du point touché. */
function montrerRecalage() {
  const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
  if (!choisi || !barreRecalage) return;
  barreRecalage.afficher({
    nomPlan: choisi.nom,
    pdf: sortePdf(choisi),
    zoomLoupe: recalage.zoomLoupe,
    accroche: recalage.accroche,
    accrocheCale: recalage.accrocheCale,
    choix: recalage.choix,
    candidat: recalage.candidat,
    taper: recalage.taper,
    rx2: recepteurDisponible(),
    paires: recalage.paires,
    methode: recalage.methode,
    axes: recalage.axes,
  });
  // Après la barre : la loupe se place au-dessus d'elle (sa hauteur est alors connue).
  montrerLoupe();
  if (recalage.methode === 'axes') plan.afficherPlansDxf(plansAffiches()); // 0.223.0 : aperçu du plan posé (rotation, échelle, 180°)
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
}

/**
 * Loupe de l'accroche « Manuel » (0.130.0) : visible aux étapes impaires (point sur le plan PDF à
 * recaler) ; au milieu du plan au début de chaque étape ; doigt levé = point touché (croix, « Valider »).
 */
function montrerLoupe() {
  const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
  if (!choisi || !sortePdf(choisi) || recalage.accroche !== 'manuel' || recalage.choix || recalage.methode === 'axes') {
    plan.loupe.cacher();
    recalage.etapeLoupe = null;
    return;
  }
  const etape = recalage.paires.length;
  plan.loupe.montrer({
    recentrer: recalage.etapeLoupe !== etape,
    zoom: recalage.zoomLoupe,
    quandLache: ({ est, nord }) => proposerCandidat({ sorte: 'dxf', x: est, y: nord, nom: 'Manuel' }),
  });
  recalage.etapeLoupe = etape;
}

/**
 * Points du projet rangés comme dans « Afficher » (fichier importé, surface, métré, Autres, points
 * ajoutés), puis « À implanter » : [{ titre, noms }] (fenêtre « Liste » de Terrain › Implanter).
 * Un point peut être dans plusieurs listes (fichier et surface).
 */
function groupesDePointsParListe() {
  const groupes = [];
  for (const liste of listesDePoints(projet)) {
    if (!liste.leveId) continue;
    const leve = projet.leves.find((l) => l.id === liste.leveId);
    const noms = [...new Set((leve?.points ?? []).map((p) => p.nom).filter((nom) => !liste.noms || liste.noms.has(nom)))];
    if (noms.length > 0) groupes.push({ titre: liste.nom, noms });
  }
  if (projet.aImplanter.length > 0) groupes.push({ titre: 'À implanter', noms: projet.aImplanter.map((p) => p.nom) });
  // Points de contrôle : une liste à part, en rouge (voir fenetres-points.js).
  if (projet.pointsControle.length > 0) groupes.push({ titre: 'Points de contrôle', noms: projet.pointsControle.map((p) => p.nom), classe: 'groupe-controle' });
  // Dessins (Calculs › Dessin) : une liste par dessin, en violet.
  for (const dessin of projet.dessins) {
    if (dessin.sommets.length > 0) groupes.push({ titre: dessin.nom, noms: pointsDuDessin(dessin, projet.dessins).map((p) => p.nom), classe: 'groupe-points-dessin' });
  }
  return groupes;
}

/**
 * Toucher le plan pendant le recalage (0.92.0) : étape impaire, on accroche un point du DXF à recaler
 * (tel qu'il a été lu) ; étape paire, sa position calée : un point du projet (levé, contrôle…) avec
 * l'accroche « Point », sinon une accroche sur un autre plan DXF (déjà en MN95).
 */
function toucherPourRecalage(position, tolerance) {
  const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
  if (recalage.methode === 'axes') {
    toucherPourAxes(choisi, position, tolerance);
    return;
  }
  if (!recalage.choix) {
    // « Point » (0.116.0) : un point levé ou de contrôle sert de 1er point (ses coordonnées telles quelles).
    if (recalage.accroche === 'point') {
      const point = accrocher('point', position, tolerance, { lignes: [], cercles: [], points: pointsDuProjet() });
      if (!point) {
        afficherMessage('Aucun point (levé ou de contrôle) sous le doigt', 3000);
        return;
      }
      proposerCandidat({ sorte: 'dxf', x: point.est, y: point.nord, nom: point.nom });
      return;
    }
    // « Manuel » : toucher le plan y pose la loupe (le point se règle ensuite avec la main).
    if (recalage.accroche === 'manuel') {
      plan.loupe.placerSur(position.est, position.nord);
      return;
    }
    const trouve = accrocher(recalage.accroche, position, tolerance, sourcesDesPlans([planTelQueLu(choisi)], position, tolerance));
    if (!trouve) {
      afficherMessage('Rien à accrocher sous le doigt sur le DXF à recaler', 3000);
      return;
    }
    proposerCandidat({ sorte: 'dxf', x: trouve.est, y: trouve.nord });
    return;
  }
  if (recalage.accrocheCale === 'point') {
    const point = accrocher('point', position, tolerance, { lignes: [], cercles: [], points: pointsDuProjet() });
    if (!point) {
      afficherMessage('Aucun point (levé ou de contrôle) sous le doigt', 3000);
      return;
    }
    proposerCandidat({ sorte: 'cale', x: point.est, y: point.nord, nom: point.nom });
    return;
  }
  // Accroche sur un autre DXF (pas celui qu'on recale : il n'est pas encore en MN95).
  const autres = plansDuProjet().filter((p) => p.id !== recalage.planId && p.visible !== false);
  const trouve = accrocher(recalage.accrocheCale, position, tolerance, avecToutesLesLignes(recalage.accrocheCale, sourcesDesPlans(autres, position, tolerance)));
  if (!trouve) {
    afficherMessage(autres.length > 0 ? 'Rien à accrocher sous le doigt sur un autre DXF' : 'Aucun autre plan DXF dans le projet', 3000);
    return;
  }
  proposerCandidat({ sorte: 'cale', x: trouve.est, y: trouve.nord, nom: `DXF E ${formaterNombre(trouve.est)} / N ${formaterNombre(trouve.nord)}` });
}

/** Point touché pendant le recalage : une croix le montre, la barre propose « Valider » (0.104.0). */
function proposerCandidat(candidat) {
  recalage.candidat = candidat;
  montrerRecalage();
}

/** « Valider » : le point touché (croix) est pris en compte, l'étape suivante commence. */
function validerCandidatRecalage() {
  const candidat = recalage.candidat;
  if (!candidat) return;
  recalage.candidat = null;
  if (candidat.sorte === 'dxf') {
    recalage.choix = { x: candidat.x, y: candidat.y };
    sonValidation();
    montrerRecalage();
    cadrerPourPositionCalee();
  } else {
    ajouterPaireCalage({ est: candidat.x, nord: candidat.y, nom: candidat.nom });
  }
}

/**
 * Ajoute un point de calage : le point touché sur le DXF à recaler et sa position calée MN95
 * ({ est, nord, nom }). L'étape suivante commence.
 */
function ajouterPaireCalage({ est, nord, nom }) {
  if (!recalage.choix) return;
  recalage.paires.push({ x: recalage.choix.x, y: recalage.choix.y, est, nord, nom, actif: true });
  recalage.choix = null;
  recalage.candidat = null;
  recalage.taper = false;
  sonValidation();
  vibrer(60);
  montrerRecalage();
  // Retour sur le DXF à recaler pour le point suivant, s'il est loin des points du projet.
  const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
  if (choisi && loinDuProjet(recalage.paires.at(-1).x, recalage.paires.at(-1).y)) plan.cadrerSurPlans([choisi]);
}

/**
 * Vrai si ce point du DXF à recaler (x, y) est à plus de 2 km de tous les points du projet : le DXF
 * n'est pas encore en MN95 et il faut déplacer la vue entre lui et les points du projet.
 */
function loinDuProjet(x, y) {
  const points = pointsDuProjet();
  if (points.length === 0) return false;
  return points.every((p) => Math.hypot(p.est - x, p.nord - y) > 2000);
}

/** Étape « position calée » : si le DXF est loin, la vue va sur les points du projet (et les autres DXF). */
function cadrerPourPositionCalee() {
  if (!recalage.choix || !loinDuProjet(recalage.choix.x, recalage.choix.y)) return;
  const points = pointsDuProjet();
  requestAnimationFrame(() => plan.cadrerSur(points, 10));
}

/** « Appliquer » : le plan est recalé (ses points de calage et les paramètres sont gardés). */
function appliquerRecalage() {
  const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
  const helmert = calculerHelmert(recalage.paires);
  if (!choisi || helmert.erreur) return;
  const { a, b, tEst, tNord, echelle, rotation } = helmert;
  choisi.recalage = { paires: recalage.paires.map((p) => ({ ...p })), parametres: { a, b, tEst, tNord, echelle, rotation }, applique: true, le: new Date().toISOString() };
  delete choisi.controle; // le plan a bougé : l'ancien contrôle ne vaut plus
  arreterRecalage();
  modifie();
  afficherMessage(`Plan « ${choisi.nom} » recalé`, 3000);
  requestAnimationFrame(() => plan.cadrerSurPlans([planUtilise(choisi)]));
  commencerControlePlan(choisi.id); // 0.218.0 : le contrôle suit le recalage
}

/**
 * Calage par axes (0.152.0, Expert) : un toucher prend une ligne (trait touché, ou 2 points l'un après
 * l'autre) sur le plan à caler ou parmi les lignes déjà calées, selon l'étape (voir etapeAxes) ; ou un
 * point de la mise à l'échelle.
 */
function toucherPourAxes(choisi, position, tolerance) {
  const axes = recalage.axes;
  const etape = etapeAxes(axes);
  const surLePlan = Boolean(axes.miseEchelle) || etape.cote === 'plan';
  if (!axes.miseEchelle && etape.numero === 5) return;
  // Lignes et accroches : sur le plan à caler (tel qu'il a été lu), ou déjà en MN95 (autres plans DXF
  // montrés, levés, dessins, points du projet).
  const autres = () => plansDuProjet().filter((p) => p.id !== recalage.planId && p.visible !== false);
  const accrocherPoint = () => {
    const mode = surLePlan ? recalage.accroche : recalage.accrocheCale;
    if (mode === 'point') return accrocher('point', position, tolerance, { lignes: [], cercles: [], points: pointsDuProjet() });
    if (mode === 'manuel') return { est: position.est, nord: position.nord };
    const sources = surLePlan ? sourcesDesPlans([planTelQueLu(choisi)], position, tolerance) : avecToutesLesLignes('croisement', sourcesDesPlans(autres(), position, tolerance));
    return accrocher(mode, position, tolerance, sources);
  };
  // 0.223.0 : ce qui est touché (point de l'échelle, point ou ligne) est montré sur le plan avant d'être validé (croix ou ligne
  // orange, puis « Valider »), comme pour le recalage par points.
  if (axes.miseEchelle) {
    const point = accrocherPoint();
    if (!point) {
      afficherMessage('Rien à accrocher sous le doigt sur le plan à caler', 3000);
      return;
    }
    axes.candidat = { sorte: 'echelle', surLePlan: true, p: { x: point.est, y: point.nord } };
    montrerRecalage();
    return;
  }
  if (axes.facon === 'points') {
    const point = accrocherPoint();
    if (!point) {
      afficherMessage(surLePlan ? 'Rien à accrocher sous le doigt sur le plan à caler' : 'Rien à accrocher sous le doigt (autre plan, levé, point)', 3000);
      return;
    }
    axes.candidat = { sorte: 'point', surLePlan, p: surLePlan ? { x: point.est, y: point.nord } : { est: point.est, nord: point.nord } };
    montrerRecalage();
    return;
  }
  const lignes = surLePlan
    ? sourcesDesPlans([choisi], position, tolerance).lignes
    : avecToutesLesLignes('croisement', sourcesDesPlans(autres(), position, tolerance)).lignes;
  const trouve = accrocherTrait(position, tolerance, lignes);
  if (!trouve) {
    afficherMessage(surLePlan ? 'Aucun trait sous le doigt sur le plan à caler' : 'Aucune ligne calée sous le doigt (autre plan, levé, dessin)', 3000);
    return;
  }
  const a = trouve.sommets[trouve.segment];
  const b = trouve.sommets[trouve.segment + 1];
  axes.candidat = {
    sorte: 'ligne',
    surLePlan,
    ligne: surLePlan ? { a: { x: a.est, y: a.nord }, b: { x: b.est, y: b.nord } } : { a: { est: a.est, nord: a.nord }, b: { est: b.est, nord: b.nord } },
  };
  montrerRecalage();
}

/** « Valider » du calage par axes (0.223.0) : le point ou la ligne montré(e) est pris(e) en compte. */
function validerCandidatAxes() {
  const axes = recalage.axes;
  const candidat = axes.candidat;
  const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
  if (!candidat) return;
  axes.candidat = null;
  if (candidat.sorte === 'echelle') {
    axes.miseEchelle.points.push(candidat.p);
    sonValidation();
    if (axes.miseEchelle.points.length < 2) {
      montrerRecalage();
      return;
    }
    const [p1, p2] = axes.miseEchelle.points;
    const longueur = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    demanderTexte({ titre: 'Distance réelle entre les 2 points (m)', valeur: longueur.toFixed(3), clavier: 'chiffres' }).then((texte) => {
      const distance = texte == null ? null : lireNombreTape(texte);
      const echelle = distance == null ? null : echelleParDeuxPoints(p1, p2, distance);
      axes.miseEchelle = null;
      if (texte != null && !echelle) afficherMessage('Distance illisible : un nombre de mètres plus grand que 0', 4000);
      if (echelle) {
        axes.echelle = echelle;
        afficherMessage(`Échelle du plan : ${echelle.toFixed(6)}`, 3000);
      }
      montrerRecalage();
      // Retour à l'aperçu du plan posé s'il est prêt (étape 5), sinon sur les lignes calées.
      const apercu = apercuRecalageAxes();
      if (apercu) requestAnimationFrame(() => plan.cadrerSurPlans([apercu]));
    });
    return;
  }
  let ligne;
  if (candidat.sorte === 'point') {
    if (!axes.premier) {
      axes.premier = candidat.p;
      sonValidation();
      montrerRecalage();
      return;
    }
    ligne = { a: axes.premier, b: candidat.p };
    axes.premier = null;
  } else ligne = candidat.ligne;
  (candidat.surLePlan ? axes.lignesPlan : axes.lignesCalees).push(ligne);
  sonValidation();
  vibrer(60);
  montrerRecalage();
  const numero = etapeAxes(axes).numero;
  // Plan à caler loin de la Suisse (pas encore en MN95) : la vue passe d'un côté à l'autre.
  if (choisi && !estEnMn95(choisi.bornes) && numero < 5) {
    if (candidat.surLePlan) {
      const calees = plansDuProjet().filter((p) => p.id !== recalage.planId && p.visible !== false);
      const points = pointsDuProjet();
      requestAnimationFrame(() => (calees.length > 0 ? plan.cadrerSurPlans(calees) : points.length > 0 && plan.cadrerSur(points, 10)));
    } else requestAnimationFrame(() => plan.cadrerSurPlans([choisi]));
  } else if (numero === 5) {
    // Les 4 lignes sont là : le plan posé s'affiche en transparence (aperçu) ; la vue va dessus.
    const apercu = apercuRecalageAxes();
    if (apercu) requestAnimationFrame(() => plan.cadrerSurPlans([apercu]));
  }
}

/**
 * Aperçu du calage par axes (0.223.0) : le plan posé comme il le serait avec « Appliquer » (rotation, échelle, 180° compris),
 * montré en transparence rouge par-dessus le reste, pour voir tout de suite s'il faut le tourner. null tant que les 4 lignes ne sont pas là.
 */
function apercuRecalageAxes() {
  if (!recalage.planId || recalage.methode !== 'axes') return null;
  const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
  const { lignesPlan, lignesCalees, echelle, tourne } = recalage.axes;
  if (!choisi || lignesPlan.length < 2 || lignesCalees.length < 2) return null;
  const r = calageParAxes(lignesPlan, lignesCalees, { echelle, tourne });
  if (r.erreur) return null;
  const { a, b, tEst, tNord, rotation } = r;
  const lu = planTelQueLu(choisi); // maquette IFC : sa coupe en plan (0.263.0)
  const recale = Object.assign(Object.create(lu), recalerContenu(lu, { a, b, tEst, tNord, echelle, rotation }));
  return Object.assign(Object.create(recale), { id: `${choisi.id}-apercu`, visible: true, couleur: '#e11d48', transparence: 25 });
}

/**
 * Plans à dessiner sur le plan : rien avec le bouton « Seul » (Implanter : l'élément choisi seulement ;
 * Lever, 0.105.4 : le levé en cours seulement), sinon plansAffiches().
 */
/** 0.374.0 : plans de chantier de l'affaire (Intermédiaire) : lignes du menu « Plan » et ce qui est dessiné. */
function envoyerPlansChantierAuPlan() {
  const plans = aAcces('intermediaire') ? (projet.plansChantier ?? []).filter((pc) => dansAffaire(projet, pc, 'planChantier')) : [];
  const { menu, dessin } = preparerPlansChantier(plans, lireChoixPlansChantier(projet.id));
  const seul = elementSeul();
  const charge = bibliothequeChargee() ? 'b' : '';
  const liste = seul ? [] : dessin.map((d) => ({ ...d, signature: d.signature + charge }));
  // 0.377.0 : lignes de construction du levé (Édition Lever), sur le même canvas
  if ((projet.constructionsLeve ?? []).length || constructionsLeve.actif()) liste.push({ constructionsLeve: true, signature: JSON.stringify([projet.constructionsLeve ?? [], constructionsLeve.etat]) });
  plan.afficherPlansChantier({ menu, dessin: liste });
}

function plansPourLePlan() {
  const seulEnLever = seulTravail && ongletContexte === 'terrain' && Boolean(ecranLeve) && terrain.mode === 'lever';
  return elementSeul() || seulEnLever ? [] : plansAffiches();
}

// 0.262.0 : altitude de la dernière coupe IFC « au récepteur » (pour ne recouper que si elle change).
let derniereCoupeIfcRecepteur;

/** Coupe IFC qui suit le récepteur : le plan est recoupé quand l'altitude du bout de canne change (au cm). */
function suivreCoupeIfcAuRecepteur() {
  if (lireChoixCoupeIfc(projet.id)?.sorte !== 'recepteur' || !(projet.plansDxf ?? []).some(estPlanIfc)) return;
  const altitude = altitudeIfcDeLaTablette().altitude;
  if (altitude === derniereCoupeIfcRecepteur) return;
  derniereCoupeIfcRecepteur = altitude;
  plan.afficherPlansDxf(plansPourLePlan());
}

/** Plans montrés sur le plan : ceux du projet, et l'aperçu du calage par axes s'il y en a un. */
function plansAffiches() {
  const apercu = apercuRecalageAxes();
  return apercu ? [...plansDuProjet(), apercu] : plansDuProjet();
}

/** Croix du plan pendant le recalage : le point touché (pas encore validé), sinon le point validé (0.223.0 : aussi par axes). */
function choixDuRecalage() {
  const axes = recalage.methode === 'axes' ? recalage.axes : null;
  if (axes) {
    const p = axes.candidat?.p ?? (axes.candidat ? null : axes.premier) ?? (axes.candidat ? null : axes.miseEchelle?.points?.at(-1) ?? null);
    return p ? { est: p.est ?? p.x, nord: p.nord ?? p.y } : null;
  }
  return recalage.candidat ? { est: recalage.candidat.x, nord: recalage.candidat.y } : recalage.choix ? { est: recalage.choix.x, nord: recalage.choix.y } : null;
}

/** Lignes du calage par axes dessinées sur le plan (0.223.0) : sur le plan à caler (bleu), calées (vert), en cours de choix (orange). */
function lignesAxesRecalage() {
  if (!recalage.planId || recalage.methode !== 'axes') return [];
  const { lignesPlan, lignesCalees, candidat } = recalage.axes;
  const sommets = (l) => [l.a, l.b].map((p) => ({ est: p.est ?? p.x, nord: p.nord ?? p.y }));
  const liste = [
    ...lignesPlan.map((l, i) => ({ id: `axe-plan-${i}`, sommets: sommets(l), fermee: false, couleur: '#2563eb', epaisseur: 3 })),
    ...lignesCalees.map((l, i) => ({ id: `axe-cale-${i}`, sommets: sommets(l), fermee: false, couleur: '#16a34a', epaisseur: 3 })),
  ];
  if (candidat?.sorte === 'ligne') liste.push({ id: 'axe-candidat', sommets: sommets(candidat.ligne), fermee: false, couleur: '#f97316', epaisseur: 4 });
  return liste;
}

/** « Appliquer » du calage par axes : mêmes paramètres qu'un recalage par points (Helmert). */
function appliquerCalageAxes() {
  const choisi = projet.plansDxf.find((p) => p.id === recalage.planId);
  const { lignesPlan, lignesCalees, echelle, tourne } = recalage.axes;
  const r = calageParAxes(lignesPlan, lignesCalees, { echelle, tourne });
  if (!choisi || r.erreur) return;
  const { a, b, tEst, tNord, rotation, ecartAngle } = r;
  choisi.recalage = {
    paires: [],
    axes: { lignesPlan, lignesCalees, echelle, tourne, ecartAngle },
    parametres: { a, b, tEst, tNord, echelle, rotation },
    applique: true,
    le: new Date().toISOString(),
  };
  delete choisi.controle;
  arreterRecalage();
  modifie();
  afficherMessage(`Plan « ${choisi.nom} » calé par axes`, 3000);
  requestAnimationFrame(() => plan.cadrerSurPlans([planUtilise(choisi)]));
  commencerControlePlan(choisi.id);
}

/**
 * Annule le recalage (0.104.0) : le plan revient à sa position d'origine (tel qu'il a été lu) et les
 * points de calage et les paramètres calculés sont effacés. Marche en cours de recalage comme après.
 */
function annulerRecalage(id) {
  const choisi = projet.plansDxf.find((p) => p.id === id);
  if (!choisi) return;
  const enCours = recalage.planId === id;
  const quelqueChose = Boolean(choisi.recalage) || (enCours && (recalage.paires.length > 0 || recalage.choix || recalage.candidat));
  if (quelqueChose && !confirm(`Annuler le recalage de « ${choisi.nom} » ? Le plan revient à sa position d'origine et les points de calage sont effacés.`)) return;
  delete choisi.recalage;
  delete choisi.controle;
  if (enCours) arreterRecalage();
  else recalculer();
  modifie();
}

// --- Contrôle d'un plan (0.218.0, demande du 12.11) : voir recalage/barre-controle.js et topo/controle-plan.js ---
// Un plan « déjà calé » est contrôlé tout de suite après l'import, un plan recalé à la fin du recalage : on touche un point du plan,
// puis le point connu qui lui correspond ; l'écart (mm) est gardé sur le plan (plan.controle). Sans point connu : plan « non contrôlé ».
let barreControlePlan = null;

function commencerControlePlan(id) {
  const choisi = projet.plansDxf.find((p) => p.id === id);
  if (!choisi) return;
  if (pointsDuProjet().length === 0) {
    choisi.controle = { saute: true, raison: 'aucun point connu', le: new Date().toISOString() };
    modifie();
    afficherMessage('Plan non contrôlé : le projet n\'a encore aucun point connu (levé ou de contrôle). Le contrôle reste à faire depuis la liste des plans.', 7000);
    return;
  }
  if (pointage.actif) arreterPointage();
  if (recalage.planId) arreterRecalage();
  Object.assign(controlePlan, { planId: id, accroche: 'sommet', pointPlan: null, resultat: null });
  barreControlePlan?.enlever();
  barreControlePlan = creerBarreControlePlan(document.querySelector('#plan .plan-cadre'), {
    choisirAccroche: (mode) => {
      controlePlan.accroche = mode;
      montrerControlePlan();
    },
    reprendre: () => {
      controlePlan.pointPlan = null;
      controlePlan.resultat = null;
      montrerControlePlan();
    },
    recommencer: () => {
      controlePlan.pointPlan = null;
      controlePlan.resultat = null;
      montrerControlePlan();
    },
    valider: () => {
      const plan1 = projet.plansDxf.find((p) => p.id === controlePlan.planId);
      if (plan1 && controlePlan.resultat) {
        plan1.controle = { ...controlePlan.resultat };
        afficherMessage(controlePlan.resultat.couleur === 'rouge' ? 'Contrôle gardé : écart supérieur à 15 mm' : 'Contrôle du plan enregistré', 4000);
      }
      arreterControlePlan();
      modifie();
    },
    recaler: () => {
      const idPlan = controlePlan.planId;
      arreterControlePlan();
      commencerRecalage(idPlan);
    },
    plusTard: () => {
      const plan1 = projet.plansDxf.find((p) => p.id === controlePlan.planId);
      if (plan1 && !plan1.controle) plan1.controle = { saute: true, raison: 'reporté', le: new Date().toISOString() };
      arreterControlePlan();
      modifie();
      afficherMessage('Plan non contrôlé : « Contrôler » dans la liste des plans', 5000);
    },
  });
  if (estTelephone()) afficherOnglet('plan');
  controlePlan.onglet = document.body.dataset.onglet ?? null; // écran où la barre a été ouverte (0.239.0)
  recalculer();
  requestAnimationFrame(() => plan.cadrerSurPlans([planUtilise(choisi)]));
  montrerControlePlan();
}

/** 0.239.0 : on a changé d'écran sans valider : le contrôle est reporté (comme « plus tard »), la barre disparaît. */
function abandonnerControlePlan() {
  const plan1 = projet.plansDxf.find((p) => p.id === controlePlan.planId);
  if (plan1 && !plan1.controle) plan1.controle = { saute: true, raison: 'reporté', le: new Date().toISOString() };
  arreterControlePlan();
  modifie();
}

function arreterControlePlan() {
  controlePlan.planId = null;
  controlePlan.onglet = null;
  controlePlan.pointPlan = null;
  controlePlan.resultat = null;
  barreControlePlan?.enlever();
  barreControlePlan = null;
  recalculer();
}

function montrerControlePlan() {
  const choisi = projet.plansDxf.find((p) => p.id === controlePlan.planId);
  if (!choisi || !barreControlePlan) return;
  barreControlePlan.afficher({ nomPlan: choisi.nom, accroche: controlePlan.accroche, pointPlan: controlePlan.pointPlan, resultat: controlePlan.resultat });
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
}

/** Toucher le plan pendant le contrôle : étape 1 un point du plan, étape 2 le point connu (ensuite l'écart). */
function toucherPourControlePlan(position, tolerance) {
  const choisi = projet.plansDxf.find((p) => p.id === controlePlan.planId);
  if (!choisi || controlePlan.resultat) return;
  if (!controlePlan.pointPlan) {
    const trouve = accrocher(controlePlan.accroche, position, tolerance, sourcesDesPlans([planUtilise(choisi)], position, tolerance));
    if (!trouve) {
      afficherMessage('Rien à accrocher sous le doigt sur ce plan', 3000);
      return;
    }
    controlePlan.pointPlan = { est: trouve.est, nord: trouve.nord };
    sonValidation();
    montrerControlePlan();
    return;
  }
  const connu = accrocher('point', position, tolerance, { lignes: [], cercles: [], points: pointsDuProjet() });
  if (!connu) {
    afficherMessage('Aucun point connu (levé ou de contrôle) sous le doigt', 3000);
    return;
  }
  controlePlan.resultat = resultatControlePlan(controlePlan.pointPlan, connu);
  sonValidation();
  vibrer(60);
  montrerControlePlan();
}

// --- Surface Swisstopo (0.109.0, Projet › Import, Expert) : voir import/zone-swisstopo.js ---
const surfaceSwisstopo = creerSurfaceSwisstopo({
  get plan() {
    return plan;
  },
  get cadre() {
    return document.querySelector('#plan .plan-cadre');
  },
  afficherMessage,
  allerAuPlan: () => {
    if (estTelephone()) afficherOnglet('plan');
  },
  avantDeCommencer: () => {
    if (pointage.actif) arreterPointage();
  },
  nomsPris: () => projet.surfaces.map((s) => s.nom),
  ajouterSurface: (surface) => {
    projet.surfaces.push(surface);
    if (surface.type === 'swisstopo') cacherListe(projet, surface.id); // 0.231.0 : surface Swisstopo cachée au départ
    editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
    editeurSurfaces.choisir(projet.surfaces.length - 1);
    modifie({ recadrer: true });
  },
});

// --- Cadastre autour d'un point (0.112.0, Projet › Import, Expert) : voir import/zone-cadastre.js ---
const cadastreAutour = creerCadastreAutour({
  get plan() {
    return plan;
  },
  get cadre() {
    return document.querySelector('#plan .plan-cadre');
  },
  afficherMessage,
  allerAuPlan: () => {
    if (estTelephone()) afficherOnglet('plan');
  },
  avantDeCommencer: () => {
    if (pointage.actif) arreterPointage();
  },
  nomsPris: () => [...projet.leves.map((l) => l.nom), ...projet.plansDxf.map((p) => p.nom)],
  // Dans l'APK, les demandes passent par Android (pas de blocage CORS du service RDPPF de Vaud).
  // Site internet (0.116.0) : le service de Vaud passe par le relais du cadastre (import/relais.js).
  chercher: (adresse) => (lectureAndroidDisponible() ? lireParAndroid(adresse) : fetch(adresseParRelais(adresse))),
  ajouterCadastre: ({ nom, points, planDxf }) => {
    // 0.411.0 (demande n° 59) : une nouvelle zone s'ajoute au cadastre déjà là (liste + plan), pas de « Cadastre 2 ».
    const ancien = projet.leves.find((l) => l.cadastre);
    if (ancien) {
      const enPlus = pointsCadastreEnPlus(ancien.points, points, PREFIXE_POINT_CADASTRE);
      ancien.points.push(...enPlus);
      const planAncien = projet.plansDxf.find((p) => p.cadastre === ancien.id && p.contenu);
      if (planDxf && planAncien) Object.assign(planAncien, fusionnerPlans2d(planAncien, planDxf).plan, { revision: (planAncien.revision ?? 0) + 1 });
      else if (planDxf) projet.plansDxf.push({ id: nouvelIdentifiant(), importeLe: new Date().toISOString(), ...planDxf, nom: ancien.nom, couleur: COULEUR_CADASTRE, cadastre: ancien.id });
      modifie({ recadrer: true });
      return { nom: ancien.nom, ajoute: true, points: enPlus.length };
    }
    const leve = ajouterLeve(projet, nom, points);
    // 0.113 : liste marquée « cadastre », cachée au départ (seules les lignes du DXF se voient).
    leve.cadastre = true;
    projet.listesCachees = [...new Set([...(projet.listesCachees ?? []), leve.id])];
    // 0.116.3 : lignes du cadastre en violet au départ (modifiable dans la liste des plans DXF).
    // 0.116.4 : le plan est relié à sa liste (`cadastre`) : rangés ensemble, une seule couleur.
    if (planDxf) projet.plansDxf.push({ id: nouvelIdentifiant(), importeLe: new Date().toISOString(), ...planDxf, couleur: COULEUR_CADASTRE, cadastre: leve.id });
    modifie({ recadrer: true });
  },
});

/** Plans des bâtiments swisstopo du projet : le 2D (emprises) et le 3D (maquette), les premiers trouvés. */
function plansDesBatiments() {
  const liste = projet.plansDxf.filter((p) => p.batiments);
  return { plan2d: liste.find((p) => !p.contenu?.maquette), plan3d: liste.find((p) => p.contenu?.maquette) };
}

// --- Bâtiments swisstopo autour d'un point (30.11, Expert, site PC et Topo Bureau) : voir import/zone-batiments.js ---
const batimentsAutour = creerBatimentsAutour({
  get plan() {
    return plan;
  },
  get cadre() {
    return document.querySelector('#plan .plan-cadre');
  },
  afficherMessage,
  allerAuPlan: () => {
    if (estTelephone()) afficherOnglet('plan');
  },
  avantDeCommencer: () => {
    if (pointage.actif) arreterPointage();
  },
  // 0.411.0 (demande n° 59) : un seul plan « Bâtiments » (2D) et « Bâtiments (3D) » ; une nouvelle zone s'y ajoute.
  batimentsDeja: () => {
    const { plan2d, plan3d } = plansDesBatiments();
    const numeros = (plan3d?.contenu?.maquette?.objets ?? []).map((o) => Number(/^Bat-(\d+)/.exec(o.n ?? '')?.[1] ?? 0));
    return { cles: new Set(plan2d?.clesBatiments ?? []), dernier: Math.max(0, ...numeros) };
  },
  chercher: (adresse) => fetch(adresse),
  ajouterBatiments: ({ planDxf, plan3d, cles = [] }) => {
    const maintenant = new Date().toISOString();
    const deja = plansDesBatiments();
    if (deja.plan2d && deja.plan3d) {
      Object.assign(deja.plan2d, fusionnerPlans2d(deja.plan2d, planDxf).plan, { clesBatiments: [...(deja.plan2d.clesBatiments ?? []), ...cles], revision: (deja.plan2d.revision ?? 0) + 1 });
      const { maquette } = fusionnerMaquettes(deja.plan3d.contenu.maquette, plan3d.contenu.maquette);
      const triangles = maquette.objets.reduce((t, o) => t + o.i.length / 3, 0);
      Object.assign(deja.plan3d, { bornes: bornesMaquette(maquette), calques: maquette.types.map((t) => deja.plan3d.calques.find((c) => c.nom === t) ?? plan3d.calques.find((c) => c.nom === t)), contenu: { ...deja.plan3d.contenu, maquette }, compte: { ...deja.plan3d.compte, objets: maquette.objets.length }, ifc: { ...deja.plan3d.ifc, triangles } });
      modifie({ recadrer: true });
      return;
    }
    // Les emprises en 2D (un plan DXF comme les autres : accroches, Afficher, export DXF) et les cubes en 3D (comme une maquette IFC).
    projet.plansDxf.push({ id: nouvelIdentifiant(), importeLe: maintenant, ...planDxf, couleur: '#f97316', dejaCale: true, batiments: true, clesBatiments: cles });
    projet.plansDxf.push({ id: nouvelIdentifiant(), importeLe: maintenant, ...plan3d, dejaCale: true, batiments: true });
    modifie({ recadrer: true });
  },
});

// --- Démolir un bâtiment swisstopo (0.421.0, demande n° 79, Expert) : voir topo/demolition.js ---
// Gérer › Plans › ⚙ « Bâtiments » › « Démolir un bâtiment » : une barre sur le plan, on touche le bâtiment, on confirme.
const demolition = { actif: false };

function commencerDemolition() {
  if (!plansDesBatiments().plan2d) return;
  if (pointage.actif) arreterPointage();
  demolition.actif = true;
  let barre = document.querySelector('.barre-demolition');
  if (!barre) {
    barre = document.createElement('div');
    barre.className = 'barre-pointage barre-demolition';
    barre.innerHTML = `<div class="ligne-barre-pointage"><span>Touche le bâtiment à démolir</span>
      <button type="button" class="bouton" data-action="fin-demolition">Terminé</button></div>`;
    barre.querySelector('[data-action="fin-demolition"]').addEventListener('click', arreterDemolition);
    document.querySelector('#plan .plan-cadre').append(barre);
  }
  if (estTelephone()) afficherOnglet('plan');
  envoyerImplantationAuPlan();
}

function arreterDemolition() {
  demolition.actif = false;
  document.querySelector('.barre-demolition')?.remove();
  envoyerImplantationAuPlan();
}

async function toucherPourDemolition(position) {
  const { plan2d, plan3d } = plansDesBatiments();
  const choisi = plan2d ? batimentADemolir(plan2d, position.est, position.nord) : null;
  if (!choisi) {
    afficherMessage('Pas de bâtiment ici : touche l\'intérieur d\'un bâtiment', 2500);
    return;
  }
  const reponse = await demanderChoix({ titre: `Démolir ${choisi.nom} ?`, texte: 'Il disparaît du plan et de la 3D. « Remettre » (Gérer › Plans › Bâtiments) le fait revenir.', boutons: [{ cle: 'oui', texte: 'Démolir', principal: true }, { cle: 'non', texte: 'Garder' }] });
  if (reponse !== 'oui') return;
  const r = demolirBatiment(plan2d, plan3d, choisi);
  Object.assign(plan2d, r.plan2d);
  if (plan3d && r.plan3d) Object.assign(plan3d, r.plan3d);
  modifie();
  afficherMessage(`${choisi.nom} démoli`, 2000, { ok: true });
}

function remettreLesBatiments() {
  const { plan2d, plan3d } = plansDesBatiments();
  if (!plan2d?.demolis?.length) return;
  const n = plan2d.demolis.length;
  const r = remettreBatiments(plan2d, plan3d);
  Object.assign(plan2d, r.plan2d);
  if (plan3d && r.plan3d) Object.assign(plan3d, r.plan3d);
  modifie();
  afficherMessage(`${n} bâtiment${n > 1 ? 's' : ''} remis`, 2000, { ok: true });
}

// --- Points ajoutés en touchant le plan DXF (Projet › Imports › Point › Pointer sur le plan DXF) ---
// pointage : { actif, accroche ('sommet', 'milieu', 'ligne', 'centre'), choix (point touché, à
// contrôler et valider : { est, nord, altitude }) }. Le plan ne bouge pas : une croix montre le
// point, on vérifie, on donne son nom, puis « Valider ».
const pointage = { actif: false, accroche: 'sommet', choix: null };
const ACCROCHES_POINTAGE = [['sommet', 'Sommet'], ['milieu', 'Milieu'], ['ligne', 'Sur ligne'], ['croisement', 'Croisement'], ['centre', 'Centre']];

/** Début du pointage : une barre sur le plan (accroche, Terminé) ; sur téléphone, on va au plan. */
function commencerPointage() {
  if (ajoutLevee.actif) arreterAjout();
  if (surfaceSwisstopo.actif()) surfaceSwisstopo.arreter();
  if (cadastreAutour.actif()) cadastreAutour.arreter();
  if (batimentsAutour.actif()) batimentsAutour.arreter();
  pointage.actif = true;
  pointage.choix = null;
  dessinerBarrePointage();
  if (estTelephone()) afficherOnglet('plan');
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
}

function arreterPointage() {
  pointage.actif = false;
  pointage.choix = null;
  document.querySelector('.barre-pointage')?.remove();
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
}

/** Barre posée en bas du plan pendant le pointage : accroche, puis le point touché (nom, H, Valider). */
function dessinerBarrePointage() {
  let barre = document.querySelector('.barre-pointage');
  if (!barre) {
    barre = document.createElement('div');
    barre.className = 'barre-pointage';
    barre.addEventListener('click', (evenement) => {
      const bouton = evenement.target.closest('button[data-action]');
      if (!bouton) return;
      const action = bouton.dataset.action;
      if (action === 'accroche-pointage') {
        pointage.accroche = bouton.dataset.valeur;
        dessinerBarrePointage();
      } else if (action === 'valider-pointage') validerPointage();
      else if (action === 'oublier-pointage') {
        pointage.choix = null;
        dessinerBarrePointage();
        envoyerImplantationAuPlan();
        plan.rafraichirImplantation();
      } else if (action === 'fin-pointage') arreterPointage();
    });
    barre.addEventListener('keydown', (evenement) => {
      if (evenement.key === 'Enter') validerPointage();
    });
    document.querySelector('#plan .plan-cadre').append(barre);
  }
  const c = pointage.choix;
  barre.innerHTML = `<div class="ligne-barre-pointage">
      ${ACCROCHES_POINTAGE.map(([cle, titre]) => `<button type="button" class="puce-choix ${pointage.accroche === cle ? 'actif' : ''}" data-action="accroche-pointage" data-valeur="${cle}">${titre}</button>`).join('')}
      <button type="button" class="bouton" data-action="fin-pointage">Terminé</button>
    </div>
    ${c ? `<div class="choix-pointage">
      <span class="coordonnees-pointage">E ${formaterNombre(c.est)} · N ${formaterNombre(c.nord)}</span>
      <label>Nom<input type="text" data-pointage="nom" value="${echapper(nomPointAjoute(projet))}" autocomplete="off" autocapitalize="characters" /></label>
      <label>H<input type="text" inputmode="decimal" data-pointage="altitude" value="${c.altitude != null ? c.altitude.toFixed(3) : ''}" placeholder="facultative" /></label>
      <button type="button" class="bouton" data-action="valider-pointage">Valider</button>
      <button type="button" class="bouton-lien bouton-lien-neutre" data-action="oublier-pointage">annuler</button>
    </div>` : '<p class="aide-pointage">Touche le plan DXF</p>'}`;
}

/** Toucher du plan pendant le pointage : le point accroché est montré (croix), à valider. */
function toucherPourPointage(position, tolerance) {
  const trouve = accrocher(pointage.accroche, position, tolerance, avecToutesLesLignes(pointage.accroche, sourcesDesPlans(plansAccrochables(), position, tolerance)));
  if (!trouve) {
    const quoi = { sommet: 'Aucun sommet', milieu: 'Aucune ligne', ligne: 'Aucune ligne', croisement: 'Aucun croisement de lignes', centre: 'Aucun cercle' }[pointage.accroche];
    afficherMessage(`${quoi} sous le doigt`, 3000);
    return;
  }
  const mm = (valeur) => Math.round(valeur * 1000) / 1000;
  pointage.choix = { est: mm(trouve.est), nord: mm(trouve.nord), altitude: trouve.altitude != null ? mm(trouve.altitude) : null };
  dessinerBarrePointage();
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
}

/** « Valider » : le point montré devient un point ajouté, avec le nom et l'altitude tapés. */
function validerPointage() {
  if (!pointage.choix) return;
  const barre = document.querySelector('.barre-pointage');
  const nom = barre.querySelector('[data-pointage="nom"]').value;
  const altitude = lireNombreTape(barre.querySelector('[data-pointage="altitude"]').value);
  if (altitude === undefined) {
    afficherMessage('Altitude illisible : écris un nombre, ou laisse vide', 4000);
    return;
  }
  const { point, erreur } = ajouterPointAjoute(projet, { ...pointage.choix, nom, altitude, source: 'dxf', appareil: nomDeLAppareil() });
  if (erreur) {
    afficherMessage(`Point non ajouté : ${erreur}`, 4000);
    return;
  }
  pointage.choix = null;
  sonValidation();
  afficherMessage(`Point ${point.nom} ajouté${point.altitude != null ? ` · H ${formaterNombre(point.altitude)}` : ''}`, 2500);
  dessinerBarrePointage();
  modifie();
}

// --- Édition Lever sur le site (0.120.0) : ajouter un point ou une ligne en touchant le plan ---
// ajoutLevee : { actif, accroche ('point', 'sommet', 'milieu', 'ligne', 'centre'), choix (point touché, à
// contrôler et valider : { est, nord, altitude }) }. Même principe que le pointage ci-dessus, mais le
// point entre dans le levé en cours avec le rôle choisi dans Lever (point isolé, ligne, contour ; métré).
// Pour une ligne ou un contour : chaque « Valider » ajoute un point à la suite.
const ACCROCHES_AJOUT = [['point', 'Point'], ...ACCROCHES_POINTAGE];
const TITRES_ROLE_AJOUT = { isole: 'Point isolé', ligne: 'Ligne', contour: 'Contour' };

/** Nom proposé pour le prochain point ajouté (le même que pour un point pris au récepteur). */
function nomProposeAjout() {
  const stock = stockEnCours();
  if (stock) return prochainNom(projet, stock, leveDirect.role, libelleDuRole());
  return '';
}

// 0.377.0 (demande du 30.11) : lignes de construction dans « Édition Lever » (ajout de points à la main, PC) : les mêmes
// outils que Métré / Plateformes / Plans de chantier ; rangées dans le projet (projet.constructionsLeve), dessinées sur
// le canvas des plans de chantier du plan principal, et utilisées par les accroches de l'ajout.
const constructionsLeve = creerOutilsConstruction({
  lignes: () => (projet.constructionsLeve ??= []),
  nouvelId: () => nouvelIdentifiant(),
  enregistrer: () => {
    modifie();
    envoyerPlansChantierAuPlan();
  },
  message: (t, d) => afficherMessage(t, d),
  peutModifier: () => !refuserEnLectureSeule(),
});

function commencerAjout() {
  if (refuserEnLectureSeule()) return;
  if (!leveEnCours() || !stockEnCours()) {
    afficherMessage('Choisis d\'abord un levé', 4000);
    return;
  }
  if (pointage.actif) arreterPointage();
  if (surfaceSwisstopo.actif()) surfaceSwisstopo.arreter();
  if (cadastreAutour.actif()) cadastreAutour.arreter();
  if (batimentsAutour.actif()) batimentsAutour.arreter();
  ajoutLevee.actif = true;
  ajoutLevee.choix = null;
  dessinerBarreAjout();
  if (estTelephone()) afficherOnglet('plan');
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
  recalculer();
}

function arreterAjout() {
  if (!ajoutLevee.actif) return;
  ajoutLevee.actif = false;
  ajoutLevee.choix = null;
  constructionsLeve.arreter();
  document.querySelector('.barre-ajout')?.remove();
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
  recalculer();
}

/** Barre posée en bas du plan : accroche, puis le point touché (nom, H, Valider). */
function dessinerBarreAjout() {
  let barre = document.querySelector('.barre-ajout');
  if (!barre) {
    barre = document.createElement('div');
    barre.className = 'barre-pointage barre-ajout';
    barre.addEventListener('click', (evenement) => {
      const bouton = evenement.target.closest('button[data-action]');
      if (!bouton) return;
      const action = bouton.dataset.action;
      if (action === 'accroche-ajout') {
        ajoutLevee.accroche = bouton.dataset.valeur;
        dessinerBarreAjout();
      } else if (action === 'valider-ajout') validerAjout();
      else if (action === 'oublier-ajout') {
        ajoutLevee.choix = null;
        dessinerBarreAjout();
        envoyerImplantationAuPlan();
        plan.rafraichirImplantation();
      } else if (action === 'fin-ajout') arreterAjout();
    });
    barre.addEventListener('click', (evenement) => {
      const bc = evenement.target.closest('button[data-construction]');
      if (!bc) return;
      constructionsLeve.basculer(bc.dataset.construction);
      dessinerBarreAjout();
      envoyerPlansChantierAuPlan();
    });
    barre.addEventListener('change', (evenement) => {
      const c = evenement.target;
      if (c.dataset.constructionChamp) constructionsLeve.changer(c.dataset.constructionChamp, c.value);
    });
    barre.addEventListener('keydown', (evenement) => {
      if (evenement.key === 'Enter' && !evenement.target.dataset?.constructionChamp) validerAjout();
    });
    document.querySelector('#plan .plan-cadre').append(barre);
  }
  const c = ajoutLevee.choix;
  const role = TITRES_ROLE_AJOUT[leveDirect.role] ?? 'Point';
  barre.innerHTML = `<div class="ligne-barre-pointage">
      <strong class="titre-ajout">Ajout : ${echapper(role)}</strong>
      ${ACCROCHES_AJOUT.map(([cle, titre]) => `<button type="button" class="puce-choix ${ajoutLevee.accroche === cle ? 'actif' : ''}" data-action="accroche-ajout" data-valeur="${cle}">${titre}</button>`).join('')}
      <button type="button" class="bouton" data-action="fin-ajout">Terminé</button>
    </div>
    <div class="ligne-barre-pointage ligne-construction-ajout">${constructionsLeve.htmlBoutons()}</div>
    ${constructionsLeve.actif() ? `<p class="aide-pointage">${echapper(constructionsLeve.consigne() ?? '')}</p>` : ''}
    ${c ? `<div class="choix-pointage">
      <span class="coordonnees-pointage">E ${formaterNombre(c.est)} · N ${formaterNombre(c.nord)}</span>
      <label>Nom<input type="text" data-pointage="nom" value="${echapper(nomProposeAjout())}" autocomplete="off" autocapitalize="characters" /></label>
      <label>H<input type="text" inputmode="decimal" data-pointage="altitude" value="${c.altitude != null ? c.altitude.toFixed(3) : ''}" placeholder="altitude" /></label>
      <button type="button" class="bouton" data-action="valider-ajout">Valider</button>
      <button type="button" class="bouton-lien bouton-lien-neutre" data-action="oublier-ajout">annuler</button>
    </div>` : `<p class="aide-pointage">Touche le plan (accroche : ${echapper(ACCROCHES_AJOUT.find(([cle]) => cle === ajoutLevee.accroche)?.[1] ?? '')})</p>`}`;
}

/** Toucher du plan pendant l'ajout : le point accroché est montré (croix), à valider. */
function toucherPourAjout(position, tolerance) {
  const sources = ajoutLevee.accroche === 'point'
    ? { lignes: [], cercles: [], points: pointsDuProjet() }
    : sourcesDesPlans(plansAccrochables(), position, tolerance);
  // 0.377.0 : les lignes de construction servent aussi à l'accroche
  if (ajoutLevee.accroche !== 'point') sources.lignes = [...(sources.lignes ?? []), ...constructionsLeve.sources()];
  if (constructionsLeve.actif()) {
    const trouve = accrocher(ajoutLevee.accroche, position, tolerance, avecToutesLesLignes(ajoutLevee.accroche, sources)) ?? position;
    constructionsLeve.clic([trouve.est, trouve.nord], [position.est, position.nord], tolerance);
    dessinerBarreAjout();
    envoyerPlansChantierAuPlan();
    return;
  }
  const trouve = accrocher(ajoutLevee.accroche, position, tolerance, avecToutesLesLignes(ajoutLevee.accroche, sources));
  if (!trouve) {
    const quoi = { point: 'Aucun point du projet', sommet: 'Aucun sommet', milieu: 'Aucune ligne', ligne: 'Aucune ligne', croisement: 'Aucun croisement de lignes', centre: 'Aucun cercle' }[ajoutLevee.accroche];
    afficherMessage(`${quoi} sous le doigt`, 3000);
    return;
  }
  const mm = (valeur) => Math.round(valeur * 1000) / 1000;
  ajoutLevee.choix = { est: mm(trouve.est), nord: mm(trouve.nord), altitude: trouve.altitude != null ? mm(trouve.altitude) : null };
  dessinerBarreAjout();
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
}

/**
 * « Valider » : le point montré entre dans le levé en cours (rôle choisi dans Lever), après les mêmes
 * contrôles qu'un point pris au récepteur (hors contour, croisement de lignes). Sans altitude, seul
 * le levé libre l'accepte : les autres levés servent à des surfaces et des volumes.
 */
async function validerAjout() {
  if (!ajoutLevee.choix || refuserEnLectureSeule()) return;
  const barre = document.querySelector('.barre-ajout');
  const nomTape = barre.querySelector('[data-pointage="nom"]').value.trim();
  const altitude = lireNombreTape(barre.querySelector('[data-pointage="altitude"]').value);
  if (altitude === undefined) {
    afficherMessage('Altitude illisible : écris un nombre en mètres', 4000);
    return;
  }
  const leve = leveEnCours();
  const stock = stockEnCours();
  if (!leve || !stock) return;
  if (altitude === null && stock.nature !== 'autres') {
    afficherMessage('Altitude manquante : tape-la dans « H » (seul le levé libre accepte un point sans altitude)', 5000);
    return;
  }
  const point = { est: ajoutLevee.choix.est, nord: ajoutLevee.choix.nord, altitude, source: 'accroche', creeLe: new Date().toISOString(), creePar: nomDeLAppareil(), ...(appareilDuJournal().utilisateur ? { utilisateur: appareilDuJournal().utilisateur } : {}) };
  // 0.377.0 (demande du 30.11) : Levé chantier : le point tapé à la main prend les attributs choisis (libellé, nature, Ø,
  // profondeur…), comme un point pris au GNSS (radier, 3 coins…).
  if (stock.nature === 'chantier') {
    if (typeChantierManquant()) return;
    const raccord = raccordAPrendre(stock);
    if (raccord) {
      if (raccord.erreur) {
        refuser(`Point refusé : ${raccord.erreur}`);
        return;
      }
      ajoutLevee.choix = null;
      prendreRaccord(leve, stock, nomTape, point, raccord);
      dessinerBarreAjout();
      return;
    }
    const chantier = lireAttributsChantier(libelleChantier(terrain.chantier.libelle), terrain.chantier);
    if (chantier.erreur) {
      refuser(`Point refusé : ${chantier.erreur}`);
      return;
    }
    ajoutLevee.choix = null;
    prendrePointChantier(leve, stock, nomTape, point, chantier.attributs);
    dessinerBarreAjout();
    return;
  }
  const role = await controlerPlacePoint(stock, leveDirect.role, point);
  if (!role) return;
  const nomVoulu = role === leveDirect.role ? nomTape : '';
  const libelle = role === leveDirect.role ? libelleDuRole() : libelleDesPoints();
  const resultat = ajouterPointDirect(leve, stock, role, { ...point, nom: nomVoulu || prochainNom(projet, stock, role, libelle) }, nomsDuProjet(projet));
  if (resultat.erreur) {
    refuser(`Point refusé : ${resultat.erreur}`);
    return;
  }
  ajoutLevee.choix = null;
  // Photos prises juste avant : rattachées à ce point, comme pour un point pris au récepteur.
  const enAttente = (leveeEnCours()?.photos ?? []).filter((photo) => photo.attentePoint);
  for (const photo of enAttente) {
    photo.point = resultat.point.nom;
    delete photo.attentePoint;
  }
  vibrer(40);
  sonValidation();
  afficherMessage(`Point ${resultat.point.nom} ajouté${enAttente.length > 0 ? ` · ${enAttente.length} photo(s) rattachée(s)` : ''}`, 2500);
  dessinerBarreAjout();
  modifie();
}

/**
 * Implantation d'un point, à chaque état du récepteur : ce qu'il reste à faire pour être dessus.
 * Sans position fiable (pas de RTK fixe ou inclinaison pas prête), le guidage est donné en gris,
 * avec la raison : il aide à s'approcher, mais on ne peut pas enregistrer.
 */
function calculerImplantation(etat, orientation, cible = implanter.cible) {
  if (!cible) return null;
  const position = etat.connecte && etat.recu ? etat.position : null;
  if (!position) return { message: etat.connecte ? 'En attente de la position…' : 'Récepteur non connecté' };
  const g = guidage(position, cible, orientation.azimut);
  const fiable = Boolean(etat.autorise);
  const ecartAltitude = fiable && cible.altitude != null ? ecartSurface(cible.altitude, position.altitude) : null;
  return {
    guidage: { ...g, azimut: orientation.azimut },
    classe: fiable ? classeDistance(g.distance) : 'pas-fiable',
    ecartAltitude,
    classeAltitude: ecartAltitude == null ? null : classeEcart(ecartAltitude),
    message: null,
  };
}

/**
 * Touche « volume − » : elle prend le point seulement dans l'onglet Terrain, en mode Lever, avec une
 * surface en cours ; ailleurs, elle règle le volume comme d'habitude. Point refusé : message et
 * double vibration (on ne regarde pas forcément l'écran).
 */
let toucheVolumeActive = null;
function mettreAJourToucheVolume() {
  if (!ecranLeve) return;
  const dansTerrain = document.body.dataset.onglet === 'terrain';
  const lever = dansTerrain && terrain.mode === 'lever' && Boolean(stockEnCours());
  const implanterAvecTouche = dansTerrain && ((enImplantationDePoint() && Boolean(implanter.cible)) || (enImplantationDeLigne() && Boolean(implanter.ligne)) || (enAutocontrole() && Boolean(autocontrole.cible)));
  // 0.171.0 : Mesure rapide avec l'accroche GNSS : la touche prend le point (bouton « ＋ Point (Vol −) » de la bande).
  const mesureGnss = () => ongletContexte === 'mesure-rapide' && recepteurDisponible() && mesureRapideEtat.accroche === 'gnss';
  const actif = lever || implanterAvecTouche || mesureGnss();
  if (actif === toucheVolumeActive) return;
  toucheVolumeActive = actif;
  regleToucheVolume(actif, () => {
    if (mesureGnss()) {
      agirMesureRapide('mesure-gnss');
      return;
    }
    if (refuserEnLectureSeule()) return;
    const enImplantation = enImplantationDePoint() || enImplantationDeLigne() || enAutocontrole();
    const refus = enImplantation ? ecranLeve.enregistrerDepuisTouche() : ecranLeve.prendreDepuisTouche();
    if (refus) {
      refuser(`${enAutocontrole() ? 'Contrôle refusé' : enImplantation ? 'Implantation refusée' : 'Point refusé'} : ${refus}`);
    }
  });
}

/** Rôles permis pour lever : en Base, des points isolés seulement (contour et lignes dès Intermédiaire). */
function rolesDuMode(stock) {
  return estModeBase() ? ['isole'] : rolesPermis(stock);
}

/** Vrai quand toucher un point du plan l'ajoute à la ligne ou au contour en cours (Terrain › Lever, Intermédiaire et Expert). */
function toucherPourLever() {
  return Boolean(ecranLeve) && !ajoutLevee.actif && ongletContexte === 'terrain' && terrain.mode === 'lever' && aAcces('intermediaire')
    && Boolean(stockEnCours()) && ['ligne', 'contour'].includes(leveDirect.role) && !editeurSurfaces.enSuppression();
}

/**
 * Journal NMEA (0.82.0) : on note la hauteur de canne réglée dans Emlid Flow (pour le nom du
 * fichier), l'APK enregistre tout ce que le RX2 envoie pendant 1 minute, puis la fenêtre
 * « Exporter » propose d'enregistrer ou d'envoyer le fichier texte.
 */
async function enregistrerJournalNmea() {
  if (!etatRecepteur?.connecte) {
    afficherMessage('Connecte d\'abord le récepteur', 3000);
    return;
  }
  const hauteur = await demanderTexte({ titre: 'Hauteur de canne dans Emlid Flow (m)', valeur: '', clavier: 'chiffres' });
  if (hauteur === null) return;
  const duree = 60;
  demarrerJournalNmea(duree);
  const fin = Date.now() + duree * 1000;
  const minuterie = setInterval(() => {
    const reste = Math.max(0, Math.round((fin - Date.now()) / 1000));
    afficherMessage(`Journal NMEA : enregistrement… ${reste} s (ne coupe pas le récepteur)`, null);
  }, 1000);
  setTimeout(() => {
    clearInterval(minuterie);
    const texte = lireJournalNmea();
    if (!texte.trim()) {
      afficherMessage('Journal NMEA : rien reçu du récepteur', 5000);
      return;
    }
    // Sortes de phrases reçues (0.119.0) : pour savoir si le récepteur envoie sa batterie.
    const sortes = sortesDePhrases(texte).map(({ sorte, nombre }) => `${sorte} ×${nombre}`).join(', ');
    const batterie = lignesBatterie(texte);
    afficherMessage(`Journal NMEA : ${texte.trim().split(/\r?\n/).length} lignes. Reçu : ${sortes || 'rien de lisible'}. Batterie : ${batterie.length > 0 ? batterie.join(' | ') : 'rien trouvé'}`, 20000);
    const date = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    const canne = hauteur.trim() ? `_canne-${hauteur.trim().replace(/[^\d.,]/g, '').replace(',', '.')}m` : '';
    telecharger(new Blob([texte], { type: 'text/plain;charset=utf-8' }), `journal-nmea_${date}${canne}.txt`);
  }, duree * 1000 + 1500);
}

/** Point, implantation ou contrôle refusé (0.90.0) : vibration, son grave et message. */
function refuser(texte) {
  vibrer([80, 80, 80]);
  sonRefus();
  afficherMessage(texte, 4000);
}

/** Point rangé dans le levé (ou refusé) : vibration, son et message, puis enregistrement. */
/**
 * Point du Levé chantier (0.175.0) : le libellé (abréviation) donne le nom (P-CH-1, L-T-1-3), l'altitude gardée est
 * le fil d'eau ou le radier quand on le connaît (l'altitude levée reste dans point.chantier.altitudeLevee).
 * Ouvrage en 3 coins : les 3 points sont des points isolés ; au 3e, le cadre (taille, direction) est calculé et gardé.
 */
function prendrePointChantier(leve, stock, nomVoulu, point, attributs) {
  const rect = attributs.forme === 'rect';
  let pointFinal = point;
  let cadre = null;
  let mesures = null;
  if (rect) {
    // 0.377.0 (demande du 30.11) : les 3 coins ne font PAS 3 points ; ils sont gardés dans le cadre en attente,
    // et au 3e coin un seul point est créé au centre, à l'altitude moyenne des 3 coins.
    stock.cadres ??= [];
    cadre = stock.cadres.find((c) => !c.coins && c.libelle === attributs.libelle);
    if (!cadre) stock.cadres.push((cadre = { id: nouvelIdentifiant(), libelle: attributs.libelle, nature: attributs.nature, noms: [], coinsPris: [] }));
    cadre.coinsPris ??= [];
    cadre.coinsPris.push({ est: point.est, nord: point.nord, altitude: point.altitude, gnss: point.gnss });
    noterJournal({ type: 'point', controleRecent: controleRecentIci() });
    if (cadre.coinsPris.length < 3) {
      vibrer(60);
      sonValidation();
      afficherMessage(`Coin ${cadre.coinsPris.length} sur 3 pris`, 2500, { ok: true });
      modifie();
      return;
    }
    try {
      mesures = cadreDeTroisCoins(cadre.coinsPris);
    } catch (erreur) {
      cadre.coinsPris = [];
      refuser(`Cadre impossible : ${erreur.message}. Recommence les 3 coins`);
      modifie();
      return;
    }
    pointFinal = { est: mesures.centre.est, nord: mesures.centre.nord, altitude: mesures.tampon, gnss: point.gnss, ...(point.utilisateur ? { utilisateur: point.utilisateur } : {}) };
  }
  // 0.500.0 (n° 173, calcul validé le 10.12) : arbre levé par 2 ou 3 points autour du tronc : les points pris sont
  // gardés en attente ; au dernier, UN seul point est créé au centre (milieu, ou centre du cercle), à l'altitude moyenne.
  const nbCentre = rect ? 1 : pointsDuTypeLeve(attributs.typeLeve);
  if (nbCentre > 1) {
    if (stock.centreEnCours?.libelle !== attributs.libelle || stock.centreEnCours?.typeLeve !== attributs.typeLeve) stock.centreEnCours = { libelle: attributs.libelle, typeLeve: attributs.typeLeve, points: [] };
    const attente = stock.centreEnCours;
    attente.points.push({ est: point.est, nord: point.nord, altitude: point.altitude });
    if (attente.points.length < nbCentre) {
      noterJournal({ type: 'point', controleRecent: controleRecentIci() });
      vibrer(60);
      sonValidation();
      afficherMessage(`Point ${attente.points.length} sur ${nbCentre} pris`, 2500, { ok: true });
      modifie();
      return;
    }
    delete stock.centreEnCours;
    try {
      const centre = centreDesPoints(attente.points);
      pointFinal = { est: centre.est, nord: centre.nord, altitude: centre.altitude, gnss: point.gnss, ...(point.utilisateur ? { utilisateur: point.utilisateur } : {}) };
      // 0.504.0 (n° 174) : le Ø calculé (2 ou 3 points) est gardé pour tout élément rond ; l'arbre garde aussi « Ø tronc ».
      if (centre.diametre != null) {
        const d = Math.round(centre.diametre * 1000) / 1000;
        attributs = { ...attributs, diametreCalcule: d, ...(attributs.libelle === 'ARB' || libelleChantier(attributs.libelle)?.champs?.includes('typeLeve') ? { diametreTronc: d } : {}) };
      }
    } catch (erreur) {
      refuser(`Centre impossible : ${erreur.message}. Recommence les ${nbCentre} points`);
      modifie();
      return;
    }
  }
  const alt = altitudesDuPoint(pointFinal.altitude, attributs);
  if (attributs.materiau) terrain.materiauxParType = { ...(terrain.materiauxParType ?? {}), [attributs.libelle]: attributs.materiau }; // 0.536.0 (R31)
  const role = rect || nbCentre > 1 ? 'isole' : leveDirect.role;
  const finir = (roleFinal) => {
    const nom = (roleFinal === role && nomVoulu.trim()) || prochainNom(projet, stock, roleFinal, attributs.libelle);
    const resultat = ajouterPointDirect(leve, stock, roleFinal, {
      ...pointFinal, nom, altitude: alt.altitude, chantier: { ...attributs, altitudeLevee: alt.altitudeLevee, filEau: alt.filEau, radier: alt.radier, ...(alt.tampon != null ? { tampon: alt.tampon } : {}) },
    }, nomsDuProjet(projet));
    if (resultat.erreur) {
      if (cadre) cadre.coinsPris = [];
      return rangerPointPris(resultat);
    }
    // 0.377.0 : la profondeur tapée ne sert qu'à CE point (remise à vide après chaque enregistrement).
    terrain.chantier.profondeur = '';
    // 0.489.0 (n° 158) : la remarque aussi ne sert qu'à CE point.
    terrain.chantier.remarque = '';
    retenirReglagesTerrain();
    if (cadre) {
      cadre.noms = [nom];
      delete cadre.coinsPris;
      Object.assign(cadre, { coins: mesures.coins, centre: mesures.centre, longueur: mesures.longueur, largeur: mesures.largeur, direction: mesures.direction, tampon: mesures.tampon, ecartAngleDroit: mesures.ecartAngleDroit });
      resultat.point.chantier.cadre = cadre.id;
      if (mesures.ecartAngleDroit > 3) afficherMessage(`Cadre fini, mais l'angle droit s'écarte de ${mesures.ecartAngleDroit.toFixed(1)}° : vérifie les coins`, 5000);
    }
    rangerPointPris(resultat);
    // 0.377.0 : ouvrage levé au tampon sans profondeur : point gardé, mais on prévient (radier inconnu).
    if (attributs.mode === 'tampon' && attributs.profondeur == null) afficherMessage(`⚠ ${nom} pris sans profondeur : FE inconnu`, 5000);
  };
  controlerPlacePoint(stock, role, pointFinal).then((roleFinal) => {
    if (roleFinal) finir(roleFinal);
    else if (cadre) cadre.coinsPris = [];
  });
}

// ---------------------------------------------------------------------------------------------------------------
// 0.517.0 (n° 185, Expert) : fiche et liste des chambres, tuyaux raccordés (une sortie → une arrivée), pièces posées.
// Les tuyaux sont gardés dans le levé chantier : stock.tuyaux = [{ id, de, a, par: [noms], pieces: [{ id, type, t }] }].
// ---------------------------------------------------------------------------------------------------------------
/** Le levé chantier (objet de projet.autres) qui contient ce point, ou null. */
function chantierDuPoint(point) {
  const leve = projet.leves.find((l) => l.points.some((p) => p.nom === point.nom && p.est === point.est && p.nord === point.nord));
  return leve ? projet.autres.find((a) => a.nature === 'chantier' && a.leveId === leve.id) ?? null : null;
}

/** Vrai si ce point est une chambre à arrivées / sorties, ou une de ses arrivées / sorties : renvoie le nom de la chambre. */
function chambreDuPoint(point) {
  const c = point?.chantier;
  if (!c) return null;
  if (c.raccord) return c.raccord.ouvrage;
  return lireLibellesChantier().find((l) => l.abreviation === c.libelle)?.champs.includes('arrivees') ? point.nom : null;
}

/** Données de la fenêtre « Chambres » pour ce levé chantier (relues après chaque changement). */
function donneesChambres(stock) {
  const points = pointsDuLeve(stock.leveId);
  const libelles = lireLibellesChantier();
  const tuyaux = nettoyerTuyaux(stock.tuyaux, new Set(points.map((p) => p.nom)));
  const parNom = new Map(points.map((p) => [p.nom, p]));
  return {
    chambres: chambresDuLeve(points, { estOuvrage: (a) => Boolean(libelles.find((l) => l.abreviation === a)?.champs.includes('arrivees')), photos: stock.photos ?? [], tuyaux }),
    // 0.520.0 (n° 188) : texte du tuyau avec la pente de chaque tronçon ; pièces avec leur FE (tapé ou calculé).
    tuyaux: tuyaux.map((t) => {
      const d = dessinDuTuyau(t, parNom);
      const pentes = (d?.troncons ?? []).length > 1 ? d.troncons.filter((tr) => tr.pente != null).map((tr) => `${tr.pente.toFixed(1)} %`).join(' puis ') : '';
      return {
        id: t.id, de: t.de, a: t.a, texte: [d?.texte, pentes].filter(Boolean).join(' · '),
        // Vrai si un bout au moins est l'arrivée / la sortie d'une chambre (le tuyau est alors dans la fiche de la chambre).
        deChambre: [t.de, t.a].some((n) => parNom.get(n)?.chantier?.raccord),
        pieces: (d?.pieces ?? []).map((p) => ({ id: p.id, texte: p.texte, fe: p.fe, feCalcule: p.feCalcule, profondeur: p.profondeur, profondeurCalculee: p.profondeurCalculee })),
      };
    }),
    // Pièces posées au doigt, pour les exports (CSV, PDF).
    pieces: tuyaux.flatMap((t) => (dessinDuTuyau(t, parNom)?.pieces ?? []).map((p) => ({ ...p, tuyau: `${t.de} → ${t.a}`, nature: parNom.get(t.de)?.chantier?.nature ?? '' }))),
    nomLeve: stock.nom ?? '',
  };
}

/** Raccorde deux points (une sortie et une arrivée) par un tuyau ; par : pièces levées touchées en chemin. Renvoie '' ou le refus. */
function raccorderTuyau(stock, nom1, nom2, par = []) {
  const v = verifierRaccordement(pointsDuLeve(stock.leveId), stock.tuyaux, nom1, nom2);
  if (v.erreur) return v.erreur;
  // Le tracé va de la sortie vers l'arrivée : les pièces touchées sont remises dans ce sens.
  const id = nouvelIdentifiant();
  stock.tuyaux = [...(stock.tuyaux ?? []), { id, de: v.de, a: v.a, par: v.de === nom1 ? [...par] : [...par].reverse(), pieces: [] }];
  // 0.536.0 (n° 201 R33) : « ↶ Retirer » juste après défait ce Relier (tant qu'aucun point n'a été levé depuis).
  derniereActionLever = { sorte: 'relier', stockId: stock.id, tuyauId: id, texte: `${v.de} → ${v.a}`, nbPoints: pointsDuLeve(stock.leveId).length };
  modifie();
  return '';
}
let derniereActionLever = null; // 0.536.0 (n° 201 R33) : dernier Relier, que « ↶ Retirer » peut défaire

/** 0.536.0 (n° 201 R33) : Relier à défaire par « ↶ Retirer » (le dernier geste, aucun point levé depuis), sinon null. */
function relierADefaire() {
  const a = derniereActionLever;
  const stock = a ? projet.autres.find((x) => x.id === a.stockId) : null;
  if (!a || !stock || stock !== stockEnCours() || !(stock.tuyaux ?? []).some((t) => t.id === a.tuyauId) || pointsDuLeve(stock.leveId).length !== a.nbPoints) return null;
  return { stock, ...a };
}

/** Ouvre la fenêtre « Chambres » du levé chantier : une seule chambre (seule = son nom) ou toutes. */
function ouvrirChambres(stock, seule = null) {
  if (!stock) return;
  const leTuyau = (id) => (stock.tuyaux ?? []).find((t) => t.id === id);
  const fichier = (contenu) => nomFichierExport(cartoucheActif(projet)?.affaire || nomDeFichierProjet(projet), contenu);
  ouvrirFenetreChambres({
    lire: () => donneesChambres(stock),
    seule,
    lectureSeule: !aAcces('expert'),
    actions: {
      lier: (nom, autre) => {
        if (refuserEnLectureSeule()) return 'projet en lecture seule';
        const refus = raccorderTuyau(stock, nom, autre);
        // 0.537.0 (n° 201 R32) : contre-pente signalée aussi quand on relie depuis la fenêtre Chambres.
        const dessin = refus ? null : dessinDuTuyau(stock.tuyaux.at(-1), new Map(pointsDuLeve(stock.leveId).map((p) => [p.nom, p])));
        if (dessin?.contrePente) afficherMessage(`⚠ Contre-pente : ${stock.tuyaux.at(-1).de} → ${stock.tuyaux.at(-1).a} : le FE de l'entrée est plus haut que celui de la sortie`, 6000);
        return refus;
      },
      detacher: (id) => {
        if (refuserEnLectureSeule()) return 'projet en lecture seule';
        stock.tuyaux = (stock.tuyaux ?? []).filter((t) => t.id !== id);
        modifie();
        return '';
      },
      // 0.520.0 (n° 188) : une pièce se pose en touchant le tuyau sur le plan (plus de répartition à égale distance).
      poserPiece: () => commencerPosePiece(stock),
      retirerPiece: (id, idPiece) => {
        const t = leTuyau(id);
        if (!t || refuserEnLectureSeule()) return 'projet en lecture seule';
        t.pieces = (t.pieces ?? []).filter((p) => p.id !== idPiece);
        modifie();
        return '';
      },
      raccorderSurPlan: (nom) => commencerRaccordementPlan(stock, nom),
      voir: (nom) => {
        const point = pointsDuLeve(stock.leveId).find((p) => p.nom === nom);
        if (point) montrerFichePoint(point);
      },
      csv: () => telecharger(new Blob(['﻿', csvDesChambres(donneesChambres(stock).chambres, donneesChambres(stock).pieces)], { type: 'text/csv;charset=utf-8' }), `${fichier('chambres')}.csv`),
      pdf: async () => {
        const { pdfDesChambres } = await import('./export/pdf-chambres.js');
        telecharger(pdfDesChambres(donneesChambres(stock).chambres, { pieces: donneesChambres(stock).pieces, affaire: cartoucheActif(projet)?.affaire ?? '', leve: stock.nom ?? '', date: new Date().toLocaleDateString('fr-CH') }), `${fichier('chambres')}.pdf`);
      },
    },
  });
}

// « Raccorder sur le plan » : on touche une sortie, puis (pièces levées en chemin, puis) une arrivée ; ✕ pour finir.
let photoNordEnAttente = null; // 0.517.0 : { nord, cap, boussole } de la fenêtre « Photo vers le Nord », pour la photo qui suit
// (raccordementPlan, insertionSurPlan, posePiece : déclarés plus haut, 0.539.0)
/** 0.539.0 (n° 203) : vrai pendant un outil du crayon qui demande de toucher le plan (le plan ne suit plus le GNSS). */
function outilDuPlanEnCours() {
  return Boolean(raccordementPlan || posePiece || insertionSurPlan);
}
function barreRaccordement() {
  let barre = document.querySelector('#barre-raccorder');
  envoyerImplantationAuPlan();
  if (!raccordementPlan && !posePiece && !insertionSurPlan) {
    barre?.remove();
    return;
  }
  if (!barre) {
    barre = document.createElement('div');
    barre.id = 'barre-raccorder';
    barre.className = 'barre-raccorder';
    barre.setAttribute('role', 'status');
    barre.addEventListener('click', (evenement) => {
      const action = evenement.target.closest('[data-action]')?.dataset.action;
      if (action === 'finir-ici') finirRaccordementIci();
      if (action !== 'finir-raccorder') return;
      raccordementPlan = null;
      posePiece = null;
      insertionSurPlan = null;
      barreRaccordement();
    });
    document.body.append(barre);
  }
  if (insertionSurPlan) {
    barre.innerHTML = '<span>Point entre 2 points : touche la ligne à l\'endroit du point</span><button type="button" data-action="finir-raccorder" aria-label="Finir : point entre 2 points">✕</button>';
    return;
  }
  if (posePiece) {
    barre.innerHTML = '<span>Pièce : touche le tuyau à l\'endroit de la pièce (ou une pièce pour la modifier)</span><button type="button" data-action="finir-raccorder" aria-label="Finir de poser des pièces">✕</button>';
    return;
  }
  const r = raccordementPlan;
  const dernier = r.par.at(-1);
  const texte = r.premier ? `${r.premier}${r.par.length ? ` → ${r.par.join(' → ')}` : ''} : touche la suite` : 'Relier : touche le 1er bout (sortie, entrée, grille, pièce…), puis l\'autre';
  // 0.520.0 (n° 188) : le tuyau peut finir sur un point levé (grille, té, cap de vanne…) : bouton « Finir sur … ».
  barre.innerHTML = `<span>${echapper(texte)}</span>${dernier ? `<button type="button" class="finir-ici" data-action="finir-ici">Finir sur ${echapper(dernier)}</button>` : ''}<button type="button" data-action="finir-raccorder" aria-label="Finir de raccorder">✕</button>`;
}
function commencerRaccordementPlan(stock, premier = null) {
  if (refuserEnLectureSeule()) return;
  fermerFichePoint();
  posePiece = null;
  raccordementPlan = { stockId: stock.id, premier, par: [] };
  barreRaccordement();
}
/** Fait le tuyau du 1er bout au 2e (par : points levés en chemin) et le dit. Vrai si c'est fait. */
async function finirTuyauSurPlan(stock, r, fin, par) {
  // 0.534.0 (n° 199) : une chambre touchée (ses arrivées / sorties sont cachées) : Topo prend la mieux orientée.
  const bouts = await choisirBoutsParDirection(stock, r.premier, fin, par);
  if (!bouts) return false;
  const refus = raccorderTuyau(stock, bouts.debut, bouts.fin, par);
  if (refus) afficherMessage(`Pas relié : ${refus}`, 4000);
  else {
    const tuyau = stock.tuyaux.at(-1);
    const dessin = dessinDuTuyau(tuyau, new Map(pointsDuLeve(stock.leveId).map((p) => [p.nom, p])));
    const pente = dessin?.troncons?.[0]?.pente;
    // 0.537.0 (n° 201 R32) : contre-pente (le FE remonte de la sortie vers l'entrée) : message d'alerte, plus long.
    if (dessin?.contrePente) afficherMessage(`⚠ Contre-pente : ${bouts.debut} → ${bouts.fin}${Number.isFinite(pente) && (tuyau.par ?? []).length === 0 ? ` (${pente.toFixed(1)} %)` : ''} : le FE de l'entrée est plus haut que celui de la sortie`, 6000);
    else afficherMessage(`${bouts.debut} relié à ${bouts.fin}${Number.isFinite(pente) && (tuyau.par ?? []).length === 0 ? ` · ${pente.toFixed(1)} %` : ''}`, 3000, { ok: true });
    Object.assign(r, { premier: null, par: [] });
  }
  barreRaccordement();
  return !refus;
}

/** Vrai si ce point du levé est une chambre qui a des arrivées / sorties (elles sont cachées sur le plan). */
function aDesRaccords(points, nom) {
  return points.some((p) => p.chantier?.raccord?.ouvrage === nom);
}

/**
 * 0.534.0 (n° 199, maquette validée le 11.12) : les deux bouts d'un tuyau touchés sur le plan ; une chambre à arrivées /
 * sorties est remplacée par celle (libre) dont la direction est la plus proche de celle du tuyau (vers le 1er point en
 * chemin, sinon vers l'autre bout). En cas de doute, le schéma de la chambre est montré pour choisir.
 * Renvoie { debut, fin } (noms) ou null (abandonné).
 */
async function choisirBoutsParDirection(stock, debut, fin, par) {
  const points = pointsDuLeve(stock.leveId);
  const parNom = new Map(points.map((p) => [p.nom, p]));
  const sensDe = (nom) => parNom.get(nom)?.chantier?.raccord?.sens ?? null;
  let nomDebut = debut, nomFin = fin;
  if (aDesRaccords(points, debut)) {
    const vers = parNom.get(par[0] ?? fin);
    // La chambre de départ donne une sortie (ou un départ) ; si elle n'en a plus de libre, une arrivée (touchée à l'envers).
    const voulus = sensDe(fin) ? sensDeLAutreBout(sensDe(fin)) : ['sortie', 'depart'];
    let libres = raccordsLibres(points, stock.tuyaux, debut, voulus);
    if (!libres.length && !sensDe(fin)) libres = raccordsLibres(points, stock.tuyaux, debut, ['arrivee']);
    nomDebut = await choisirRaccordDeChambre(stock, debut, vers, libres, voulus);
    if (!nomDebut) return null;
  }
  if (aDesRaccords(points, fin)) {
    const vers = parNom.get(par.at(-1) ?? nomDebut);
    const voulus = sensDe(nomDebut) ? sensDeLAutreBout(sensDe(nomDebut)) : ['arrivee', 'depart'];
    nomFin = await choisirRaccordDeChambre(stock, fin, vers, raccordsLibres(points, stock.tuyaux, fin, voulus), voulus);
    if (!nomFin) return null;
  }
  return { debut: nomDebut, fin: nomFin };
}

/** L'arrivée / la sortie de la chambre « chambre » à relier vers le point « vers » : la mieux orientée, sinon on demande. */
async function choisirRaccordDeChambre(stock, chambre, vers, libres, voulus) {
  const centre = pointsDuLeve(stock.leveId).find((p) => p.nom === chambre);
  const choix = centre && vers ? raccordLePlusProche(centre, vers, libres) : { doute: true, candidats: libres.map((l) => ({ nom: l.nom, ecart: null })) };
  if (choix.nom) return choix.nom;
  return demanderRaccordSurSchema(stock, chambre, choix.candidats ?? [], voulus);
}

/** Fenêtre « P-EU-CH-2 : quelle arrivée ? » : le schéma de la chambre et un bouton par arrivée / sortie libre. */
function demanderRaccordSurSchema(stock, chambre, candidats, voulus) {
  const d = donneesEditeurChambre(stock, chambre);
  const mot = voulus.includes('sortie') ? 'quelle sortie' : voulus.includes('arrivee') ? 'quelle entrée' : 'quel départ';
  return new Promise((resoudre) => {
    document.querySelector('dialog.fenetre-choix-raccord')?.remove();
    const fenetre = document.createElement('dialog');
    fenetre.className = 'fenetre-choix-raccord';
    const ligne = (c) => {
      const r = d?.raccords.find((x) => x.nom === c.nom);
      const detail = [r?.diametre != null ? `Ø${r.diametre}${r.materiau ? ` ${r.materiau}` : ''}` : r?.materiau, r?.fe != null && r.sens !== 'depart' ? `FE ${formaterNombre(r.fe)}` : '', c.ecart != null ? `écart ${Math.round(c.ecart)}°` : ''].filter(Boolean).join(' · ');
      return `<button type="button" class="bouton-secondaire ligne-choix-raccord" data-nom="${echapper(c.nom)}"><b>${echapper(r?.court ?? c.nom)}</b><small>${echapper(detail)}</small></button>`;
    };
    fenetre.innerHTML = `<header class="titre-editeur"><b>${echapper(chambre)} : ${mot} ?</b><button type="button" data-action="fermer" aria-label="Fermer">✕</button></header>
      ${d ? `<div class="schema-chambre-mini">${svgSchemaChambre(d)}</div>` : ''}
      <div class="choix-raccord">
        ${candidats.length ? `<p>Touche ${voulus.includes('sortie') ? 'la sortie' : voulus.includes('arrivee') ? 'l\'entrée' : 'le départ'} à relier</p>${candidats.map(ligne).join('')}` : `<p>Aucune ${voulus.includes('sortie') ? 'sortie' : voulus.includes('arrivee') ? 'entrée' : 'départ'} libre dans cette chambre</p>`}
        ${aAcces('expert') ? `<button type="button" class="bouton-secondaire" data-action="nouvelle">＋ Nouvelle ${voulus.includes('sortie') ? 'sortie' : voulus.includes('arrivee') ? 'entrée' : 'départ'} (éditer la chambre)</button>` : ''}
      </div>`;
    const finir = (nom) => {
      fenetre.close();
      fenetre.remove();
      resoudre(nom);
    };
    fenetre.addEventListener('click', (evenement) => {
      const bouton = evenement.target.closest('[data-nom]');
      // Toucher une arrivée / sortie sur le schéma la choisit aussi (si elle est libre et du bon sens).
      const surSchema = evenement.target.closest('.touche-tuyau[data-raccord]')?.dataset.raccord;
      if (bouton) finir(bouton.dataset.nom);
      else if (surSchema && candidats.some((c) => c.nom === surSchema)) finir(surSchema);
      else if (evenement.target.closest('[data-action="nouvelle"]')) {
        finir(null);
        raccordementPlan = null;
        barreRaccordement();
        ouvrirEditeur(stock, chambre);
      } else if (evenement.target.closest('[data-action="fermer"]')) finir(null);
    });
    fenetre.addEventListener('cancel', (evenement) => {
      evenement.preventDefault();
      finir(null);
    });
    document.body.append(fenetre);
    fenetre.showModal();
  });
}
/** « Finir sur … » : le dernier point levé touché devient le bout du tuyau. */
function finirRaccordementIci() {
  const r = raccordementPlan;
  const stock = r ? projet.autres.find((a) => a.id === r.stockId) : null;
  if (!stock || !r.premier || !r.par.length) return;
  finirTuyauSurPlan(stock, r, r.par.at(-1), r.par.slice(0, -1));
}
/** 0.539.0 (n° 203) : noms des premiers et derniers points des lignes de tuyau / fourreau du levé. */
function boutsDesLignesDeTuyau(stock) {
  return new Set((stock.lignesRupture ?? []).filter((l) => ['TUY', 'FOUR'].includes(l.libelle) && l.noms.length).flatMap((l) => [l.noms[0], l.noms.at(-1)]));
}
/**
 * 0.539.0 (n° 203) : au 1er toucher de « Relier », le plan cadre le point touché et les ouvrages voisins (chambres,
 * grilles, pièces, bouts de tuyau à moins de 80 m, les 4 plus proches), pour que l'autre bout soit visible et touchable.
 */
function cadrerSurVoisins(stock, point) {
  const points = pointsDuLeve(stock.leveId);
  const bouts = boutsDesLignesDeTuyau(stock);
  const ouvrages = points.filter((p) => p !== point && p.chantier && !p.chantier.raccord && (aDesRaccords(points, p.nom) || ['CH', 'GRIL'].includes(p.chantier.libelle) || bouts.has(p.nom)));
  const voisins = ouvrages.map((p) => ({ p, d: Math.hypot(p.est - point.est, p.nord - point.nord) }))
    .filter((v) => v.d <= 80).sort((a, b) => a.d - b.d).slice(0, 4).map((v) => v.p);
  plan.cadrerSur([point, ...voisins], 15, { libre: true, marge: 90 });
}
/** Un point touché pendant « Raccorder sur le plan ». Vrai si le toucher a servi (pas de fiche du point). */
function toucherPourRaccorder(point) {
  const r = raccordementPlan;
  const stock = r ? projet.autres.find((a) => a.id === r.stockId) : null;
  if (!stock) {
    raccordementPlan = null;
    barreRaccordement();
    return false;
  }
  const duLeve = point ? pointsDuLeve(stock.leveId).find((p) => p.nom === point.nom && p.est === point.est && p.nord === point.nord) : null;
  if (!duLeve?.chantier) {
    afficherMessage('Touche un point de ce levé', 3000);
    return true;
  }
  if (!r.premier) {
    r.premier = duLeve.nom;
    cadrerSurVoisins(stock, duLeve);
  } else if (duLeve.nom === r.premier) Object.assign(r, { premier: null, par: [] }); // retouché : on recommence
  // Une arrivée, une sortie, un départ, ou (0.534.0, n° 199) une chambre qui en a : le tuyau finit là.
  else if (duLeve.chantier.raccord || aDesRaccords(pointsDuLeve(stock.leveId), duLeve.nom)) {
    finirTuyauSurPlan(stock, r, duLeve.nom, r.par);
    return true;
  }
  else if (r.par.at(-1) === duLeve.nom) { // touché deux fois : il finit là
    finirTuyauSurPlan(stock, r, duLeve.nom, r.par.slice(0, -1));
    return true;
  }
  // 0.539.0 (n° 203) : le bout d'une ligne de tuyau / fourreau levée : le tuyau finit là (branchement levé en ligne
  // raccordé à l'entrée d'une chambre).
  else if (boutsDesLignesDeTuyau(stock).has(duLeve.nom)) {
    finirTuyauSurPlan(stock, r, duLeve.nom, r.par);
    return true;
  }
  // Un point levé : une pièce en chemin (coude, Y…), ou le bout du tuyau avec « Finir sur … ».
  else if (!r.par.includes(duLeve.nom)) r.par.push(duLeve.nom);
  barreRaccordement();
  return true;
}

/** 0.539.0 (n° 203) : lignes d'un levé où l'on peut insérer un point (au moins 2 points, pas de talus). */
function lignesPourInsertion(stock) {
  return (stock.lignesRupture ?? []).map((l, i) => ({ l, i })).filter(({ l }) => !l.talus && l.noms.length >= 2);
}
/**
 * 0.539.0 (n° 203) : « Point entre 2 points » : le segment de ligne le plus proche du toucher (à la tolérance près) est
 * allumé sur le plan, puis on confirme. Vrai si le toucher a servi.
 */
async function toucherPourInsertion(sousLeDoigt) {
  // Un stock / terrain (projet.surfaces) ou un levé libre / chantier (projet.autres).
  const stock = insertionSurPlan ? [...projet.surfaces, ...projet.autres].find((a) => a.id === insertionSurPlan.stockId) : null;
  if (!stock || !sousLeDoigt?.terrain) {
    insertionSurPlan = null;
    barreRaccordement();
    return false;
  }
  const parNom = new Map(pointsDuLeve(stock.leveId).map((p) => [p.nom, p]));
  const trouve = segmentDeLigneTouche(lignesPourInsertion(stock).map(({ l, i }) => ({ rang: i, noms: l.noms, fermee: l.fermee })), parNom, sousLeDoigt.terrain, (sousLeDoigt.tolerance ?? 0.5) * 1.5);
  if (!trouve) {
    afficherMessage('Touche une ligne du levé, entre deux de ses points', 3000);
    return true;
  }
  const ligne = stock.lignesRupture[trouve.rang];
  insertionSurPlan.segment = { a: parNom.get(trouve.apres), b: parNom.get(trouve.avant) };
  envoyerImplantationAuPlan();
  requestAnimationFrame(() => plan.rafraichirImplantation()); // après la fin du geste (le plan ne redessine pas pendant)
  const choix = await demanderChoix({
    titre: 'Point entre 2 points',
    texte: `${nomDeLigne(ligne, trouve.rang)} : entre ${trouve.apres} et ${trouve.avant} ?`,
    boutons: [
      { cle: 'oui', texte: 'Oui, lever entre ces 2 points', principal: true },
      { cle: 'autre', texte: 'Toucher un autre endroit' },
      { cle: 'annuler', texte: 'Retour' },
    ],
    enBas: true, // la ligne en surbrillance reste visible au-dessus
  });
  if (!insertionSurPlan) return true;
  insertionSurPlan.segment = null;
  envoyerImplantationAuPlan();
  plan.rafraichirImplantation();
  if (choix === 'autre') {
    barreRaccordement();
    return true;
  }
  insertionSurPlan = null;
  barreRaccordement();
  if (choix !== 'oui') return true;
  const insertion = commencerInsertion(stock, trouve.rang, trouve.apres);
  if (!insertion) return true;
  // Comme « Continuer une ligne » : le type choisi devient celui de la ligne.
  if (stock.nature === 'chantier') terrain.chantier.libelle = ligne.libelle ?? terrain.chantier.libelle;
  else terrain.libelleLigne = ligne.libelle ?? '';
  fixerRoleLeve('ligne');
  retenirReglagesTerrain();
  modifie();
  afficherMessage(`Le prochain point se range entre ${insertion.apres} et ${insertion.avant}`, 4000);
  return true;
}

// 0.520.0 (n° 188, réponses 9 et 10) : « Poser une pièce » : on touche un tuyau sur le plan, la pièce est posée à cet
// endroit (part t du tracé) ; une pièce déjà posée touchée = la modifier ou la retirer.
function commencerPosePiece(stock) {
  if (refuserEnLectureSeule()) return;
  fermerFichePoint();
  raccordementPlan = null;
  posePiece = { stockId: stock.id };
  barreRaccordement();
}
/** Fiche d'une pièce posée (nouvelle ou à modifier). Renvoie la pièce lue, 'supprimer', ou null (fermée). */
async function demanderPiece(piece, tuyau, dessin) {
  const bout = (nom) => pointsDuLeve(projet.autres.find((a) => a.id === posePiece?.stockId)?.leveId).find((p) => p.nom === nom)?.chantier;
  const ancienne = Boolean(piece.id);
  const calcule = dessin?.pieces.find((p) => p.id === piece.id);
  const saisie = await demanderChamps({
    titre: ancienne ? `Pièce : ${texteDeLaPiece(piece)}` : 'Nouvelle pièce sur le tuyau',
    note: dessin?.texte ? { texte: `${tuyau.de} → ${tuyau.a} · ${dessin.texte}`, ton: 'ok' } : null,
    champs: [
      { cle: 'type', titre: 'Pièce', choix: PIECES_TUYAU.map(([cle, nom]) => [cle, nom]), valeur: piece.type ?? 'y' },
      { cle: 'diametre', titre: 'Ø (mm)', clavier: 'numero', valeur: String(piece.diametre ?? bout(tuyau.de)?.diametre ?? bout(tuyau.a)?.diametre ?? '') },
      { cle: 'diametreApres', titre: 'Ø après la réduction (mm)', clavier: 'numero', valeur: String(piece.diametreApres ?? ''), visibleSi: { cle: 'type', valeur: 'reduction' } },
      { cle: 'angle', titre: 'Angle du coude', choix: [['', '—'], ['15', '15°'], ['30', '30°'], ['45', '45°'], ['90', '90°']], valeur: String(piece.angle ?? ''), visibleSi: { cle: 'type', valeur: 'coude' } },
      { cle: 'materiau', titre: 'Matériau', choix: [['', '—'], ...lireListesChantier().materiau.map((m) => [m, m])], valeur: piece.materiau ?? bout(tuyau.de)?.materiau ?? '' },
      { cle: 'fe', titre: 'FE (altitude, facultatif)', clavier: 'chiffres', valeur: Number.isFinite(piece.fe) ? formaterNombre(piece.fe) : '', exemple: calcule?.fe != null && calcule.feCalcule ? `calculé : ${formaterNombre(calcule.fe)}` : 'vide = calculé sur le tuyau' },
      // 0.523.0 (n° 189) : selon le chantier, on connaît le FE, le dessus ou la profondeur : tout est facultatif.
      { cle: 'dessus', titre: 'Dessus / terrain (altitude, facultatif)', clavier: 'chiffres', valeur: Number.isFinite(piece.dessus) ? formaterNombre(piece.dessus) : '' },
      { cle: 'profondeur', titre: 'Profondeur (m, facultatif)', clavier: 'chiffres', valeur: Number.isFinite(piece.profondeur) ? String(piece.profondeur) : '', exemple: 'dessus − profondeur = FE' },
      { cle: 'remarque', titre: 'Remarque', valeur: piece.remarque ?? '' },
      ...(ancienne ? [{ cle: 'retirer', titre: 'Cette pièce', choix: [['', 'La garder'], ['oui', 'La retirer du tuyau']], valeur: '' }] : []),
    ],
  });
  if (!saisie) return null;
  if (saisie.retirer === 'oui') return 'supprimer';
  const lu = lirePiece(saisie);
  if (lu.erreur) {
    afficherMessage(`Pièce pas enregistrée : ${lu.erreur}`, 4000);
    return null;
  }
  return lu.piece;
}
/** Un toucher du plan pendant « Poser une pièce ». Vrai si le toucher a servi. */
function toucherPourPiece(sousLeDoigt) {
  const stock = posePiece ? projet.autres.find((a) => a.id === posePiece.stockId) : null;
  if (!stock || !sousLeDoigt?.terrain) {
    posePiece = null;
    barreRaccordement();
    return false;
  }
  const parNom = new Map(pointsDuLeve(stock.leveId).map((p) => [p.nom, p]));
  const tolerance = (sousLeDoigt.tolerance ?? 0.5) * 1.5;
  let trouve = null;
  for (const tuyau of stock.tuyaux ?? []) {
    const dessin = dessinDuTuyau(tuyau, parNom);
    if (!dessin) continue;
    const { t, distance } = partSurTrace(dessin.sommets, sousLeDoigt.terrain);
    if (distance <= tolerance && (!trouve || distance < trouve.distance)) trouve = { tuyau, dessin, t, distance };
  }
  if (!trouve) {
    afficherMessage('Touche un tuyau relié (le trait entre deux chambres)', 3000);
    return true;
  }
  const { tuyau, dessin, t } = trouve;
  // Une pièce déjà posée sous le doigt : on la modifie.
  const dessous = dessin.pieces.find((p) => Math.hypot(p.est - sousLeDoigt.terrain.est, p.nord - sousLeDoigt.terrain.nord) <= tolerance);
  const ancienne = dessous ? tuyau.pieces.find((p) => p.id === dessous.id) : null;
  if (!ancienne && (t < 0.02 || t > 0.98)) {
    afficherMessage('Trop près du bout du tuyau : touche le tuyau plus loin', 3000);
    return true;
  }
  demanderPiece(ancienne ?? { t }, tuyau, dessin).then((reponse) => {
    if (!reponse || refuserEnLectureSeule()) return;
    if (reponse === 'supprimer') tuyau.pieces = tuyau.pieces.filter((p) => p.id !== ancienne.id);
    else if (ancienne) tuyau.pieces = tuyau.pieces.map((p) => (p.id === ancienne.id ? { id: p.id, t: p.t, ...reponse } : p));
    else tuyau.pieces = [...(tuyau.pieces ?? []), { id: nouvelIdentifiant(), t: Math.round(t * 10000) / 10000, ...reponse }].sort((x, y) => x.t - y.t);
    modifie();
    afficherMessage(reponse === 'supprimer' ? 'Pièce retirée' : `${texteDeLaPiece(reponse)} ${ancienne ? 'modifié' : 'posé'} sur le tuyau`, 2500, { ok: true });
  });
  return true;
}

/** 0.516.0 (n° 185) : chambres du levé qui peuvent avoir des arrivées / sorties (case du type), la dernière levée en premier. */
function ouvragesARaccords(stock) {
  const libelles = lireLibellesChantier();
  return pointsDuLeve(stock.leveId).filter((p) => p.chantier && !p.chantier.raccord && libelles.find((l) => l.abreviation === p.chantier.libelle)?.champs.includes('arrivees')).reverse();
}

// 0.519.0 (n° 186) : « Lever la direction » lancé depuis l'éditeur de chambre : le tuyau rempli dans l'éditeur attend le
// prochain point levé (sa direction). { stockId, ouvrage (nom de la chambre), raccord, nature }.
let raccordArme = null;

/**
 * 0.519.0 (n° 186, Expert) : bandeau de la chambre dans Lever : { ouvrages (points des chambres, la dernière d'abord),
 * ouvrage (celle du tuyau qui attend, sinon la dernière levée), arme (le tuyau qui attend sa direction, ou null),
 * sens } ; null hors Expert, ou si le type en cours n'a pas d'arrivées / sorties et qu'aucun tuyau n'attend.
 */
// 0.538.0 (n° 201 R24) : vrai après un changement de type : le bouton « Éditer la chambre » du bandeau (qui montre la
// dernière chambre levée) est caché jusqu'au prochain point.
let boutonChambreCache = false;

function raccordEnCours(stock) {
  if (!stock || stock.nature !== 'chantier' || !aAcces('expert')) return null;
  const ouvrages = ouvragesARaccords(stock);
  const arme = raccordArme && raccordArme.stockId === stock.id && ouvrages.some((p) => p.nom === raccordArme.ouvrage) ? raccordArme : null;
  if (!arme) {
    if (leveDirect.role !== 'isole') return null;
    if (!lireLibellesChantier().find((l) => l.abreviation === terrain.chantier.libelle)?.champs.includes('arrivees')) return null;
  }
  const ouvrage = (arme ? ouvrages.find((p) => p.nom === arme.ouvrage) : null) ?? ouvrages[0] ?? null;
  return { ouvrages, ouvrage, arme, sens: arme ? arme.raccord.sens : '' };
}

/** Rayon (m) du bord d'une chambre ronde : la moitié du Ø calculé (levée par 2 ou 3 points), sinon le cercle de 60 cm du plan. */
function rayonDeLOuvrage(point) {
  const d = point?.chantier?.diametreCalcule;
  return Number.isFinite(d) && d > 0 ? d / 2 : RAYON_TAMPON_ROND;
}

/** Le bord d'une chambre pour les calculs : { centre, coins } (carrée, cadre à 3 coins) ou { centre, rayon } (ronde). */
function bordDeLOuvrage(stock, ouvrage) {
  const cadre = ouvrage.chantier.cadre ? (stock.cadres ?? []).find((c) => c.id === ouvrage.chantier.cadre) : null;
  return cadre?.coins ? { centre: ouvrage, coins: cadre.coins } : { centre: ouvrage, rayon: rayonDeLOuvrage(ouvrage) };
}

/**
 * Tuyau à prendre maintenant (sa direction) : null (on lève autre chose), { erreur } ou { ouvrage, tampon, raccord, nature }.
 * Vérifié avant de lire le GNSS : tampon de la chambre connu (gravitaire : FE = tampon − profondeur).
 */
function raccordAPrendre(stock) {
  const enCours = raccordEnCours(stock);
  if (!enCours?.arme) return null;
  const tampon = tamponDeLOuvrage(enCours.ouvrage);
  if (tampon == null && enCours.arme.raccord.sens !== 'depart') return { erreur: `altitude du tampon de ${enCours.ouvrage.nom} inconnue (chambre levée au FE sans profondeur)` };
  return { ouvrage: enCours.ouvrage, tampon, raccord: enCours.arme.raccord, nature: enCours.arme.nature };
}

/**
 * Crée le point d'un tuyau sur le bord de la chambre (0.516.0 ; 0.519.0 : aussi posé sur le schéma, et « départ »).
 * bord : { est, nord } ; raccord : lu par lireSaisieDeLEditeur ; base : ce que garde le point (GNSS…) ;
 * vise : le point levé vers le tuyau (sinon le tuyau est noté « posé sur le schéma »). Altitude = FE du tuyau
 * (tampon − profondeur, validé le 10.12) ; un départ sans fil d'eau prend l'altitude du tampon. Renvoie { point } ou { erreur }.
 */
function creerRaccord(leve, stock, ouvrage, bord, { raccord, nature, tampon }, base = {}, { nom = '', vise = null } = {}) {
  const mm = (v) => Math.round(v * 1000) / 1000;
  const numero = numeroDuRaccord(ouvrage.nom, raccord.sens, nomsDuProjet(projet));
  const depart = raccord.sens === 'depart';
  const filEau = depart ? null : mm(filEauDuRaccord(tampon, raccord.profondeur));
  const { sens, principale = false, chute = false, profondeur, diametre, materiau, remarque, fourreaux, disposition } = raccord;
  const chantier = {
    libelle: ouvrage.chantier.libelle, libelleNom: ouvrage.chantier.libelleNom ?? '', nature: nature || ouvrage.chantier.nature || '',
    raccord: { ouvrage: ouvrage.nom, sens, lettre: SENS_RACCORD[sens][0], numero, principale, chute, ...(fourreaux ? { fourreaux } : {}), ...(disposition ? { disposition } : {}), ...(vise ? { vise } : { pose: 'schema' }) },
    ...(profondeur != null ? { profondeur } : {}), ...(diametre != null ? { diametre } : {}), ...(materiau ? { materiau } : {}), ...(remarque ? { remarque } : {}),
    ...(base.altitude != null ? { altitudeLevee: base.altitude } : {}), filEau, radier: null,
  };
  const altitude = depart ? tampon ?? ouvrage.altitude : filEau;
  const resultat = ajouterPointDirect(leve, stock, 'isole', { ...base, est: mm(bord.est), nord: mm(bord.nord), altitude, nom: nom || nomDuRaccord(ouvrage.nom, sens, numero), chantier }, nomsDuProjet(projet));
  // Une seule arrivée principale et une seule sortie principale par chambre.
  if (!resultat.erreur && principale) uneSeulePrincipale(leve, resultat.point);
  return resultat;
}
function uneSeulePrincipale(leve, point) {
  const r = point.chantier.raccord;
  for (const p of leve.points) {
    if (p !== point && p.chantier?.raccord?.ouvrage === r.ouvrage && p.chantier.raccord.sens === r.sens) p.chantier.raccord.principale = false;
  }
}

/**
 * 0.516.0 (n° 185, réponses du 10.12) : arrivée ou sortie d'une chambre. Le point levé donne la DIRECTION du tuyau ;
 * le point gardé est sur le bord de la chambre, du centre vers cette direction. 0.519.0 : le tuyau vient de l'éditeur
 * de chambre (« Lever la direction »), qui se rouvre une fois le point pris.
 */
function prendreRaccord(leve, stock, nomVoulu, point, { ouvrage, tampon, raccord, nature }) {
  let bord;
  try {
    bord = pointSurContour(bordDeLOuvrage(stock, ouvrage), point);
  } catch (erreur) {
    refuser(`Point refusé : ${erreur.message}`);
    return;
  }
  // Un nom tapé à la main est gardé ; le nom proposé pour un autre point (écran pas encore redessiné) ne l'est pas.
  const tape = nomVoulu.trim();
  const numero = numeroDuRaccord(ouvrage.nom, raccord.sens, nomsDuProjet(projet));
  const nom = tape && tape !== prochainNom(projet, stock, 'isole', libelleDuRole()) && tape !== nomDuRaccord(ouvrage.nom, raccord.sens, numero) ? tape : '';
  const resultat = creerRaccord(leve, stock, ouvrage, bord, { raccord, nature, tampon }, point, { nom, vise: { est: point.est, nord: point.nord, altitude: point.altitude } });
  if (!resultat.erreur) {
    raccordArme = null;
    setTimeout(() => ouvrirEditeur(stock, ouvrage.nom), 600);
  }
  rangerPointPris(resultat);
}

// ---------------------------------------------------------------------------------------------------------------
// 0.519.0 (n° 186, maquette validée le 11.12, Expert) : éditeur de chambre (leve/editeur-chambre.js).
// ---------------------------------------------------------------------------------------------------------------
/** Données de l'éditeur pour la chambre « nom » du levé chantier ; null si elle n'existe plus. */
function donneesEditeurChambre(stock, nom) {
  const tout = donneesChambres(stock);
  const ch = tout.chambres.find((c) => c.nom === nom);
  if (!ch) return null;
  const toutesNatures = lireNaturesChantier();
  const natures = toutesNatures.reseau;
  const couleur = (n) => couleurNatureChantier(n, toutesNatures.couleurs);
  const bord = bordDeLOuvrage(stock, ch.point);
  const listes = lireListesChantier();
  return {
    chambre: { nom, centre: { est: ch.point.est, nord: ch.point.nord }, ...(bord.coins ? { coins: bord.coins } : { rayon: bord.rayon }), tampon: ch.tampon, profondeur: ch.profondeur, fe: ch.fe, nature: ch.nature, couleur: ch.nature ? couleur(ch.nature) : '#b45309', diametre: ch.point.chantier?.diametre ?? null }, // 0.536.0 (R41) : Ø du bandeau = Ø proposé pour ses tuyaux
    raccords: ch.raccords.map((r) => ({ nom: r.nom, court: r.court, sens: r.sens, est: r.point.est, nord: r.point.nord, principale: r.principale, chute: r.chute, nature: r.nature || ch.nature, couleur: couleur(r.nature || ch.nature),
      diametre: r.diametre, materiau: r.materiau, profondeur: r.profondeur, fe: r.fe, fourreaux: r.fourreaux, disposition: r.disposition, remarque: r.remarque, vers: r.vers, tuyau: r.tuyau })),
    natures, couleurs: Object.fromEntries(natures.map((n) => [n, couleur(n)])), listes: { diametre: listes.diametre, materiau: listes.materiau },
    lectureSeule: !aAcces('expert') || lectureSeule(),
    // 0.523.0 (n° 190) : photos de la chambre (celles qui portent son nom), comme dans la fiche du point.
    photos: { liste: (stock.photos ?? []).filter((ph) => ph.point === nom).map((ph) => ({ id: ph.id, nord: Boolean(ph.nord), image: ph.image })), ajouter: !lectureSeule() },
    // Sur une tablette de terrain, le schéma tourne comme la tablette ; au bureau (PC, Topo Bureau) : Nord en haut.
    tourne: Boolean(window.AppliAndroid) && window.AppliAndroid.estBureau !== true,
  };
}

/** Ouvre l'éditeur de la chambre « nom » de ce levé chantier. */
function ouvrirEditeur(stock, nom) {
  if (!stock || !nom) return;
  fermerPropositionEditeur();
  const leve = () => projet.leves.find((l) => l.id === stock.leveId);
  const lePoint = (n) => leve()?.points.find((p) => p.nom === n);
  // Ce qui est rempli → tuyau prêt (ou refus) ; le tampon est demandé pour un fil d'eau.
  const lire = (saisie) => {
    const lu = lireSaisieDeLEditeur(saisie, lireRaccord);
    if (lu.erreur) return lu;
    const tampon = tamponDeLOuvrage(lePoint(nom));
    if (tampon == null && lu.raccord.sens !== 'depart') return { erreur: `altitude du tampon de ${nom} inconnue (chambre levée au FE sans profondeur)` };
    return { ...lu, tampon };
  };
  const base = () => ({ source: 'schema', creeLe: new Date().toISOString(), creePar: nomDeLAppareil(), ...(appareilDuJournal().utilisateur ? { utilisateur: appareilDuJournal().utilisateur } : {}) });
  ouvrirEditeurChambre({
    lire: () => donneesEditeurChambre(stock, nom),
    capRecepteur: () => (etatRecepteur?.connecte && etatRecepteur.cap != null ? etatRecepteur.cap : null),
    actions: {
      poser: (position, saisie) => {
        if (refuserEnLectureSeule()) return 'projet en lecture seule';
        const lu = lire(saisie);
        if (lu.erreur) return lu.erreur;
        const resultat = creerRaccord(leve(), stock, lePoint(nom), position, lu, base());
        if (resultat.erreur) return resultat.erreur;
        modifie();
        return '';
      },
      modifier: (nomTuyau, saisie) => {
        if (refuserEnLectureSeule()) return 'projet en lecture seule';
        const point = lePoint(nomTuyau);
        if (!point?.chantier?.raccord) return 'ce tuyau n\'existe plus';
        const lu = lire({ ...saisie, sens: point.chantier.raccord.sens });
        if (lu.erreur) return lu.erreur;
        if (lu.raccord.sens !== point.chantier.raccord.sens) return 'cette nature n\'a pas le même genre de tuyau : supprime-le et pose-le à nouveau';
        const c = point.chantier, r = lu.raccord;
        c.nature = lu.nature;
        Object.assign(c.raccord, { principale: Boolean(r.principale), chute: Boolean(r.chute) });
        for (const [cle, valeur] of [['fourreaux', r.fourreaux], ['disposition', r.disposition]]) {
          if (valeur) c.raccord[cle] = valeur; else delete c.raccord[cle];
        }
        for (const [cle, valeur] of [['profondeur', r.profondeur], ['diametre', r.diametre], ['materiau', r.materiau], ['remarque', r.remarque]]) {
          if (valeur != null && valeur !== '') c[cle] = valeur; else delete c[cle];
        }
        if (r.sens !== 'depart') {
          c.filEau = Math.round(filEauDuRaccord(lu.tampon, r.profondeur) * 1000) / 1000;
          point.altitude = c.filEau;
        }
        if (r.principale) uneSeulePrincipale(leve(), point);
        modifie();
        return '';
      },
      deplacer: (nomTuyau, position) => {
        if (refuserEnLectureSeule()) return 'projet en lecture seule';
        const point = lePoint(nomTuyau);
        if (!point?.chantier?.raccord) return 'ce tuyau n\'existe plus';
        Object.assign(point, { est: Math.round(position.est * 1000) / 1000, nord: Math.round(position.nord * 1000) / 1000 });
        delete point.chantier.raccord.vise;
        point.chantier.raccord.pose = 'schema';
        modifie();
        return '';
      },
      supprimer: (nomTuyau) => {
        if (refuserEnLectureSeule()) return 'projet en lecture seule';
        if (!retirerPointDuProjet(projet, leve(), nomTuyau)) return 'ce tuyau n\'existe plus';
        stock.tuyaux = nettoyerTuyaux(stock.tuyaux, new Set(leve().points.map((p) => p.nom)));
        modifie();
        return '';
      },
      lever: (saisie) => {
        if (refuserEnLectureSeule()) return 'projet en lecture seule';
        if (!etatRecepteur?.connecte) return 'pas de récepteur connecté : pose le tuyau sur le schéma';
        if (stockEnCours()?.id !== stock.id) return 'ce levé n\'est pas le levé en cours dans Lever';
        const lu = lire(saisie);
        if (lu.erreur) return lu.erreur;
        raccordArme = { stockId: stock.id, ouvrage: nom, raccord: lu.raccord, nature: lu.nature };
        recalculer();
        return '';
      },
      relier: (nomTuyau) => commencerRaccordementPlan(stock, nomTuyau),
      detacher: (id) => {
        if (refuserEnLectureSeule()) return 'projet en lecture seule';
        stock.tuyaux = (stock.tuyaux ?? []).filter((t) => t.id !== id);
        modifie();
        return '';
      },
      fiche: () => ouvrirChambres(stock, nom),
      photo: async (fichiers) => {
        if (refuserEnLectureSeule()) return;
        await ajouterPhotos(stock, fichiers, { point: nom, dessiner: stock.nature === 'chantier' });
      },
      voirPhoto: (id) => montrerPhoto(id),
    },
  });
}

// Après l'enregistrement d'une chambre : petite barre « Éditer la chambre | Continuer » (réponse du 11.12), qui part toute seule.
let minuterieProposition = null;
function fermerPropositionEditeur() {
  clearTimeout(minuterieProposition);
  document.querySelector('#barre-editer-chambre')?.remove();
}
function proposerEditeur(stock, nom) {
  boutonChambreCache = false;
  fermerPropositionEditeur();
  const barre = document.createElement('div');
  barre.id = 'barre-editer-chambre';
  barre.className = 'barre-editer-chambre';
  // 0.537.0 (n° 201 R39) : « Relier » proposé aussi à la création (comme le crayon du plan : on touche ensuite l'autre ouvrage).
  const relier = (stock.tuyaux ?? []).length || pointsDuLeve(stock.leveId).some((p) => p.nom !== nom && chambreDuPoint(p) === p.nom);
  barre.innerHTML = `<span>${echapper(nom)}</span><button type="button" class="bouton" data-action="editer">Éditer la chambre</button>${relier ? '<button type="button" class="bouton-secondaire" data-action="relier">Relier</button>' : ''}<button type="button" class="bouton-secondaire" data-action="continuer">Continuer</button>`;
  barre.addEventListener('click', (evenement) => {
    const action = evenement.target.closest('button[data-action]')?.dataset.action;
    if (action === 'editer') ouvrirEditeur(stock, nom);
    else if (action === 'relier') { fermerPropositionEditeur(); commencerRaccordementPlan(stock, nom); }
    else if (action === 'continuer') fermerPropositionEditeur();
  });
  document.body.append(barre);
  minuterieProposition = setTimeout(fermerPropositionEditeur, 8000);
}

function rangerPointPris(resultat) {
  if (resultat.erreur) {
    refuser(`Point refusé : ${resultat.erreur}`);
    return;
  }
  vibrer(60);
  sonValidation();
  // Photos prises juste avant (0.96.0) : rattachées à ce point.
  const levee = leveeEnCours();
  const enAttente = (levee?.photos ?? []).filter((photo) => photo.attentePoint);
  for (const photo of enAttente) {
    photo.point = resultat.point.nom;
    delete photo.attentePoint;
  }
  noterJournal({ type: 'point', controleRecent: controleRecentIci() });
  // 0.241.0 : confirmation en haut, en vert, avec la précision du point et le nombre de satellites (si connus).
  const g = resultat.point.gnss;
  const details = [];
  if (g?.precisionH != null) details.push(`H ${Number(g.precisionH).toFixed(3)} m`);
  if (g?.precisionV != null) details.push(`V ${Number(g.precisionV).toFixed(3)} m`);
  if (g?.nbSatellites != null) details.push(`${g.nbSatellites} sat.`);
  if (enAttente.length > 0) details.push(`${enAttente.length} photo(s) rattachée(s)`);
  afficherMessage(`Point ${resultat.point.nom} pris${details.length > 0 ? ` · ${details.join(' · ')}` : ''}`, 2500, { ok: true });
  // 0.538.0 (n° 201, R43) : 1er point d'un levé : le plan montre environ 20 m autour de lui (avant : le zoom de départ, ~50 m).
  const stockDuPoint = stockEnCours();
  if (stockDuPoint && pointsDuLeve(stockDuPoint.leveId).length === 1) plan.zoomerAutourDe?.(resultat.point, 20);
  boutonChambreCache = false; // 0.538.0 (R24) : un point est pris : le bouton « Éditer la chambre » peut revenir
  // 0.519.0 (n° 186, Expert) : une chambre vient d'être enregistrée : on propose de l'éditer (ou on continue).
  if (aAcces('expert') && !resultat.point.chantier?.raccord && chambreDuPoint(resultat.point) === resultat.point.nom && stockEnCours()?.nature === 'chantier') proposerEditeur(stockEnCours(), resultat.point.nom);
  modifie();
}

/**
 * Photos rattachées à un point (0.96.0) des levés montrés sur le plan : [{ id, nom (du point),
 * est, nord }] (un 📷 près du point ; le toucher ouvre la photo, voir montrerPhoto).
 */
function photosDuPlan(listes) {
  const montrees = new Set(listes.filter((l) => l.visible).map((l) => l.id));
  const resultat = [];
  for (const levee of [...projet.surfaces, ...projet.autres]) {
    if (!montrees.has(levee.id)) continue;
    const parNom = new Map(pointsDuLeve(levee.leveId).map((p) => [p.nom, p]));
    for (const photo of levee.photos ?? []) {
      const point = photo.point ? parNom.get(photo.point) : null;
      if (point) resultat.push({ id: photo.id, nom: point.nom, est: point.est, nord: point.nord });
    }
  }
  // Photos des points de contrôle : avec la liste « Contrôle ».
  if (montrees.has(LISTE_CONTROLE)) {
    for (const photo of projet.photosControle ?? []) {
      const point = projet.pointsControle.find((p) => p.id === photo.pointId);
      if (point) resultat.push({ id: photo.id, nom: point.nom, est: point.est, nord: point.nord });
    }
  }
  return resultat;
}

/** Ouvre une photo en grand (📷 touché sur le plan) : image, point et légende. */
function montrerPhoto(id) {
  const deControle = (projet.photosControle ?? []).some((p) => p.id === id);
  const photo = [...projet.surfaces, ...projet.autres].flatMap((l) => l.photos ?? []).concat(projet.photosControle ?? []).find((p) => p.id === id);
  if (!photo) return;
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-photo';
  fenetre.innerHTML = `<form method="dialog">
      <h2>${ICONES_LIGNE.photo} ${echapper(photo.point ?? 'Photo du levé')}</h2>
      <img src="${photo.image}" alt="${echapper(photo.legende || photo.point || 'photo')}" />
      ${photo.legende ? `<p>${echapper(photo.legende)}</p>` : ''}
      ${photo.nord ? `<p class="nord-photo">Vers le Nord${photo.cap != null ? ` (cap ${Math.round(photo.cap)}°)` : ''}${photo.boussole === 'peu-sure' ? ' · ⚠ boussole peu sûre' : photo.boussole === 'absente' ? ' · sans boussole' : ''}</p>` : ''}
      <div class="ligne-outils"><button class="bouton">Fermer</button><button type="button" class="bouton-secondaire seulement-intermediaire" data-cle="dessiner">✎ Dessiner</button>${deControle ? '<button type="button" class="bouton-lien" data-cle="supprimer">supprimer la photo</button>' : ''}</div>
    </form>`;
  // Dessins (0.124.0, Intermédiaire) : cercle, flèche, trait ; la photo d'origine reste intacte.
  if (photo.dessins?.length) {
    imageAvecDessins(photo).then((src) => {
      if (src) fenetre.querySelector('img').src = src;
    }).catch(() => {});
  }
  fenetre.querySelector('[data-cle="dessiner"]').addEventListener('click', async () => {
    if (refuserEnLectureSeule()) return;
    fenetre.close();
    const dessins = await ouvrirEditeurDessin(photo, photo.dessins ?? []);
    if (dessins) {
      if (dessins.length > 0) photo.dessins = dessins;
      else delete photo.dessins;
      modifie();
    }
    montrerPhoto(id);
  });
  fenetre.querySelector('[data-cle="supprimer"]')?.addEventListener('click', () => {
    if (!confirm('Supprimer cette photo ?')) return;
    projet.photosControle = projet.photosControle.filter((p) => p.id !== id);
    fenetre.close();
    modifie();
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  document.body.append(fenetre);
  fenetre.showModal();
}

/** Rôle de chaque point d'une liste dans ses levés (« contour », « ligne L-HT-1 », « point isolé ») : Map nom -> texte. */
function rolesDesPoints(leveId) {
  const roles = new Map();
  for (const levee of [...projet.surfaces, ...projet.autres].filter((s) => s.leveId === leveId)) {
    for (const nom of levee.contour ?? []) roles.set(nom, 'contour');
    (levee.lignesRupture ?? []).forEach((ligne, index) => ligne.noms.forEach((nom) => roles.set(nom, `ligne ${nomDeLigne(ligne, index)}`)));
    for (const nom of levee.points ?? []) if (typeof nom === 'string') roles.set(nom, 'point isolé');
  }
  return roles;
}

/** Libellé des points isolés (celui choisi, sinon le premier de la liste). */
function libelleDesPoints() {
  return terrain.libellePoint === '' || lireLibelles().points.some(([abreviation]) => abreviation === terrain.libellePoint) ? terrain.libellePoint : '';
}

/**
 * Avant de ranger un point dans un levé (0.78.0, demandes du 27.10.2026) :
 * - un nouveau segment de ligne ou de contour (depuis son dernier point) ne doit pas croiser un
 *   autre segment du levé : fenêtre « Supprimer le segment du dessous » (ligne la plus ancienne,
 *   ce segment seulement ; ses points restent) ou « Lever en point isolé » ;
 * - dans un stock, un point de ligne ou un point isolé hors du contour est refusé.
 * position : { est, nord } ; versNom : nom du point s'il est déjà levé (toucher sur le plan).
 * Renvoie le rôle à utiliser ('contour', 'ligne' ou 'isole'), ou null si le point est refusé.
 */
async function controlerPlacePoint(stock, role, position, versNom = null) {
  const parNom = new Map(pointsDuLeve(stock.leveId).map((p) => [p.nom, p]));
  delete stock.dernierRefus; // 0.513.0 (n° 158) : case « Contrôle » : le dernier refus, oublié au point suivant
  // Stock : un point de ligne ou un point isolé hors du contour est refusé tout de suite.
  if (role !== 'contour' && horsDuContour(stock, parNom, position)) {
    refuser('Point refusé : hors du contour du stock');
    if (stock.numeroStock) {
      stock.dernierRefus = 'Point hors du contour';
      recalculer();
    }
    return null;
  }
  let roleFinal = role;
  let segmentSupprime = false;
  if (role === 'ligne' || role === 'contour') {
    // 0.531.0 (n° 198) : point inséré dans une ligne : pas de contrôle de croisement (il casse un tronçon de sa propre ligne).
    const depuis = role === 'ligne' && insertionEnCours(stock) ? null : (role === 'contour' ? stock.contour : ligneEnCours(stock).noms).at(-1);
    const ignores = new Set();
    const genreEnCours = role === 'ligne' ? genreDeLigne(ligneEnCours(stock), parNom) : null;
    for (let essai = 0; depuis && essai < 20; essai++) {
      const croise = segmentCroise(stock, parNom, depuis, position, versNom, ignores);
      if (!croise) break;
      const nomCroise = croise.type === 'contour' ? 'le contour' : nomDeLigne(stock.lignesRupture[croise.index], croise.index);
      // 0.539.0 (n° 203) : levé chantier, deux lignes de types ou de natures différents (câble sur un tuyau) : on propose
      // d'abord de garder les deux ; deux lignes du même genre (deux bordures) : comme avant.
      const autreGenre = stock.nature === 'chantier' && croise.type === 'ligne' && genreEnCours != null && genreDeLigne(stock.lignesRupture[croise.index], parNom) !== genreEnCours;
      const choix = await demanderChoix({
        titre: 'Les lignes se croisent',
        texte: `Le segment ${depuis} → ${versNom ?? 'nouveau point'} croise ${nomCroise} (${croise.a} → ${croise.b}).`,
        boutons: [
          ...(autreGenre ? [{ cle: 'garder', texte: 'Garder les deux', detail: 'les lignes se croisent vraiment (ex. câble au-dessus d\'un tuyau)', principal: true }] : []),
          ...(croise.type === 'ligne' ? [{ cle: 'segment', texte: 'Supprimer le segment du dessous', detail: `${croise.a} → ${croise.b} de ${nomCroise} ; ses points restent`, principal: !autreGenre }] : []),
          { cle: 'isole', texte: 'Lever en point isolé', principal: croise.type !== 'ligne' },
          { cle: 'annuler', texte: 'Ne pas prendre le point' },
        ],
      });
      if (choix === 'garder') {
        ignores.add(`${croise.a}|${croise.b}`);
        continue;
      }
      if (choix === 'segment') {
        supprimerSegment(stock, croise.index, croise.i);
        segmentSupprime = true;
        continue;
      }
      roleFinal = choix === 'isole' ? 'isole' : null;
      if (!roleFinal && stock.numeroStock) stock.dernierRefus = `${role === 'contour' ? 'Le contour' : 'La ligne'} croise ${nomCroise}`;
      break;
    }
  }
  if (!roleFinal && segmentSupprime) modifie();
  else if (!roleFinal && stock.dernierRefus) recalculer();
  return roleFinal;
}

/**
 * Toucher un point déjà levé sur le plan (modes Intermédiaire et Expert, rôle Ligne ou Contour, 0.78.0) : il entre
 * dans la ligne ou le contour en cours avec son nom (s'il n'est encore dans aucune ligne), après
 * les mêmes contrôles qu'un point pris au RX2.
 */
async function ajouterPointTouche(nom) {
  const stock = stockEnCours();
  if (!stock || !['ligne', 'contour'].includes(leveDirect.role) || refuserEnLectureSeule()) return;
  const point = pointsDuLeve(stock.leveId).find((p) => p.nom === nom);
  if (!point) {
    afficherMessage(`${nom} n'est pas dans la liste de ce levé`, 3000);
    return;
  }
  const place = placeDuPoint(stock, nom);
  if (place && place.type !== 'isole') {
    afficherMessage(`${nom} est déjà dans ${place.type === 'contour' ? 'le contour' : `la ligne ${nomDeLigne(stock.lignesRupture[place.index], place.index)}`}`, 3000);
    return;
  }
  // 0.539.0 (n° 203) : levé chantier : un point d'un autre type (ou d'une autre nature) que la ligne en cours n'y entre
  // pas d'un simple toucher (une chambre touchée pendant une bordure) : on demande.
  if (stock.nature === 'chantier' && leveDirect.role === 'ligne' && point.chantier) {
    const libelleLigne = ligneEnCours(stock)?.libelle ?? terrain.chantier.libelle;
    const natureLigne = pointsDuLeve(stock.leveId).find((p) => p.nom === ligneEnCours(stock)?.noms?.[0])?.chantier?.nature ?? terrain.chantier.nature ?? '';
    if (point.chantier.libelle !== libelleLigne || (natureLigne && (point.chantier.nature ?? '') !== natureLigne)) {
      const nomLigne = nomDeLigne(ligneEnCours(stock), stock.lignesRupture.indexOf(ligneEnCours(stock)));
      const choix = await demanderChoix({
        titre: `${nom} : autre type`,
        texte: `${nom} (${point.chantier.libelleNom || point.chantier.libelle}${point.chantier.nature ? ` ${point.chantier.nature}` : ''}) n'est pas du type de la ligne en cours ${nomLigne}.`,
        boutons: [
          { cle: 'fiche', texte: 'Voir sa fiche', principal: true },
          { cle: 'ajouter', texte: `L'ajouter à ${nomLigne}` },
          { cle: 'rien', texte: 'Rien' },
        ],
      });
      if (choix === 'fiche') montrerFichePoint(point);
      if (choix !== 'ajouter') return;
    }
  }
  const role = await controlerPlacePoint(stock, leveDirect.role, point, nom);
  if (!role) return;
  if (role === 'isole') {
    if (!place) stock.points.push(nom);
    afficherMessage(`${nom} : point isolé`);
  } else {
    if (role === 'ligne') prochainNom(projet, stock, 'ligne', libelleDuRole()); // prépare la ligne en cours (libellé, numéro)
    const refus = ajouterPointExistant(stock, role, nom);
    if (refus) {
      afficherMessage(refus.erreur, 3000);
      return;
    }
    afficherMessage(`${nom} ajouté ${role === 'contour' ? 'au contour' : `à ${nomDeLigne(ligneEnCours(stock), stock.lignesRupture.indexOf(ligneEnCours(stock)))}`}`);
  }
  vibrer(40);
  modifie();
}

/** 0.509.0 : levé chantier sans type choisi (à l'arrivée dans Lever) : le point est refusé et la liste des types s'ouvre. */
function typeChantierManquant() {
  if (lireLibellesChantier().some((l) => l.abreviation === terrain.chantier.libelle)) return false;
  refuser('Point refusé : choisis d\'abord le type du point');
  ecranLeve?.ouvrirTypes?.();
  return true;
}

/** Libellé utilisé pour le rôle en cours (dans la liste ; sinon le premier de la liste). */
function libelleDuRole() {
  if (leveDirect.role === 'contour') return null;
  if (stockEnCours()?.nature === 'chantier') {
    // 0.522.0 (n° 158, réponse C) : réseau : la nature devant le type (P-EU-CH-1).
    const libelle = libelleChantier(terrain.chantier.libelle);
    const natures = naturesDuType(libelle, lireNaturesChantier());
    return libellePourNom(libelle, natures.includes(terrain.chantier.nature) ? terrain.chantier.nature : '');
  }
  const sorte = leveDirect.role === 'aire' ? 'aires' : ['ligne', 'longueur'].includes(leveDirect.role) ? 'lignes' : 'points';
  const liste = lireLibelles()[sorte];
  const voulu = { aires: terrain.libelleAire, lignes: terrain.libelleLigne, points: terrain.libellePoint }[sorte];
  return liste.some(([abreviation]) => abreviation === voulu) ? voulu : '';
}

/** Données du cadre « Chantier » de Lever (voir leve/ecran.js) : libellés, natures, choix en cours, cadre commencé. */
function donneesChantier(stock) {
  const libelles = lireLibellesChantier();
  const libelle = libelleChantier(terrain.chantier.libelle, libelles);
  const toutesNatures = lireNaturesChantier();
  // « Libre » : pas de nature (liste vide, nature vide).
  const sansNature = libelle.libre || libelle.sansNature;
  const natures = sansNature ? [] : naturesDuType(libelle, toutesNatures);
  const nature = sansNature ? '' : natures.includes(terrain.chantier.nature) ? terrain.chantier.nature : ''; // 0.536.0 (R5) : vide = à choisir
  const mode = libelle.modes.includes(terrain.chantier.mode) ? terrain.chantier.mode : libelle.modes[0] ?? '';
  const cadre = (stock.cadres ?? []).find((c) => !c.coins && c.libelle === libelle.abreviation);
  const dernier = (stock.cadres ?? []).filter((c) => c.coins).at(-1);
  const rac = raccordEnCours(stock);
  const tc = terrain.chantier;
  return {
    photoNord: libelle.champs.includes('arrivees'), // 0.517.0 (n° 185, tous les modes) : « Photo Nord » pour les chambres
    // 0.516.0 (n° 185, Expert) : bandeau « Arrivées / sorties » (null : pas pour ce type).
    raccords: rac?.ouvrage ? { editerCache: !rac.arme && boutonChambreCache, // 0.538.0 (R24)
      ouvrage: rac.ouvrage.nom, arme: rac.arme ? { texte: `${SENS_RACCORD[rac.arme.raccord.sens][1]} · ${texteDuRaccord({ ...rac.arme.raccord, raccord: { ...rac.arme.raccord, numero: '' } }, null).split(' · ').slice(1).join(' · ') || rac.arme.nature}` } : null } : null,
    sansType: !libelles.some((l) => l.abreviation === terrain.chantier.libelle), // 0.509.0 : type à choisir
    libelles: libellesAChoisir(libelles), libelle, natures, nature, mode, couleursNatures: Object.fromEntries(natures.map((n) => [n, couleurNatureChantier(n, toutesNatures.couleurs)])), forme: libelle.ouvrage ? terrain.chantier.forme : 'ronde',
    diametre: terrain.chantier.diametre, gaine: terrain.chantier.gaine, nombre: terrain.chantier.nombre, profondeur: terrain.chantier.profondeur, materiau: terrain.chantier.materiau, largeur: terrain.chantier.largeur ?? '', typeLeve: terrain.chantier.typeLeve ?? 'centre', centrePris: stock.centreEnCours?.libelle === libelle.abreviation ? stock.centreEnCours.points.length : 0, remarque: terrain.chantier.remarque,
    // 0.501.0 (n° 174) : valeurs des listes (Ø, matériaux, nombres, listes ajoutées) et choix faits dans les listes ajoutées.
    listes: lireListesChantier(), autres: terrain.chantier.autres ?? {},
    // 0.489.0 (n° 158) : liste des points du levé (à gauche sur Windows, sous le plan sur Android), le dernier en haut.
    // 0.535.0 (n° 201, R34) : seulement les points mesurés (les arrivées / sorties sont dans le schéma de la chambre).
    points: pointsDuLeve(stock.leveId).filter((p) => !p.chantier?.raccord).slice().reverse().map((p) => {
      const photo = (stock.photos ?? []).some((ph) => ph.point === p.nom);
      const lib = p.chantier ? libelleChantier(p.chantier.libelle, libelles) : null;
      const sansNat = !lib || lib.libre || lib.sansNature;
      return {
        nom: p.nom, altitude: p.altitude, type: p.chantier?.raccord ? `${SENS_RACCORD[p.chantier.raccord.sens]?.[1] ?? ''} ${lettreDuRaccord(p.chantier.raccord)}${p.chantier.raccord.numero ?? ''}` : lib ? (lib.abreviation && lib.nom && lib.nom !== lib.abreviation ? `${lib.abreviation} · ${lib.nom}` : lib.nom || lib.abreviation) : '', nature: sansNat ? (lib ? natureFixeDuType(lib) : '') || '' : (p.chantier.nature ?? ''), // 0.539.0 (n° 203) : nature fixe montrée (grille : EC). 0.492.0 (n° 162) : type = abréviation + nom complet
        couleur: sansNat ? (lib ? couleurDuType(lib) : '#6b7280') : couleurNatureChantier(p.chantier.nature, toutesNatures.couleurs), remarque: p.chantier?.remarque ?? '', photo,
        forme: p.chantier?.raccord ? '' : lib?.forme ?? '', // 0.504.0 (n° 174) : le symbole du type dans la liste des points
      };
    }),
    coinsFaits: cadre?.coinsPris?.length ?? 0,
    dernierCadre: dernier ? { nom: dernier.noms[0], longueur: dernier.longueur, largeur: dernier.largeur, direction: dernier.direction, ecart: dernier.ecartAngleDroit } : null,
  };
}

/**
 * 0.408.0 (demande n° 48) : en Base, Lever = levé chantier seulement ; sans levé en cours, on en ouvre un tout de suite
 * (nom du jour, « LV-20261203 » depuis la 0.505.0, renommable avec ✎) au lieu de « Que lèves-tu ? » puis la fenêtre du nom.
 * Fait juste après l'affichage (pas pendant), une seule fois à la fois.
 */
// 0.492.0 (n° 162) : nom complet du type des points levés avant la 0.492.0 (lu dans la bibliothèque des types).
nommerTypesAvec((abreviation) => lireLibellesChantier().find((l) => l.abreviation === abreviation)?.nom);
decrireTypesAvec((abreviation) => libelleChantier(abreviation, lireLibellesChantier()) ?? null); // 0.539.0 (n° 203)

let ouvertureLeveBase = false;
function ouvrirLeveChantierEnBase() {
  if (!estModeBase() || leveDirect.stockId || ouvertureLeveBase || terrain.mode !== 'lever' || lectureSeule()) return;
  ouvertureLeveBase = true;
  setTimeout(() => {
    ouvertureLeveBase = false;
    if (leveDirect.stockId || !estModeBase() || lectureSeule()) return;
    ajouterSurfaceLevee('chantier');
  }, 0);
}

/** Ce que montre l'onglet Terrain (voir leve/ecran.js). */
function donneesLeve() {
  // 0.492.0 (n° 158) : ouverture = la liste des levés de l'appli (ou « Nouveau ») ; pareil si le levé en cours est de l'autre appli.
  const horsAppli = terrain.mode === 'lever' && leveeEnCours() && !leveeDeLAppli(leveeEnCours());
  const premiereOuverture = !estModeBase() && terrain.mode === 'lever' && (!leveChoisiDans.has(cleOuvertureLeve()) || horsAppli);
  if (premiereOuverture) leveDirect.stockId = null;
  else reprendreLeveDirect();
  if (terrain.mode === 'lever' && leveeEnCours() && leveeDeLAppli(leveeEnCours())) dernierLeveDe.set(cleOuvertureLeve(), leveDirect.stockId);
  ouvrirLeveChantierEnBase();
  // 0.408.0 (n° 56) : chaque levé reprend le dernier rôle choisi (gardé sur la tablette), même après être allé ailleurs.
  if (leveDirect.roleDe !== leveDirect.stockId) {
    leveDirect.roleDe = leveDirect.stockId;
    const retenu = terrain.rolesLevees?.[leveDirect.stockId];
    if (retenu) leveDirect.role = retenu;
  }
  // Terrain naturel ou terrassement : pas de contour, on passe aux points isolés.
  if (!rolesDuMode(stockEnCours()).includes(leveDirect.role)) leveDirect.role = 'isole';
  // 0.513.0 (n° 158) : stock sans contour fermé : on lève le contour.
  if (stockEnCours() && !roleStockPermis(stockEnCours(), leveDirect.role)) leveDirect.role = 'contour';
  const leve = leveEnCours();
  const stock = stockEnCours();
  // D'abord le nom proposé : pour une ligne, il prépare la ligne en cours (libellé, numéro).
  let nomPropose = stock ? prochainNom(projet, stock, leveDirect.role, libelleDuRole()) : '';
  // 0.516.0 (n° 185) : arrivée ou sortie d'une chambre : « P-CH-1-A1 », « P-CH-1-S1 ».
  const racNom = raccordEnCours(stock);
  if (racNom?.arme) nomPropose = nomDuRaccord(racNom.ouvrage.nom, racNom.sens, numeroDuRaccord(racNom.ouvrage.nom, racNom.sens, nomsDuProjet(projet)));
  const ligne = stock ? ligneEnCours(stock) : null;
  const numeroLigne = stock ? stock.lignesRupture.indexOf(ligne) + 1 : 0;
  const aReprendre = premiereOuverture ? leveAReprendre() : null;
  return {
    ...donneesCommunes(),
    leve,
    stock,
    leveAReprendre: aReprendre ? { id: aReprendre.id, nom: aReprendre.nom } : null, // 0.419.0 (n° 87)
    appliLevee: appliStockOuverte() ? 'stock' : 'lever', // 0.492.0 (n° 160)
    levees: terrain.mode === 'lever' ? leveesDeLAppli() : [], // 0.492.0 (n° 158) : page d'ouverture
    role: leveDirect.role,
    ligne: ligne ? { libelle: ligne.libelle, numero: ligne.numero ?? numeroLigne, nom: nomDeLigne(ligne, numeroLigne - 1), nbPoints: ligne.noms.length, fermee: ligne.fermee, insertion: leveDirect.role === 'ligne' && insertionEnCours(stock) ? { apres: insertionEnCours(stock).apres, avant: insertionEnCours(stock).avant } : null } : null,
    nomPropose,
    rolesPermis: rolesDuMode(stock),
    // 0.536.0 (n° 201 R33) : ce que « ↶ Retirer » enlève : le tuyau tout juste relié, sinon le dernier point.
    dernierPoint: (() => { const r = relierADefaire(); return r ? `tuyau ${r.texte}` : leve?.points[leve.points.length - 1]?.nom ?? null; })(),
    resume: stock ? resumeStock(stock) : null,
    volume: stock ? volumeDuStock(stock) : null,
    // 0.513.0 (n° 158) : stock numéroté (S1…) : 2e bandeau (stock, contrôle, volume en direct) et boutons Contour | Ligne | Point.
    stockA5: stock?.numeroStock ? {
      titre: titreStock(stock), couleur: stock.categorieStock?.couleur ?? '#6b7280', controle: controleStock(stock),
      contourFerme: roleStockPermis(stock, 'ligne'), volume: volumeDuStock(stock),
    } : null,
    elements: stock ? elementsDuLevee(stock) : null,
    // Suites de points pas encore dans une ligne (0.95.0) : pour « + Lignes depuis les suites ».
    suites: stock ? suitesLibres(stock, pointsDuLeve(stock.leveId).map((p) => p.nom)) : [],
    photos: stock?.photos ?? [],
    // Levé chantier (0.175.0) : bibliothèque et derniers choix, pour le cadre de saisie des attributs.
    chantier: stock?.nature === 'chantier' ? donneesChantier(stock) : null,
    // Triangles en trop (Intermédiaire) : seulement pour un levé qui a une surface (pas un levé libre).
    triangles: stock && projet.surfaces.includes(stock)
      ? { actif: editeurSurfaces.enSuppression() && editeurSurfaces.objetActif() === stock, supprimes: stock.trianglesSupprimes?.length ?? 0 }
      : null,
  };
}

/**
 * Contour, lignes et points isolés du levé, pour la liste en bas de Terrain › Lever (0.78.0) :
 * { contour: { nom, noms, modifiable } ou null, lignes: [{ index, nom, noms, fermee }], isoles: [nom] }.
 * Le contour d'une Surface (dessin) suit le dessin : ses points ne se suppriment pas ici.
 */
function elementsDuLevee(stock) {
  const dans = new Set([...(stock.contour ?? []), ...stock.lignesRupture.flatMap((l) => l.noms)]);
  const isoles = stock.tousLesPoints ? pointsDuLeve(stock.leveId).map((p) => p.nom).filter((n) => !dans.has(n)) : [...(stock.points ?? [])];
  return {
    contour: stock.contour?.length
      ? { nom: stock.numeroStock ? `S${stock.numeroStock}-C` : stock.numeroContour ? `C-Stock-${stock.numeroContour}` : 'Contour', noms: [...stock.contour], modifiable: !stock.dessinId }
      : null,
    lignes: stock.lignesRupture.map((l, index) => ({ index, nom: nomDeLigne(l, index), noms: [...l.noms], fermee: l.fermee })).filter((l) => l.noms.length > 0),
    isoles,
  };
}

/** Nombre tapé (virgule acceptée), ou null s'il est vide ou illisible. */
function lireNombre(texte) {
  const nettoye = String(texte ?? '').trim().replace(',', '.');
  const nombre = Number(nettoye);
  return nettoye && Number.isFinite(nombre) ? nombre : null;
}

/** Données de l'onglet Terrain communes aux surfaces et aux levés libres. */
function donneesCommunes() {
  return {
    delta: { ...deltaLeve, actif: deltaActif(deltaEnMetres()) },
    // Surfaces levées et levés libres, avec la date de leur levé (« Stock 2 · 22.10.2026 »).
    famille: 'leve',
    stocks: [...surfacesLevees(), ...projet.autres]
      .filter((s) => familleDeNature(s.nature) === 'leve' && (terrain.mode !== 'lever' || leveeDeLAppli(s)))
      .map((s) => ({ id: s.id, nom: `${s.nom} · ${jourDuLeve(s.leveId)}`, nature: s.nature ?? 'stock', points: pointsDuLeve(s.leveId).length, etiquette: s.etiquette ?? '', couleurEtiquette: couleurEtiquette(projet, s.etiquette) })),
    etiquettesLeve: etiquettesDuProjet(projet), // 0.496.0 (n° 169)
    libelles: lireLibelles(),
    libelleLigne: terrain.libelleLigne,
    libellePoint: terrain.libellePoint,
    libelleAire: terrain.libelleAire,
    mode: terrain.mode,
    recepteur: recepteurDisponible(),
    ajoutActif: ajoutLevee.actif,
    controle: terrain,
    deltaSurface, // 0.152.0 : delta Z de la surface (Implanter › Surface)
    nbReseaux: tousLesReseaux().length, // 0.236.0 : case « Cana » d'Implanter › Surface
    // 0.426.0 (n° 88) : Implanter › Surface : ligne suivie (nom) et choix en cours.
    ligneSuivie: { nom: implanter.ligneSuivie?.nom ?? null, enChoix: Boolean(implanter.choixLigneSuivie) },
    // Mode Lame : surfaces (terrassement d'abord), surface suivie, tolérances, 2e RX2 connecté ?
    lame: {
      surfaces: projet.surfaces.filter((s) => s.id === terrain.lame.surfaceId || estMontre(projet, s, 'surface')).sort((a, b) => Number(['terrassement', 'surface'].includes(b.nature)) - Number(['terrassement', 'surface'].includes(a.nature))).map((s) => ({ id: s.id, etiquette: etiquetteSurface(s) })),
      surfaceId: terrain.lame.surfaceId,
      inverse: terrain.lame.inverse,
      tolerances: terrain.lame.tolerances,
      machine: terrain.lame.machine,
      recepteur2: Boolean(etatRecepteur2?.connecte),
      recepteursBull: terrain.lame.recepteursBull,
      unGnss: outilAUnGnss(),
      vue: vueDuGuidage(terrain.lame.vue, document.body.classList.contains('mode-telephone')), // 0.240.0 : téléphone = une coupe à la fois
      indic: terrain.lame.indic === 'regle' ? 'regle' : 'exterieur',
      lignes: lignesGuidage.liste.map((l) => ({ nom: `L${l.place + 1}`, slot: l.place, bout: l.bout })),
      choixLignes: lignesGuidage.choix,
      candidatLigne: lignesGuidage.candidat ? lignesGuidage.candidat.place : null,
      deltaSurface,
      coupeSeule: terrain.lame.coupeSeule,
      marges: terrain.lame.marges,
      exagerationCoupe: terrain.lame.exagerationCoupe,
      outil: terrain.lame.outils[['bull', 'rateau'].includes(terrain.lame.machine) ? terrain.lame.machine : 'grader'],
    },
    autocontrole: donneesAutocontrole(),
    // Seulement les levés et surfaces qui ont des triangles (0.90.1 : pas les levés vides), plus la surface choisie.
    surfaces: projet.surfaces.filter((s) => s.id === terrain.surfaceId || (estMontre(projet, s, 'surface') && trianglesDeSurface(s.id).length > 0)).map((s) => ({ id: s.id, etiquette: etiquetteSurface(s) })),
    implanter: {
      accroche: terrain.accroche,
      zoomLoupe: terrain.zoomLoupe ?? 4,
      choix: implanter.choix,
      cible: implanter.cible,
      nomPropose: nomProposeImplantation(),
      // Nom du point suivant à implanter (P1 → P2), ou null.
      suivant: implanter.cible?.nom && enImplantationDePoint() ? nomSuivant(implanter.cible.nom, pointsDuProjet().map((p) => p.nom)) : null,
      precedent: implanter.cible?.nom && enImplantationDePoint() ? nomPrecedent(implanter.cible.nom, pointsDuProjet().map((p) => p.nom)) : null,
      plusProche: Boolean(terrain.plusProche) && aAcces('expert'),
      aImplanter: projet.aImplanter.map((p) => {
        const derniere = [...projet.implantations].reverse().find((i) => i.aImplanterId === p.id);
        return { ...p, fait: derniere ? { distance: derniere.ecarts.distance, dAltitude: derniere.ecarts.dAltitude } : null };
      }),
      nbImplantations: projet.implantations.length,
      nomsPoints: enImplantationDePoint() || enImplantationDeLigne() ? pointsDuProjet().map((p) => p.nom) : [],
      accrocheLigne: terrain.accrocheLigne,
      pointsLigne: implanter.pointsLigne,
      ligne: implanter.ligne ? resumeLigne() : null,
      ligneAValider: Boolean(implanter.ligne) && implanter.ligneAValider,
      // Talus : réglages, talus de « Mes talus » ouvert (nom) et la liste.
      talus: {
        reglages: terrain.talus,
        complet: talusComplet(terrain.talus),
        texte: textePente(terrain.talus),
        ouvert: projet.talus.find((t) => t.id === implanter.talusId)?.nom ?? null,
        mesTalus: projet.talus.map((t) => ({ id: t.id, nom: t.nom, texte: `${textePente(t.reglages)} · ${t.reglages.ligneEst === 'bas' ? 'depuis le bas' : 'depuis le haut'} · à ${t.reglages.cote}` })),
        talusSurfaces: talusDesSurfacesAImplanter(),
      },
      nomPointAjoute: nomPointAjoute(projet),
      // Point choisi qui est déjà un point du projet (pas de « + Point du projet »).
      choixDuProjet: Boolean(implanter.choix?.nom && pointsDuProjet().some((p) => p.nom === implanter.choix.nom)),
    },
  };
}

/**
 * Altitudes du début et de la fin de la ligne à implanter (m) : celles tapées, sinon celles des
 * points eux-mêmes (un point du projet choisi pour la ligne a souvent une altitude, même si un
 * autre point de la ligne n'en a pas). { debut, fin }, chacune pouvant être null.
 */
function altitudesDesBouts() {
  const sommets = sommetsDeLaLigne();
  const tapees = implanter.ligne.altitudes;
  // Tous les sommets ont une altitude (DXF 3D…) : on suit leurs altitudes, sommet par sommet.
  if (tapees.debut == null && tapees.fin == null && sommets.every((s) => s.altitude != null)) return tapees;
  return { debut: tapees.debut ?? sommets[0]?.altitude ?? null, fin: tapees.fin ?? sommets.at(-1)?.altitude ?? null };
}

/**
 * Réseaux › Implanter (0.236.0, Expert) : on ouvre Implanter › Ligne sur la ligne du réseau (axe ou bord du fond de tranchée,
 * à l'altitude choisie) ; la fiche et le gros bouton « Implanter » sont ceux de toute ligne.
 */
function implanterUnReseau({ nom, sommets, decalage, reseauId }) {
  if (!recepteurDisponible()) {
    afficherMessage('Implanter : seulement dans Topo Android, avec le GNSS', 4000);
    return;
  }
  const ligne = nouvelleLigneAImplanter(nom, sommets, null, { parSegment: false });
  ligne.decalage = decalage;
  ligne.reseauId = reseauId;
  implanter.ligne = ligne;
  implanter.ligneAValider = true;
  implanter.talusId = null;
  implanter.pointsLigne = [];
  terrain.implantation = 'ligne';
  choisirModeTerrain('controler');
  afficherOnglet('terrain');
  montrerImplantation();
}

/** Ligne à implanter pour l'écran Terrain : nom, longueur, segments, sens, début, fin, réglages. */
function resumeLigne() {
  const ligne = implanter.ligne;
  const sommets = sommetsDeLaLigne();
  return {
    nom: ligne.nom,
    longueur: longueurPolyligne(sommets),
    nbSegments: ligne.sommets.length - 1,
    segment: ligne.segment,
    inverse: ligne.inverse,
    reseauId: ligne.reseauId ?? null,
    decalage: ligne.decalage,
    altitudes: altitudesDesBouts(),
    altitudesDuPlan: sommets.every((s) => s.altitude != null),
    debut: sommets[0],
    fin: sommets.at(-1),
  };
}

/**
 * Réglages d'un plan DXF (liste des plans, ou menu « Plans » du plan) : visible (œil), couleur
 * (null = celles du DXF) et nom court (« Bordures »).
 */
function reglerPlanDxf(id, { visible, couleur, nom, transparence }) {
  const choisi = projet.plansDxf.find((p) => p.id === id);
  if (!choisi) return;
  if (visible !== undefined) choisi.visible = visible;
  if (couleur !== undefined) choisi.couleur = couleur;
  // Plan PDF (0.132.0) : le préfixe « PDF- » reste devant, quoi qu'on tape.
  if (nom !== undefined && sansPrefixe(nom, choisi.pdf ? PREFIXE_PDF : '').trim()) choisi.nom = choisi.pdf ? avecPrefixe(nom, PREFIXE_PDF) : nom.trim();
  if (transparence !== undefined) choisi.transparence = Math.min(100, Math.max(0, Math.round(transparence)));
  // Seulement montrer / cacher : réglage de la tablette (0.128.1), permis aussi en lecture seule.
  if (couleur === undefined && nom === undefined && transparence === undefined) affichageModifie();
  else modifie();
}

/**
 * Plan DXF ou calque montré / caché (0.128.1) : c'est l'affichage de cette tablette (voir
 * projet/affichage-appareil.js), donc permis même sans la main sur le projet (lecture seule).
 */
function affichageModifie() {
  noterAffichage(projet);
  if (lectureSeule()) {
    recalculer();
    return;
  }
  modifie();
}

/** Mode Contrôler : la surface choisie devient la surface affichée (plan, Calculs › Surfaces). */
function montrerSurfaceControle() {
  const index = projet.surfaces.findIndex((s) => s.id === terrain.surfaceId);
  if (index >= 0) editeurSurfaces.choisir(index);
}

/** Mode « Altitude » : seulement monter / descendre pour atteindre l'altitude tapée (pas de position). */
function calculerAltitudeVoulue(etat) {
  const voulue = terrain.altitudeVoulue;
  if (voulue == null) return { message: 'Tape l\'altitude voulue' };
  const position = etat.connecte && etat.recu ? etat.position : null;
  if (!position) return { message: etat.connecte ? 'En attente de la position…' : 'Récepteur non connecté' };
  if (!etat.autorise) return { message: etat.raison ?? 'Position pas fiable' };
  const ecart = ecartSurface(voulue, position.altitude);
  return { ecart, classe: classeEcart(ecart), altitudeSurface: voulue, altitudeCanne: position.altitude, message: null };
}

/**
 * Mode Contrôler, à chaque état du récepteur : de combien monter ou descendre pour être sur la
 * surface choisie, et les coupes autour du récepteur. L'écart n'est donné que si le point serait
 * accepté par la règle de prise de point (RTK fixe et inclinaison prête) ; sinon, la raison.
 */
/** 0.426.0 (n° 88) : distance à la ligne suivie et côté (selon la direction de marche), ou null. */
function ligneSuivieControle(position, orientation) {
  if (!ligneSuivieActive() || !position) return null;
  const resultat = distanceALigneSuivie(position, implanter.ligneSuivie.sommets, orientation?.azimut ?? null);
  return resultat ? { nom: implanter.ligneSuivie.nom, distance: resultat.distance, cote: resultat.cote } : null;
}

/**
 * Les deux coupes du contrôle d'une surface autour de la canne (perpendiculaire et dans l'axe), sur demiLongueur (m) de
 * chaque côté. c : { position, azimut, surface, triangles, delta (m), fiable }.
 */
function coupesDuControle({ position, azimut, surface, triangles, delta, fiable }, demiLongueur) {
  const coupes = {};
  for (const sens of ['perpendiculaire', 'axe']) {
    const { debut, fin } = extremitesCoupe(position, azimut, demiLongueur, sens);
    const base = profilSurface(triangles, debut, fin);
    // Case « Cana » (0.236.0, Expert) : les tuyaux et tranchées des réseaux que la coupe croise.
    const longueurCoupe = Math.hypot(fin.est - debut.est, fin.nord - debut.nord);
    const chercheur = altitudeDeSurface(surface.id);
    const lesReseaux = terrain.cana && aAcces('expert') ? tousLesReseaux() : [];
    const reseauxCoupe = lesReseaux.length > 0
      ? tuyauxSurCoupe(lesReseaux, debut, fin, chercheur ? (d) => chercheur(debut.est + ((fin.est - debut.est) * d) / longueurCoupe, debut.nord + ((fin.nord - debut.nord) * d) / longueurCoupe) : null)
      : [];
    coupes[sens] = {
      debut,
      fin,
      reseaux: reseauxCoupe,
      ifc: objetsIfcSurCoupe(projet.plansDxf, debut, fin), // 0.262.0 : maquettes IFC affichées
      lignes: decalerProfil(base, delta),
      lignesBase: delta ? base : null,
      delta,
      demiLongueur,
      altitudeCanne: fiable ? position.altitude : null,
    };
  }
  return coupes;
}
let dernierControleCoupe = null;

/**
 * 0.529.0 (n° 197, dès Base) : une coupe d'Implanter › Surface en grand, pour la fenêtre `leve/profil-grand.js` : la même
 * coupe, 4 fois plus large autour de la canne (pour pouvoir se déplacer dedans). null sans position ni orientation.
 */
function coupeDirecteEnGrand(sens, { exageration }) {
  const c = dernierControleCoupe;
  if (!c || ongletContexte !== 'terrain') return null;
  const coupe = coupesDuControle(c, 4 * terrain.demiLongueur)[sens];
  const ecart = c.fiable && c.altitudeSurface != null ? ecartSurface(c.altitudeSurface, c.position.altitude) : null;
  return {
    svg: svgCoupeDirecte({ ...TITRES_COUPES[sens], ...coupe, classe: c.classe, sens, exageration, grille: true }),
    exageration,
    titre: c.surface.nom ?? '',
    lecture: `Canne : Z ${formaterNombre(c.position.altitude)}${c.altitudeSurface == null ? '' : ` · surface ${formaterNombre(c.altitudeSurface)}`}${ecart == null ? '' : ` · ${ecart > 0 ? 'Monter' : 'Descendre'} ${formaterNombre(Math.abs(ecart))} m`}`,
  };
}
// Toucher une coupe d'Implanter › Surface l'ouvre en grand (la zone est redessinée 5 fois par seconde : on écoute la zone).
document.addEventListener('click', (evenement) => {
  const sens = evenement.target.closest?.('[data-vivant="coupe-perpendiculaire"], [data-vivant="coupe-axe"]')?.dataset.vivant.replace('coupe-', '');
  if (!sens || !dernierControleCoupe) return;
  ouvrirProfilGrand({ nom: TITRES_COUPES[sens].titre, suivre: false, exagerations: EXAGERATIONS_COUPE, exageration: terrain.exagerationCoupe, dessiner: (options) => coupeDirecteEnGrand(sens, options) });
});

function calculerControle(etat, orientation) {
  if (terrain.implantation === 'altitude') return calculerAltitudeVoulue(etat);
  const surface = projet.surfaces.find((s) => s.id === terrain.surfaceId);
  // 0.408.0 (n° 45) : sans surface, les coupes disent pourquoi (et pas « en attente de la position »).
  if (!surface) return { message: 'Choisis une surface', messageCoupes: 'pas de surface choisie' };
  const triangles = trianglesDeSurface(surface.id);
  if (triangles.length === 0) return { message: 'Cette surface n\'a pas encore de triangles', messageCoupes: 'surface sans triangles' };
  const position = etat.connecte && etat.recu ? etat.position : null;
  if (!position) return { message: etat.connecte ? 'En attente de la position…' : 'Récepteur non connecté' };

  const altitudeBase = altitudeSurSurface(triangles, position.est, position.nord);
  const delta = aAcces('intermediaire') ? deltaSurface : 0;
  const altitudeSurface = altitudeBase == null ? null : altitudeBase + delta;
  const fiable = Boolean(etat.autorise);
  let message = null;
  if (!fiable) message = etat.raison ?? 'Position pas fiable';
  else if (altitudeSurface == null) message = 'Hors surface';
  const ecart = message ? null : ecartSurface(altitudeSurface, position.altitude);

  // Coupes : sans orientation connue, on les oriente nord-sud et est-ouest.
  const azimut = orientation.azimut ?? 0;
  const coupes = coupesDuControle({ position, azimut, surface, triangles, delta, fiable }, terrain.demiLongueur);
  // 0.529.0 (n° 197) : gardé pour la coupe ouverte en grand (redessinée plus large autour de la canne).
  dernierControleCoupe = orientation.azimut == null ? null : { position, azimut, surface, triangles, delta, fiable, classe: ecart == null ? null : classeEcart(ecart), altitudeSurface };
  // 0.248.0 (demande du 16.11) : sans orientation (inclinaison pas prête, ou pas encore de direction de marche), on ne sait pas
  // dans quel sens est la coupe : pas de coupe (cadre vide + message), au lieu d'une coupe nord-sud / est-ouest trompeuse.
  if (orientation.azimut == null) {
    const messageCoupes = suiviOrientation.source === 'marche' ? 'avance pour donner la direction' : 'inclinaison en attente';
    return { ecart, classe: ecart == null ? null : classeEcart(ecart), altitudeSurface, altitudeCanne: position.altitude, message, coupes: null, messageCoupes, ligne: ligneSuivieControle(position, orientation) };
  }
  return {
    ecart,
    classe: ecart == null ? null : classeEcart(ecart),
    altitudeSurface,
    altitudeCanne: position.altitude,
    message,
    coupes,
    ligne: ligneSuivieControle(position, orientation),
  };
}

// Boussole de la tablette (implantation : savoir où est le nord) : l'aiguille tourne au plus une
// fois par image affichée.
{
  let capEnAttente = null;
  ecouterBoussole((cap) => {
    capBoussoleTablette = cap;
    if (capEnAttente === null) {
      requestAnimationFrame(() => {
        ecranLeve?.mettreAJourBoussole(capEnAttente);
        plan.mettreAJourBoussoleTablette(capEnAttente);
        capEnAttente = null;
      });
    }
    capEnAttente = cap;
  });
}

// Barre du récepteur sous l'en-tête (toujours là dans l'appli Android) : la toucher ouvre la fenêtre du récepteur.
if (recepteurDisponible()) {
  mettreAJourBandeaux(null, null);
  // 0.161.0 : ouvert depuis le menu, la fenêtre du récepteur ramène au menu en se fermant.
  document.addEventListener('ouvrir-recepteur', (evenement) => boutonRecepteur?.ouvrir({ quandFerme: evenement.detail?.retourMenu ? () => navigation.ouvrirPage() : null }));
}
// État du récepteur, 5 fois par seconde : bandeaux, bloc de levé, position sur le plan.
if (recepteurDisponible()) {
  ecouterRecepteur((etat) => {
    // RX2 qui vient de se connecter : rappel du contrôle s'il en faut un (voir proposerControle).
    const vientDeSeConnecter = Boolean(etat.connecte) && !etatRecepteur?.connecte;
    // Fix RTK perdu ou retrouvé (0.90.0) : son et vibration, récepteur toujours connecté.
    const fixAvant = etatRecepteur?.connecte && etatRecepteur?.recu && etatRecepteur.qualite === 4;
    const fixMaintenant = etat.connecte && etat.recu && etat.qualite === 4;
    if (etatRecepteur?.connecte && etatRecepteur.recu && etat.connecte && etat.recu && fixAvant !== fixMaintenant) {
      if (fixMaintenant) sonRetourFix();
      else sonPerteFix();
      vibrer(fixMaintenant ? 60 : [200, 100, 200]);
    }
    etatRecepteur = etat;
    // Mesure rapide : « ＋ Point » de la bande suit l'état du récepteur (prêt ou non).
    if (ongletContexte === 'mesure-rapide' || ongletContexte === 'annotation') navigation?.mettreAJour();
    if (vientDeSeConnecter) proposerControleApresDelai();
    mettreAJourBandeaux(etat, etat.connecte ? null : positionTablette, terrain.hauteurCanne ?? null);
    boutonRecepteur?.mettreAJour(etat);
    const orientation = suiviOrientation.ajouter(etat, performance.now(), capBoussoleTablette);
    if (terrain.plusProche && aAcces('expert')) viserLePlusProche();
    const enPoint = enImplantationDePoint();
    const enLigne = enImplantationDeLigne();
    const controle = terrain.mode === 'controler' && !enPoint && !enLigne ? calculerControle(etat, orientation) : null;
    let implantation = enPoint ? calculerImplantation(etat, orientation) : null;
    if (enAutocontrole() && autocontrole.cible) implantation = calculerImplantation(etat, orientation, autocontrole.cible);
    const talus = enTalus();
    const implantationLigne = enLigne && !talus && !implanter.ligneAValider ? calculerImplantationLigne(etat, orientation) : null;
    const implantationTalus = talus && !implanter.ligneAValider ? calculerImplantationTalus(etat) : null;
    ecranLeve.mettreAJourRecepteur(etat, { orientation, controle, implantation, implantationLigne, implantationTalus });
    montrerLame();
    mettreAJourBip(controle);
    const position = etat.connecte && etat.recu ? etat.position : null;
    // Coupes affichées (mode Implanter) : leur trait en pointillés sur le plan.
    // 0.144.0 : une seule coupe (en Base, toujours dans l'axe).
    const vues = estModeBase() || terrain.vueCoupes === 'axe' ? ['axe'] : ['perpendiculaire'];
    // Seulement dans l'onglet Terrain (ailleurs, la croix des coupes n'a rien à faire sur le plan).
    const traits = controle?.coupes && ongletContexte === 'terrain' ? vues.map((sens) => ({ sens, debut: controle.coupes[sens].debut, fin: controle.coupes[sens].fin })) : [];
    // Ligne : trait en pointillés jusqu'au point de la ligne en face de la canne.
    // Talus : trait jusqu'à l'entrée en terre (ou au bord du talus) en face de la canne.
    const vers = implantationLigne?.ligne?.cible ?? (implantationTalus?.message ? null : implantationTalus?.talus?.cible) ?? null;
    const cotes = implantationTalus ? cotesTalus(implantationTalus) : cotesLigne(implantationLigne);
    // Sans RX2 connecté : la position du GPS de la tablette, en gris avec son cercle de précision.
    dernierAzimut = orientation.azimut ?? null;
    // Delta en cours (Lever) : le point décalé se voit sur le plan avant Enreg. Pts.
    const delta = deltaEnMetres();
    const decale = position && ongletContexte === 'terrain' && terrain.mode === 'lever' && deltaActif(delta) ? pointAvecDelta(position, delta, orientation.azimut) : null;
    const tablette = !etat.connecte && positionTablette ? { est: positionTablette.est, nord: positionTablette.nord, prete: false, tablette: true, precision: positionTablette.precision, azimut: null } : null;
    suivreCoupeIfcAuRecepteur();
    // 0.461.0 (n° 133) : sur le menu, seulement la canne (ni coupes, ni trait vers la ligne, ni cotes, ni delta).
    const menu = document.body.classList.contains('page-applis-ouverte');
    plan.afficherPosition(position ? { est: position.est, nord: position.nord, prete: Boolean(etat.inclinaisonPrete), azimut: orientation.azimut, coupes: menu ? [] : traits, vers: menu ? null : vers, cotesLigne: menu ? null : cotes, delta: menu ? null : decale } : tablette);
  });
  // GPS de la tablette : gardé ici, montré avec l'état suivant du RX2 (5 fois par seconde).
  ecouterPositionTablette((position) => {
    positionTablette = position && Number.isFinite(position.est) && Number.isFinite(position.nord) ? position : null;
    majPrecisionAnnotation();
  });
}

/**
 * Nouveau projet (0.74.0) : une fenêtre (affaire, désignation) ; le projet n'est créé qu'avec
 * « OK » (fenêtre fermée : rien ne change). On reste sur l'onglet Projet. Renvoie vrai si créé.
 */
const NOUVEAU_DOSSIER = '+nouveau';

/** Choix d'un dossier pour une liste (0.125.0) : les dossiers, « Sans dossier », et en Expert « + Nouveau dossier… ». */
function choixDeDossiers() {
  return [
    ...dossiersTries(lireDossiers()).map((d) => [d.id, d.nom]),
    [SANS_DOSSIER, 'Sans dossier'],
    ...(aAcces('expert') ? [[NOUVEAU_DOSSIER, '+ Nouveau dossier…']] : []),
  ];
}

/** Demande le nom d'un nouveau dossier et le crée ; renvoie son id, ou null. */
async function creerDossierDemande() {
  const nom = await demanderTexte({ titre: 'Nouveau dossier', texte: 'Nom du dossier (ex. Maxime)', valeur: '' });
  if (nom == null) return null;
  const resultat = ajouterDossier(lireDossiers(), nom);
  if (resultat.erreur) {
    afficherMessage(resultat.erreur, 4000);
    return null;
  }
  ecrireDossiers(resultat.dossiers);
  return resultat.id;
}

/**
 * 0.161.0 (demande du 08.11) : « Nouveau projet » = une page à part (nom, désignation, dossier), comme
 * Import / Exporter / Contenu ; « ← » ramène au menu. Le projet n'est créé qu'avec « Créer le projet ».
 */
function creerNouveauProjet() {
  const avecDossiers = lireDossiers().liste.length > 0 || aAcces('expert');
  const zone = document.querySelector('#nouveau-projet');
  zone.innerHTML = `
    <label>Affaire<input type="text" data-clavier="numero" data-champ="affaire" placeholder="ex. 10 203" /></label>
    <label>Désignation<input type="text" data-champ="lieu" placeholder="ex. Gland, plateforme Migros" /></label>
    ${avecDossiers ? `<label>Dossier<select data-champ="dossier">${choixDeDossiers().map(([v, t]) => `<option value="${echapper(v)}" ${v === dossierDuProjet(lireDossiers(), projet.id) ? 'selected' : ''}>${echapper(t)}</option>`).join('')}</select></label>` : ''}
    <button type="button" class="bouton" data-action="creer-projet"><strong>Créer le projet</strong></button>`;
  ouvrirPartieProjet('nouveau');
  zone.querySelector('input')?.focus();
  return true;
}

/** « Créer le projet » de la page Nouveau projet. */
async function validerNouveauProjet() {
  const zone = document.querySelector('#nouveau-projet');
  const valeur = (cle) => zone.querySelector(`[data-champ="${cle}"]`)?.value.trim() ?? '';
  const nouveau = nouveauProjetSansNom();
  nouveau.cartouche.affaire = valeur('affaire');
  nouveau.cartouche.lieu = valeur('lieu');
  let dossier = zone.querySelector('[data-champ="dossier"]') ? valeur('dossier') : SANS_DOSSIER;
  if (dossier === NOUVEAU_DOSSIER) dossier = (await creerDossierDemande()) ?? SANS_DOSSIER;
  if (dossier) ecrireDossiers(rangerProjet(lireDossiers(), nouveau.id, dossier));
  await changerDeProjet(() => ouvrir(nouveau, { changerOnglet: false }));
  zone.innerHTML = '';
  afficherOnglet('projets'); // sans page : ouvre le menu
  afficherMessage(`Projet « ${titreProjet(nouveau)} » créé`);
}
document.querySelector('#nouveau-projet').addEventListener('click', (evenement) => {
  if (evenement.target.closest('[data-action="creer-projet"]')) validerNouveauProjet();
});
document.querySelector('#nouveau-projet').addEventListener('keydown', (evenement) => {
  if (evenement.key === 'Enter' && evenement.target.matches('input')) validerNouveauProjet();
});

const actionsProjet = {
  renommer: (nom) => {
    projet.nom = nom; // facultatif : le projet se reconnaît à son affaire et son lieu
    modifie();
  },
  changerCartouche: (champ, valeur) => {
    projet.cartouche[champ] = valeur;
    modifie();
  },
  // Crayon à côté du projet ouvert (0.84.0) : affaire et désignation dans une fenêtre, comme au « Nouveau projet ».
  // Dossiers de projets (0.125.0, Expert) : ranger un projet, créer / renommer / supprimer un dossier.
  rangerProjet: async (id) => {
    if (!aAcces('expert')) return;
    const actuel = dossierDuProjet(lireDossiers(), id);
    const choix = await demanderChoix({
      titre: 'Ranger dans le dossier',
      boutons: [
        ...choixDeDossiers().map(([cle, texte]) => ({ cle: cle || 'sans', texte: `${texte}${cle === actuel && cle !== NOUVEAU_DOSSIER ? ' ✓' : ''}`, principal: cle === actuel })),
        { cle: 'fermer', texte: 'Fermer' },
      ],
    });
    if (!choix || choix === 'fermer') return;
    let dossier = choix === 'sans' ? SANS_DOSSIER : choix;
    if (dossier === NOUVEAU_DOSSIER) {
      dossier = await creerDossierDemande();
      if (dossier == null) return;
    }
    ecrireDossiers(rangerProjet(lireDossiers(), id, dossier));
    afficherEcranProjet();
  },
  carteProjets: () => ouvrirCarteDesProjets(),
  gererDossier: async (action, dossierId) => {
    if (!aAcces('expert')) return;
    const dossiers = lireDossiers();
    if (action === 'nouveau-dossier') await creerDossierDemande();
    else if (action === 'renommer-dossier') {
      const actuel = dossiers.liste.find((d) => d.id === dossierId);
      if (!actuel) return;
      const nom = await demanderTexte({ titre: 'Renommer le dossier', valeur: actuel.nom });
      if (nom == null) return;
      const resultat = renommerDossier(dossiers, dossierId, nom);
      if (resultat.erreur) afficherMessage(resultat.erreur, 4000);
      else ecrireDossiers(resultat.dossiers);
    } else if (action === 'supprimer-dossier') {
      const existants = [...resumes.map((r) => r.id), ...(partage?.etat.projetsDrive ?? []).map((p) => p.projetId)];
      const resultat = supprimerDossier(dossiers, dossierId, existants);
      if (resultat.erreur) {
        afficherMessage(resultat.erreur, 5000);
        return;
      }
      const nom = dossiers.liste.find((d) => d.id === dossierId)?.nom ?? '';
      if (!confirm(`Supprimer le dossier « ${nom} » ?`)) return;
      ecrireDossiers(resultat.dossiers);
    }
    afficherEcranProjet();
  },
  modifierProjet: async () => {
    if (refuserEnLectureSeule()) return;
    const valeurs = await demanderChamps({
      titre: 'Renommer le projet',
      champs: [
        { cle: 'affaire', titre: 'Affaire', exemple: 'ex. 10 203', valeur: projet.cartouche.affaire ?? '', clavier: 'numero' },
        { cle: 'lieu', titre: 'Désignation', exemple: 'ex. Gland, plateforme Migros', valeur: projet.cartouche.lieu ?? '' },
      ],
    });
    if (!valeurs) return;
    projet.cartouche.affaire = valeurs.affaire;
    projet.cartouche.lieu = valeurs.lieu;
    modifie();
  },
  exporterProjet: async (id) => {
    const lu = id === projet.id ? projet : await stockage.lireProjet(id);
    if (!lu) return;
    const complet = completerProjet(lu);
    telecharger(new Blob([ecrireFichierProjet(complet)], { type: 'application/json' }), `${nomDeFichierProjet(complet)}.topo.json`);
  },
  // Nouveau projet (0.74.0) : une fenêtre (affaire, désignation) ; le projet n'est créé qu'avec
  // « OK » (fenêtre fermée : rien ne change). On reste sur l'onglet Projet.
  nouveauProjet: () => creerNouveauProjet(),
  // 0.346.0 : une ligne d'« Ouvrir » par affaire : l'affaire est retenue pour cette tablette, puis le projet s'ouvre (ou reste ouvert).
  ouvrirAffaire: (id, idAffaire) => {
    retenirAffaire(id, idAffaire);
    if (projet?.id === id) {
      choisirAffaire(idAffaire);
      navigation?.ouvrirPage?.();
      return undefined;
    }
    return actionsProjet.ouvrirProjet(id);
  },
  ouvrirProjet: (id) => avecChargement(async () => {
    const lu = await stockage.lireProjet(id);
    if (lu) await changerDeProjet(() => ouvrir(completerProjet(lu)));
  }),
  dupliquerProjet: async (id) => {
    const lu = id === projet.id ? projet : await stockage.lireProjet(id);
    if (lu) await changerDeProjet(() => ouvrir(dupliquerProjet(completerProjet(lu), lu.nom ? `${lu.nom} (copie)` : 'copie'), { changerOnglet: false }));
  },
  supprimerProjet: async (id) => {
    const resume = resumes.find((r) => r.id === id);
    const surDrive = partage?.etat.projetsDrive.some((p) => p.projetId === id);
    if (!resume || !confirm(`Supprimer le projet « ${resume.titre} » de cet appareil ?${surDrive ? '\n\nLa copie sur Google Drive reste.' : ''}`)) return;
    await supprimerDeLAppareil(id);
  },
  // Supprimer partout : sur cet appareil et sur Google Drive (dossier mis à la corbeille de Drive).
  supprimerPartout: async (id) => {
    const surDrive = partage?.etat.projetsDrive.find((p) => p.projetId === id);
    const titre = resumes.find((r) => r.id === id)?.titre ?? surDrive?.titre ?? 'ce projet';
    if (!confirm(`Supprimer « ${titre} » partout : sur cet appareil ET sur Google Drive (pour tous les appareils) ?`)) return;
    if (resumes.some((r) => r.id === id)) await supprimerDeLAppareil(id);
    try {
      await partage?.supprimerDeDrive(id);
      afficherMessage(`« ${titre} » supprimé partout`, 3000);
    } catch (erreur) {
      alert(`Suppression sur Google Drive impossible : ${erreur.message}.`);
    }
  },
  importerFichierProjet: async (fichier) => {
    const { projet: lu, erreur } = lireFichierProjet(await fichier.text());
    if (erreur) {
      alert(`Impossible d'ouvrir « ${fichier.name} » : ${erreur}.`);
      return;
    }
    if (resumes.some((r) => r.id === lu.id) && !confirm(`Le projet « ${titreProjet(lu)} » existe déjà sur cet appareil. Le remplacer par le fichier ?`)) {
      return;
    }
    await changerDeProjet(() => ouvrir(lu));
  },
  // --- Partage par Google Drive ---
  connecterDrive: () => partage.connecter(),
  deconnecterDrive: () => partage.deconnecter(),
  nommerAppareil: (nom) => partage.nommerAppareil(nom),
  envoyerDrive: () => partage.envoyerMaintenant(),
  reprendreLaMain: () => partage.prendreLaMain(),
  // 0.257.0 : un projet de Drive ouvert depuis la liste / la carte mène au menu (page Applications), comme un projet de l'appareil.
  ouvrirDrive: (dossierId) => avecChargement(async () => {
    const avant = projet.id;
    await partage.ouvrirDepuisDrive(dossierId);
    if (projet.id !== avant) afficherOnglet('projets');
  }),
  // 0.217.0 : relecture silencieuse de la liste de Drive (ouverture de la liste des projets) ; pas de message si ça échoue.
  rafraichirDriveEnDouce: () => { if (partage?.etat.connecte) partage.rafraichirListe().catch(() => {}); },
  rafraichirDrive: () => partage.rafraichirListe().catch((erreur) => afficherMessage(`Drive : ${erreur.message}`, 4000)),
};
const ecranProjet = creerEcranProjet(document.querySelector('#projets'), actionsProjet, document.querySelector('#projets-suite'));

/** Supprime un projet de cet appareil ; si c'était le projet ouvert, on en ouvre un autre. */
async function supprimerDeLAppareil(id) {
  await stockage.supprimerProjet(id);
  if (id === projet.id) {
    const restants = (await stockage.listerProjets()).sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));
    await ouvrir(restants[0] ? completerProjet(restants[0]) : nouveauProjetSansNom(), { changerOnglet: false });
    partage?.apresOuverture();
  }
  await rafraichirListe();
  afficherEcranProjet();
}

/** Onglet Projet, avec l'état du partage par Drive. */
// Dossiers de projets (0.125.0) : un autre appareil a changé le classement (listes partagées reçues de Drive).
surChangementListes(() => afficherEcranProjet());

// 0.407.0 (demande n° 37) : une liste d'utilisateurs reçue de Drive est mise à la règle MGO (au démarrage : listes-partagees.js).
surChangementListes((_l, { depuisDrive } = {}) => { if (depuisDrive) setTimeout(abreviationsAJour, 0); });

function afficherEcranProjet() {
  ecranProjet.afficher(projet, resumes, partage ? { etat: partage.etat, appareil: partage.appareil() } : null);
}

/**
 * Ouvre un autre projet (action "ouvrirAutre") : le projet ouvert est d'abord envoyé sur Drive et
 * rendu (verrou), puis le nouveau est comparé à sa version de Drive.
 */
async function changerDeProjet(ouvrirAutre) {
  await avecChargement(async () => {
    partage?.avantDeChanger(); // en arrière-plan : l'autre projet s'ouvre sans attendre internet
    await ouvrirAutre();
    partage?.apresOuverture();
  });
}

/**
 * « Chargement du projet… » (0.151.0, demande du 06.11) : écran plein et opaque pendant qu'un autre
 * projet s'ouvre, pour ne plus voir l'ancien projet le temps que le nouveau charge. Les fenêtres
 * (prise de main, erreurs) passent au-dessus (elles sont dans la couche du haut du navigateur).
 */
let chargementsEnCours = 0;
async function avecChargement(travail) {
  chargementsEnCours += 1;
  let ecran = document.querySelector('.ecran-chargement');
  if (!ecran) {
    ecran = document.createElement('div');
    ecran.className = 'ecran-chargement';
    ecran.setAttribute('role', 'status');
    ecran.innerHTML = '<span class="roue-attente" aria-hidden="true"></span><strong>Chargement du projet…</strong>';
    document.body.append(ecran);
  }
  // Laisse le navigateur dessiner l'écran avant le travail (sinon il n'apparaît qu'à la fin).
  await new Promise((fin) => requestAnimationFrame(() => setTimeout(fin, 0)));
  try {
    return await travail();
  } finally {
    chargementsEnCours -= 1;
    if (chargementsEnCours === 0) ecran.remove();
  }
}

let renduParInactivite = false; // 0.123 : main rendue par le site après 5 min (reprise au premier geste, même en Expert)
let fermerPopupLectureSeule = null;
partage = creerPartage({
  obtenirProjet: () => projet,
  titreDe: (p) => titreProjet(p),
  lireLocal: async (id) => {
    const lu = await stockage.lireProjet(id);
    return lu ? completerProjet(lu) : null;
  },
  ouvrirProjet: (nouveau) => ouvrir(completerProjet(nouveau), { changerOnglet: false }),
  // Projet qu'un autre appareil a en main (0.76.0) : lecture seule, ou prendre la main (Expert).
  demanderPriseDeMain: (verrou, titre, { avecAnnuler = false } = {}) => demanderChoix({
    titre: `${verrou.nom} a la main sur « ${titre} »`,
    texte: verrou.depuis ? `depuis ${new Date(verrou.depuis).toLocaleString('fr-CH', { dateStyle: 'short', timeStyle: 'short' })}` : '',
    boutons: [
      { cle: 'lecture', texte: 'Voir en lecture seule', detail: 'voir et implanter, sans rien enregistrer', principal: true },
      // 0.419.0 (n° 94) : la même personne sur un autre appareil prend la main sans code, dans tous les modes.
      ...(memeUtilisateur(verrou, appareilDuJournal().utilisateur)
        ? [{ cle: 'prendre', texte: 'Prendre la main', detail: `c'est toi sur ${verrou.nom} : il passe en lecture seule` }]
        : aAcces('expert') ? [{ cle: 'prendre', texte: 'Prendre la main', detail: `code de sécurité ; ${verrou.nom} sera mis en attente` }] : []),
      ...(avecAnnuler ? [{ cle: 'annuler', texte: 'Ne pas ouvrir' }] : []),
    ],
  }).then((cle) => (cle === 'annuler' ? null : cle)),
  autoriserPrise: async (verrou) => {
    if (memeUtilisateur(verrou, appareilDuJournal().utilisateur)) return true; // 0.419.0 (n° 94)
    if (!aAcces('expert')) {
      afficherMessage('Prendre la main : seulement en mode Expert', 4000);
      return false;
    }
    return demanderCode(`Prendre la main à ${verrou.nom}`);
  },
  quandMainPrise: (verrou) => montrerAttenteMain(verrou),
  quandMainRendue: (nom, { repris = true } = {}) => {
    fermetureAttente?.abort();
    // Fenêtre avec « OK » (0.84.0) : un petit message passait inaperçu. Le projet est déjà repris.
    vibrer([200, 100, 200]);
    demanderChoix({
      titre: `${nom} a rendu la main`,
      texte: repris ? 'Le projet est mis à jour et tu as de nouveau la main.' : 'Le projet est mis à jour. Il reste en lecture seule : touche la main en haut pour la reprendre.',
      boutons: [{ cle: 'ok', texte: 'OK', principal: true }],
    });
  },
  quandChange: () => {
    afficherEcranProjet();
    mettreAJourEtatEntete();
    fenetreReglages?.rafraichir();
    montrerAttenteSynchro();
    // Main reprise : le popup « Lecture seule » se ferme (0.123).
    if (partage?.etat.rendu?.projetId !== projet.id) {
      renduParInactivite = false;
      fermerPopupLectureSeule?.();
    }
  },
  message: (texte) => afficherMessage(texte, 4000),
});

// L'appli passe en arrière-plan (on change d'appli, on éteint l'écran) : on envoie tout de suite.
// Elle revient (0.103.4) : le verrou est vérifié tout de suite (main prise entre-temps, version
// envoyée par un autre appareil pendant l'absence), sans attendre la vérification des 30 s.
// 0.456.0 (n° 130) : Topo Web : pastille « Mettre à jour » quand une nouvelle version est prête (projet enregistré avant).
surveillerMiseAJourSite({
  bouton: document.querySelector('#pastille-maj-site'),
  base: import.meta.env.BASE_URL,
  dansAppli: estDansAppliAndroid() || estDansAppliWindows(),
  avantRecharger: async () => {
    clearTimeout(minuterie);
    await enregistrer();
  },
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') partage.envoyerMaintenant();
  else partage.verifierMaintenant();
});

const plan = creerPlan(document.querySelector('#plan'), {
  quandSurvol: (position, tolerance, options) => survolMesureRapide(position, tolerance, options), // 0.415.0 (n° 70)
  lirePoignees: () => poigneesMesureRapide(), // 0.415.0 (n° 70)
  quandMessage: (texte) => afficherMessage(texte, 3500), // 0.408.0 (n° 53) : appui long sur Plan, Points, Surface
  dossiersDuProjet: () => lireSousDossiers(projet),
  // Z sous la souris : altitude de la surface choisie dans Implanter (rien si pas de surface ou hors surface).
  altitudeEn: (est, nord) => {
    const chercheur = altitudeDeSurface(terrain.surfaceId);
    const z = chercheur ? chercheur(est, nord) : null;
    return typeof z === 'number' && Number.isFinite(z) ? z : null;
  },
  quandToucherPosition: toucherPourCoupe,
  peutDeplacerCoupe: () => !refuserEnLectureSeule(),
  quandDeplacerCoupe: (id, bout, position) => {
    const coupe = projet.coupes.find((c) => c.id === id);
    if (!coupe) return;
    coupe[bout] = position;
    modifie();
  },
  quandGlisserCoupe: () => fenetreCoupes?.rafraichir(), // 0.368.0 : la fenêtre Coupe suit le doigt
  // 0.438.0 (n° 112) : souris sur le trait d'une coupe, ou toucher sans glisser : la fenêtre Coupe montre cet endroit.
  quandSurvolCoupe: (id, position) => fenetreCoupes?.montrerDepuisPlan(id, position),
  quandToucherCoupe: (id, position) => fenetreCoupes?.montrerDepuisPlan(id, position),
  // 0.371.0 : bouton « 3D » : nouvelle fenêtre (three.js) ; sans WebGL, l'ancienne vue 3D (plan.js).
  quandOuvrir3d: () => {
    if (!webglDisponible()) {
      afficherMessage('Cet appareil ne sait pas dessiner la vraie 3D (WebGL) : vue 3D simple', 5000);
      return false;
    }
    fenetre3d.ouvrir();
    return true;
  },
  quandCreerCoupe: () => creerCoupeSurPlan(),
  // Un point touché va à la liste en cours : celle d'une mesure (onglet Calculs › Mesures) ou d'une surface.
  quandToucherPoint: (nom) => {
    if (ongletContexte === 'mesures') ecranMesures.toucherPoint(nom);
    else if (toucherPourLever()) ajouterPointTouche(nom);
    else editeurSurfaces.toucherPoint(nom);
  },
  quandToucherMesure: (id) => ecranMesures.choisir(id),
  quandToucherStock: (index) => editeurSurfaces.choisir(index),
  quandToucherTriangle: (triangle) => editeurSurfaces.basculerTriangle(cleTriangle(triangle)),
  quandToucherImplantation: toucherPourImplantation,
  // Appli Plan (0.180.3) : toucher un point d'annotation ouvre sa fiche dans l'application Annotation.
  quandToucherAnnotation: (position, tolerance) => {
    const point = annotationSousLeDoigt(position, tolerance);
    if (!point) return false;
    montrerEncadreAnnotation(point.nom);
    return true;
  },
  quandToucherFichePoint: (point, sousLeDoigt) => toucherPointDuPlan(point, sousLeDoigt),
  quandToucherOutil: (point, sousLeDoigt) => outilDuPlanEnCours() && toucherPointDuPlan(point, sousLeDoigt), // 0.539.0 (n° 203)
  quandSurvolElements: (sousLeDoigt) => elementsSousLeDoigt(null, sousLeDoigt), // 0.478.0 (n° 149) : survol à la souris
  quandToucherSelectionCalques: (position, tolerance) => toucherSelectionCalques(position, tolerance),
  quandChoisirCalques: (mode) => choisirCalques(mode),
  quandChoisirDossiers: (id) => choisirDossiersDeLElement(id),
  quandChoisirAffaires: (id) => choisirAffairesDeLElement(id),
  ajoutAffaire: () => aPlusieursAffaires(projet) && aAcces('expert'),
  // « Voir toute la ligne » (0.118.0) cochée ou décochée (aussi décochée par « Ma position »).
  quandVoirLigne: (coche) => {
    implanter.voirLigne = coche && Boolean(implanter.ligne);
    envoyerImplantationAuPlan();
    if (!coche) plan.rafraichirImplantation();
  },
  quandReglerPlanDxf: (id, changements) => reglerPlanDxf(id, changements),
  // 0.374.0 : plans de chantier sur le plan (case, phase), choix gardé par appareil.
  quandReglerPlanChantier: (id, changements) => {
    ecrireChoixPlanChantier(projet.id, id, changements);
    envoyerPlansChantierAuPlan();
  },
  dessinerChantier: (ctx, vue, liste) => {
    dessinerPlansChantierSurPlan(ctx, vue, liste.filter((d) => !d.constructionsLeve), projet.symboles, envoyerPlansChantierAuPlan);
    if (liste.some((d) => d.constructionsLeve)) constructionsLeve.dessiner(ctx, (e, n) => versEcranVue(e, n, vue));
  },
  // 0.262.0 : coupe en plan des maquettes IFC (choix de la tablette).
  lireCoupeIfc: () => ({ niveaux: niveauxDesIfc((projet.plansDxf ?? []).filter(estPlanIfc)), choix: lireChoixCoupeIfc(projet.id), altitude: altitudeIfcDeLaTablette().altitude }),
  quandChoisirCoupeIfc: (choix) => choisirCoupeIfc(choix),
  // Menu « Points » : cocher / décocher une liste de points ('*' : toutes). Pas une modification
  // du travail (rien à annuler) : on redessine et on enregistre.
  // Couleur d'une liste (menu « Afficher » ; aussi dans Projet › Listes de points).
  quandColorerListe: (id, couleur) => colorerListe(id, couleur),
  quandToucherPhoto: (id) => montrerPhoto(id),
  quandChangerZone: (sommets) => (cadastreAutour.actif() ? cadastreAutour.changerZone(sommets) : batimentsAutour.actif() ? batimentsAutour.changerZone(sommets) : surfaceSwisstopo.changerZone(sommets)),
  quandMontrerListe: (id, visible) => {
    if (typeof id === 'string' && id.startsWith('section:')) {
      // 0.192.0 : case d'une catégorie d'Afficher : toutes ses listes d'un coup.
      const ids = new Set(listesDePoints(projet).filter((l) => l.section === id.slice(8)).map((l) => l.id));
      const cachees = new Set(projet.listesCachees ?? []);
      for (const un of ids) (visible ? cachees.delete(un) : cachees.add(un));
      projet.listesCachees = [...cachees];
    } else if (id === '*') projet.listesCachees = visible ? [] : listesDePoints(projet).map((l) => l.id);
    else montrerListe(projet, id, visible);
    recalculer();
    enregistrer();
  },
  // Menu DXF (0.94.0) : un calque d'un plan, coché ou non.
  quandMontrerCalqueDxf: (id, numero, visible) => {
    const calque = projet.plansDxf.find((p) => p.id === id)?.calques[numero];
    if (!calque) return;
    calque.visible = visible;
    affichageModifie();
  },
  // Bouton « Seul » (0.94.0) : seulement ce sur quoi je travaille (voir listesDuTravail).
  quandBasculerSeul: (actif) => {
    seulTravail = actif;
    // Implanter : « Seul » ne montre que l'élément choisi ; sans élément choisi, rien ne change : on le dit.
    if (actif && ongletContexte === 'terrain' && ecranLeve && terrain.mode === 'controler' && !elementSeul()) {
      afficherMessage('Seul : choisis d\'abord le point, la ligne ou la surface à implanter', 4000);
    }
    recalculer();
    envoyerImplantationAuPlan();
    plan.rafraichirImplantation();
  },
});

// 0.506.0 (demande n° 179, Intermédiaire) : étiquettes des points par règles (bouton « Étiquettes » du plan).
/** Listes de points montrées sur le plan, pour les étiquettes : [{ id, nom, points }]. */
function listesPourEtiquettes() {
  return [
    ...projet.leves.filter((l) => estMontre(projet, l, 'leve')).map((l) => ({ id: l.id, nom: l.nom, points: l.points })),
    { id: '__implanter', nom: 'À implanter', points: projet.aImplanter },
    { id: '__controle', nom: 'Points de contrôle', points: projet.pointsControle },
  ].filter((l) => l.points?.length);
}
/** Catégorie, type, nature et couleur d'un point (points du levé chantier ; les autres : gris, sans type). */
function infosPourEtiquette(point) {
  if (!point.chantier) return { couleur: '#6b7280' };
  const lib = libelleChantier(point.chantier.libelle);
  const sansNat = !lib || lib.libre || lib.sansNature;
  return {
    categorie: lib ? categorieDuLibelle(lib) : '', type: lib?.abreviation ?? point.chantier.libelle ?? '', nature: sansNat ? '' : point.chantier.nature ?? '',
    couleur: sansNat ? (lib ? couleurDuType(lib) : '#6b7280') : couleurNatureChantier(point.chantier.nature, lireNaturesChantier().couleurs),
  };
}
let regleAToucher = null; // « Choisir les points » en cours : id du groupe de points
let modeToucher = 'un'; // 0.525.0 (n° 179) : 'un' (un par un), 'cadre' (rectangle) ou 'type' (tous ceux du même type)
let arreterCadre = null;
function finirToucherEtiquettes() {
  regleAToucher = null;
  arreterCadre?.();
  arreterCadre = null;
  document.querySelector('.bandeau-toucher-etiquettes')?.remove();
  plan.redessinerEtiquettes();
}
/** Le groupe en cours de choix et le réglage relu (ou null si le groupe n'existe plus). */
function groupeAToucher() {
  const reglage = reglageEtiquettes(projet);
  const regle = reglage.regles.find((r) => r.id === regleAToucher);
  return regle ? { reglage, regle } : null;
}
function garderGroupe({ reglage }, message = '') {
  projet.etiquettesPoints = { ...reglage, regles: reglage.regles.map(regleValide) };
  modifie();
  dessinerBandeauToucher();
  plan.redessinerEtiquettes();
  if (message) afficherMessage(message, 2500);
}
/** Bandeau du choix des points : nombre de points, les trois façons de choisir, « Terminer ». */
function dessinerBandeauToucher() {
  const g = groupeAToucher();
  const bandeau = document.querySelector('.bandeau-toucher-etiquettes');
  if (!g || !bandeau) return;
  const bouton = (mode, texte) => `<button type="button" class="${modeToucher === mode ? 'actif' : ''}" data-mode="${mode}" aria-pressed="${modeToucher === mode}">${texte}</button>`;
  bandeau.innerHTML = `<span><b>${echapper(g.regle.nom || 'Groupe de points')}</b> · ${g.regle.points.length} point(s)</span>
    <span class="modes-toucher" role="group" aria-label="Façon de choisir">${bouton('un', 'Un par un')}${bouton('cadre', 'Rectangle')}${bouton('type', 'Par type')}</span>
    <button type="button" class="bouton" data-terminer>Terminer</button>`;
}
function choisirModeToucher(mode) {
  modeToucher = mode;
  arreterCadre?.();
  arreterCadre = null;
  if (mode === 'cadre') {
    arreterCadre = plan.choisirParCadre((dedans) => {
      const g = groupeAToucher();
      if (!g) return;
      const cles = listesPourEtiquettes().flatMap((l) => l.points.filter((p) => Number.isFinite(p.est) && dedans(p.est, p.nord)).map((p) => clePoint(l.id, p.nom)));
      const n = ajouterAuGroupe(g.regle, cles);
      garderGroupe(g, cles.length ? `${n} point(s) ajouté(s)` : 'Aucun point dans ce rectangle');
    });
  }
  dessinerBandeauToucher();
}
/** Toucher un point pendant le choix : un par un = il entre dans le groupe ou en sort ; par type = tous ceux du même type entrent. */
function toucherPointEtiquette(point) {
  const listes = listesPourEtiquettes();
  const liste = listes.find((l) => l.points.some((p) => p.nom === point.nom && p.est === point.est && p.nord === point.nord));
  if (!liste) return false;
  const g = groupeAToucher();
  if (!g) { finirToucherEtiquettes(); return false; }
  const cle = clePoint(liste.id, point.nom);
  if (modeToucher === 'type') {
    const n = ajouterAuGroupe(g.regle, pointsDuMemeType(listes, infosPourEtiquette, liste.id, point));
    garderGroupe(g, `${n} point(s) ajouté(s)`);
    return true;
  }
  g.regle.points = g.regle.points.includes(cle) ? g.regle.points.filter((c) => c !== cle) : [...g.regle.points, cle];
  garderGroupe(g);
  return true;
}
/** 0.525.0 (n° 179) : toucher une étiquette = la régler à part (la cacher, écrire un autre texte, la remettre). */
async function reglerUneEtiquette(cle) {
  if (regleAToucher || refuserEnLectureSeule()) return;
  const reglage = reglageEtiquettes(projet);
  const aPart = reglage.particulieres[cle];
  const nom = cle.split('|').slice(1).join('|');
  const choix = await demanderChoix({
    titre: `Étiquette de ${nom}`,
    boutons: [
      { cle: 'texte', texte: 'Écrire un autre texte…', detail: aPart?.texte ? `aujourd'hui : ${aPart.texte}` : 'à la place de ce que la règle écrit' },
      { cle: 'cacher', texte: 'Cacher cette étiquette' },
      ...(aPart ? [{ cle: 'remettre', texte: 'Remettre comme la règle' }] : []),
    ],
  });
  if (!choix) return;
  let quoi = null;
  if (choix === 'cacher') quoi = { cachee: true };
  else if (choix === 'texte') {
    const texte = await demanderTexte({ titre: `Texte de l'étiquette de ${nom}`, valeur: aPart?.texte ?? '' });
    if (texte === null) return;
    quoi = { texte };
  }
  projet.etiquettesPoints = reglerEtiquette(reglage, cle, quoi);
  modifie();
  plan.redessinerEtiquettes();
  if (choix === 'cacher') afficherMessage('Étiquette cachée (bouton « Étiquettes » › « Tout remettre » pour la revoir)', 4000);
}
plan.definirEtiquettesPoints({
  lister: () => (aAcces('intermediaire') ? etiquettesAMontrer(reglageEtiquettes(projet), listesPourEtiquettes(), infosPourEtiquette) : []),
  // Points du groupe en cours de choix : entourés sur le plan, même si leur étiquette est cachée.
  choisis: () => {
    const g = regleAToucher ? groupeAToucher() : null;
    if (!g) return [];
    const cles = new Set(g.regle.points);
    return listesPourEtiquettes().flatMap((l) => l.points.filter((p) => cles.has(clePoint(l.id, p.nom)) && Number.isFinite(p.est)).map((p) => ({ est: p.est, nord: p.nord })));
  },
  toucher: (cle) => reglerUneEtiquette(cle),
  deplacer: (cle, dx, dy) => {
    const reglage = reglageEtiquettes(projet);
    projet.etiquettesPoints = { ...reglage, decalages: { ...reglage.decalages, [cle]: [dx, dy] } };
    modifie();
  },
  ouvrir: () => ouvrirFenetreEtiquettes({
    projet: () => projet,
    modifie: () => { modifie(); plan.redessinerEtiquettes(); },
    listes: listesPourEtiquettes,
    infosDe: infosPourEtiquette,
    noms: () => ({
      categories: Object.fromEntries(CATEGORIES_CHANTIER),
      types: Object.fromEntries(lireLibellesChantier().map((l) => [l.abreviation, l.nom])),
    }),
    message: (texte) => afficherMessage(texte, 3000),
    toucherPoints: (id) => {
      finirToucherEtiquettes();
      regleAToucher = id;
      modeToucher = 'un';
      const bandeau = document.createElement('div');
      bandeau.className = 'bandeau-toucher-etiquettes';
      bandeau.addEventListener('click', (evenement) => {
        const b = evenement.target.closest('button');
        if (b?.dataset.mode) choisirModeToucher(b.dataset.mode);
        else if (b?.hasAttribute('data-terminer')) finirToucherEtiquettes();
      });
      document.body.append(bandeau);
      dessinerBandeauToucher();
      plan.redessinerEtiquettes();
    },
  }),
});

// 0.301.0 : DAO supprimée (décision du 24.11).

/**
 * Ajoute des photos (réduites) à une surface ou à une mesure : objet.photos. attentePoint : la photo
 * sera rattachée au prochain point enregistré dans ce levé (photo.point = son nom).
 */
async function ajouterPhotos(objet, fichiers, { attentePoint = false, dessiner = false, plus = null, point = null } = {}) {
  // La conversion d'une photo HEIC prend quelques secondes : le message reste affiché jusqu'à la fin.
  afficherMessage('Préparation de la photo…', null);
  const erreurs = [];
  for (const fichier of fichiers) {
    try {
      const photo = await preparerPhoto(fichier);
      if (attentePoint) photo.attentePoint = true;
      if (point) photo.point = point; // 0.520.0 (n° 187) : photo prise après coup depuis la fiche du point
      // 0.517.0 : { nord, cap, boussole } d'une photo vers le Nord.
      if (plus) Object.assign(photo, { nord: Boolean(plus.nord), ...(plus.cap != null ? { cap: plus.cap } : {}), boussole: plus.boussole });
      objet.photos = [...(objet.photos ?? []), photo];
      // 0.188.0 (Levé chantier) : l'éditeur de dessin s'ouvre juste après la photo (fermé sans dessin : la photo reste telle quelle).
      if (dessiner) {
        afficherMessage('Photo prise', 1500);
        await dessinerSurPhoto(photo);
      }
    } catch (erreur) {
      erreurs.push(`${fichier.name} : ${erreur.message}`);
    }
  }
  if (erreurs.length > 0) afficherMessage(`Photo refusée. ${erreurs.join(' ; ')}`, 8000);
  else afficherMessage(`${fichiers.length} photo(s) ajoutée(s)`);
  modifie();
}

/** Ajoute des photos à un point de contrôle (photo.point = son nom, photo.pointId = son id). */
/** Site (0.124) : fiche d'un point de contrôle : position, derniers contrôles, photos (sans mesure, pas de GNSS). */
async function fichePointControle(point) {
  const photos = (projet.photosControle ?? []).filter((ph) => ph.pointId === point.id);
  const controles = projet.controles.filter((c) => c.type === 'mesure' && c.pointId === point.id).slice(-3).reverse();
  const MOTS = { vert: 'OK', orange: 'Limite', rouge: 'Hors tolérance' };
  const ecart = (v) => (v == null ? '—' : `${formaterNombre(v)} m`);
  const texte = [
    `E ${formaterNombre(point.est)} · N ${formaterNombre(point.nord)} · H ${point.altitude != null ? formaterNombre(point.altitude) : '—'}`,
    ...(controles.length > 0
      ? controles.map((c) => `${new Date(c.le).toLocaleDateString('fr-CH')} : ${MOTS[c.resultat.global]} (plan ${ecart(c.ecarts.plan)}, haut. ${ecart(c.ecarts.hauteur)})`)
      : ['Jamais contrôlé']),
  ].join('\n');
  plan.cadrerSur([{ est: point.est, nord: point.nord }], 10);
  const choix = await demanderChoix({
    titre: point.nom,
    texte,
    boutons: [
      ...(photos.length > 0 ? [{ cle: 'voir', texte: `Voir les photos (${photos.length})`, principal: true }] : []),
      { cle: 'fermer', texte: 'Fermer' },
    ],
  });
  if (choix !== 'voir') return;
  if (photos.length === 1) {
    montrerPhoto(photos[0].id);
    return;
  }
  const laquelle = await demanderChoix({
    titre: `Photos de ${point.nom}`,
    boutons: [...photos.map((ph, i) => ({ cle: ph.id, texte: `Photo ${i + 1}`, detail: ph.legende || '' })), { cle: 'fermer', texte: 'Fermer' }],
  });
  if (laquelle && laquelle !== 'fermer') montrerPhoto(laquelle);
}

async function choisirPrendreOuVoir(id) {
  const point = projet.pointsControle.find((p) => p.id === id);
  if (!point) return;
  const photos = (projet.photosControle ?? []).filter((ph) => ph.pointId === id);
  const choix = await demanderChoix({
    titre: `Photos de ${point.nom}`,
    boutons: [
      { cle: 'voir', texte: `Voir (${photos.length})`, principal: true },
      { cle: 'prendre', texte: 'Prendre une photo' },
      { cle: 'fermer', texte: 'Fermer' },
    ],
  });
  if (choix === 'voir') {
    if (photos.length === 1) {
      montrerPhoto(photos[0].id);
      return;
    }
    const laquelle = await demanderChoix({
      titre: `Photos de ${point.nom}`,
      boutons: [...photos.map((ph, i) => ({ cle: ph.id, texte: `Photo ${i + 1}`, detail: ph.legende || '' })), { cle: 'fermer', texte: 'Fermer' }],
    });
    if (laquelle && laquelle !== 'fermer') montrerPhoto(laquelle);
  } else if (choix === 'prendre') {
    // L'appareil photo s'ouvre (fichier choisi dans un champ caché, comme le bouton sans photo).
    const champ = document.createElement('input');
    champ.type = 'file';
    champ.accept = 'image/*';
    champ.setAttribute('capture', 'environment');
    champ.addEventListener('change', () => {
      if (champ.files?.length) ajouterPhotoControle(id, [...champ.files]);
    });
    champ.click();
  }
}

async function ajouterPhotoControle(id, fichiers) {
  const point = projet.pointsControle.find((p) => p.id === id);
  if (!point) return;
  afficherMessage('Préparation de la photo…', null);
  const erreurs = [];
  for (const fichier of fichiers) {
    try {
      const photo = await preparerPhoto(fichier);
      projet.photosControle = [...(projet.photosControle ?? []), { ...photo, point: point.nom, pointId: point.id }];
    } catch (erreur) {
      erreurs.push(`${fichier.name} : ${erreur.message}`);
    }
  }
  if (erreurs.length > 0) afficherMessage(`Photo refusée. ${erreurs.join(' ; ')}`, 8000);
  else afficherMessage(`Photo ajoutée à ${point.nom}`);
  modifie();
}

const editeurSurfaces = creerEditeurSurfaces(document.querySelector('#surfaces'), document.querySelector('#barre-surfaces'), {
  obtenirPoints: (surface) => (estImportee(surface) ? [] : pointsDuLeve(surface.leveId)),
  // Nouvelle surface, ou nature changée : un stock a tout de suite son calcul de volume (sur sa
  // ligne basse), un terrassement aussi (par rapport au dernier terrain naturel). Voir volumes/calculs.js.
  quandNatureChange: (surface) => {
    projet.calculs = calculsAutomatiques(projet.calculs, projet.surfaces, surface);
  },
  importerFichier: importerSurface,
  quandChange: () => {
    // Une surface d'un autre levé est choisie : ce levé devient le levé affiché.
    const surface = editeurSurfaces.objetActif();
    if (surface && !estImportee(surface) && surface.leveId && surface.leveId !== projet.leveActifId) {
      projet.leveActifId = surface.leveId;
    }
    modifie();
  },
  leveActifId: () => leveActif(projet)?.id ?? null,
  decrire: decrireSurface,
  etiquette: etiquetteSurface,
  ajouterPhotos,
});
editeurSurfaces.charger(projet.surfaces);

/** Après un changement de levé : on montre une surface de ce levé (s'il en a une). */
function montrerUneSurfaceDuLeve() {
  const active = editeurSurfaces.objetActif();
  if (active && (estImportee(active) || active.leveId === projet.leveActifId)) return;
  const index = projet.surfaces.findIndex((s) => s.leveId === projet.leveActifId);
  if (index >= 0) editeurSurfaces.choisir(index);
}

// --- Import d'une surface LandXML ou DXF 3D (Projet › Import, depuis 0.71.0) : chaque surface du
// fichier devient une surface du projet, de la nature choisie juste après (stock, terrain naturel,
// terrassement). Renvoie le message à afficher sous l'import (HTML).
async function importerSurface(fichier) {
  let message;
  try {
    const texte = await fichier.text();
    const type = /\.dxf$/i.test(fichier.name) ? 'dxf' : 'landxml';
    const lu = type === 'dxf' ? lireDXF(texte) : lireLandXML(texte);
    const { erreurs, avertissements } = lu;
    // LandXML (0.134.0) : toutes les surfaces du fichier (ex. une par plateforme Mensura) en une seule.
    const surfaces = type === 'dxf' ? lu.surfaces : fusionnerSurfaces(lu.surfaces, fichier.name.replace(/\.[^.]+$/, ''));
    if (surfaces.length < lu.surfaces.length) avertissements.push(`${lu.surfaces.length} surfaces du fichier réunies en une seule`);
    // Plus de question « Stock, Terrain… ? » (0.90.0) : la nature ne servait à rien.
    for (const surface of surfaces) {
      const importee = surfaceImportee(surface, fichier.name, type);
      projet.surfaces.push(importee);
      cacherListe(projet, importee.id); // 0.231.0 : surfaces cachées au départ (case dans Afficher › Surface)
    }
    const messages = [...erreurs, ...avertissements];
    message = `<p class="resume"><strong>${surfaces.length} ${surfaces.length > 1 ? 'surfaces importées' : 'surface importée'}</strong> de « ${echapper(fichier.name)} » : voir la page « Surfaces importées ».</p>
      ${messages.length > 0 ? `<div class="avertissement"><ul>${messages.map((m) => `<li>${echapper(m)}</li>`).join('')}</ul></div>` : ''}`;
    editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
    if (surfaces.length > 0) editeurSurfaces.choisir(projet.surfaces.length - 1);
  } catch (erreur) {
    message = `<p class="erreur">Impossible de lire « ${echapper(fichier.name)} » : ${echapper(erreur.message)}</p>`;
  }
  modifie({ recadrer: true });
  return message;
}

const ecranVolumes = creerEcranVolumes(document.querySelector('#volumes'), {
  obtenirProjet: () => projet,
  // 0.421.0 (demande n° 85) : « 3D du stock » : la 3D avec seulement la surface 1 (et la surface 2 d'une comparaison).
  voir3d: (id) => {
    const calcul = projet.calculs.find((c) => c.id === id);
    if (!calcul) return;
    if (!webglDisponible()) {
      afficherMessage('Cet appareil ne sait pas dessiner la vraie 3D (WebGL)', 5000);
      return;
    }
    fenetre3d.ouvrir({ seulement: { ids: [calcul.surface1Id, calcul.surface2Id].filter(Boolean), titre: `3D : ${nomDuCalcul(calcul, projet.surfaces)}` } });
  },
  obtenirResultat: (calcul) => resultatsCalculs.get(calcul.id),
  etiquette: etiquetteSurface,
  obtenirMontre: () => calculMontre,
  montrer: (id) => {
    calculMontre = id;
    // La surface 1 d'un autre levé : ce levé devient le levé affiché, pour la voir sur le plan.
    const calcul = projet.calculs.find((c) => c.id === id);
    const surface = projet.surfaces.find((s) => s.id === calcul?.surface1Id);
    if (surface && !estImportee(surface) && surface.leveId !== projet.leveActifId) {
      projet.leveActifId = surface.leveId;
      modifie({ recadrer: true });
    } else {
      recalculer();
    }
    // Sur téléphone, on passe au plan ; sur ordinateur, il est déjà visible à droite.
    if (!window.matchMedia('(min-width: 900px)').matches) afficherOnglet('plan');
  },
  quandChange: () => modifie(),
  allerLever: () => {
    choisirModeTerrain('lever');
    afficherOnglet('terrain');
  },
});

// --- Coupes : tracées en touchant le plan deux fois (début, puis fin) ---

/** Profils des surfaces affichées le long d'une coupe : [{ nom, nature, lignes }] (voir profilSurface). */
function profilsDeCoupe(coupe) {
  return surfacesAffichees().map((s) => ({ nom: s.nom, nature: s.nature, lignes: profilSurface(trianglesDeSurface(s.id), coupe.debut, coupe.fin) }));
}

const estTelephone = () => !window.matchMedia('(min-width: 900px)').matches;

/** Commence le tracé d'une coupe : les deux prochains touchers du plan donnent son début et sa fin. */
function commencerTrace(coupe) {
  editeurSurfaces.arreterModification();
  traceCoupe = { id: coupe.id, etape: 'debut', debut: null };
  afficherMessage(`Coupe ${coupe.nom} : touche le début sur le plan`, null);
  if (estTelephone()) afficherOnglet('plan');
  recalculer();
}

/** Bouton « Coupe » du plan (0.368.0) : ouvre la fenêtre Coupe (ou abandonne le tracé en cours). */
function creerCoupeSurPlan() {
  if (traceCoupe) {
    arreterTrace();
    return;
  }
  fenetreCoupes.ouvrir();
}

/** Abandonne le tracé en cours (la coupe garde sa position d'avant). */
function arreterTrace() {
  traceCoupe = null;
  afficherMessage('Tracé annulé');
  recalculer();
}

/** Toucher du plan pendant le tracé d'une coupe (position en m, MN95). */
function toucherPourCoupe(touche) {
  const coupe = projet.coupes.find((c) => c.id === traceCoupe?.id);
  if (!coupe) return;
  // Coordonnées arrondies au millimètre.
  const position = { est: Math.round(touche.est * 1000) / 1000, nord: Math.round(touche.nord * 1000) / 1000 };
  if (traceCoupe.etape === 'debut') {
    traceCoupe = { ...traceCoupe, etape: 'fin', debut: position };
    afficherMessage(`Coupe ${coupe.nom} : touche maintenant la fin (${coupe.nom}')`, null);
    recalculer();
    return;
  }
  if (position.est === traceCoupe.debut.est && position.nord === traceCoupe.debut.nord) return; // même point : on attend la fin
  coupe.debut = traceCoupe.debut;
  coupe.fin = position;
  traceCoupe = null;
  afficherMessage(`Coupe ${coupe.nom} – ${coupe.nom}' tracée`);
  modifie();
  fenetreCoupes.apresTrace(coupe.id); // 0.368.0 : la fenêtre Coupe revient sur cette coupe
}

// 0.368.0 : fenêtre Coupe (bouton « Coupe » du plan), à la place de l'écran de Calculs › Volumes.
/** Altitude de la surface de référence sous un point (m) : la 1re surface terrain montrée, sinon la 1re surface montrée. */
function altitudeReferenceCoupe(est, nord) {
  const surfaces = surfacesAffichees();
  for (const s of [...surfaces.filter((x) => x.nature === 'terrain'), ...surfaces.filter((x) => x.nature !== 'terrain')]) {
    const z = altitudeDeSurface(s.id)?.(est, nord);
    if (Number.isFinite(z)) return z;
  }
  return null;
}

fenetreCoupes = creerFenetreCoupes({
  obtenirProjet: () => projet,
  obtenirCartouche: () => cartoucheActif(projet),
  message: (texte) => afficherMessage(texte),
  obtenirParent: () => contexteOutils?.parent ?? document.body,
  // 0.377.0 : une page (Plateformes) peut ajouter des surfaces à elle (couches de la structure), avec leur couleur [r, v, b].
  obtenirSurfaces: () => [...surfacesDesOutils().map((s) => ({ id: s.id, nom: s.nom, nature: s.nature })), ...(contexteOutils?.surfacesEnPlus?.() ?? []).map(({ id, nom, nature, couleur }) => ({ id, nom, nature, couleur }))],
  obtenirProfil: (surfaceId, coupe) => profilSurface((contexteOutils?.surfacesEnPlus?.() ?? []).find((s) => s.id === surfaceId)?.triangles ?? trianglesDeSurface(surfaceId), coupe.debut, coupe.fin),
  obtenirPoints: () => pointsAffiches ?? [],
  altitudeReference: altitudeReferenceCoupe,
  // 0.369.0 : maquettes IFC et bâtiments 3D montrés, réseaux, limites du cadastre montré.
  obtenirMaquettes: () => maquettesPourCoupe(projet.plansDxf),
  obtenirReseaux: () => tousLesReseaux(),
  // 0.374.0 : même couleur que le cadastre sur le plan.
  obtenirLimites: () => (projet.plansDxf ?? []).filter((p) => p.cadastre && p.visible !== false)
    .flatMap((p) => lignesDesPlans([p]).map((l) => ({ ...l, couleur: couleurDuCadastre(p) }))),
  commencerTrace: (coupe) => (contexteOutils ? contexteOutils.commencerTrace(coupe) : commencerTrace(coupe)),
  arreterTrace: () => (contexteOutils ? contexteOutils.arreterTrace() : arreterTrace()),
  traceEnCours: () => (contexteOutils ? contexteOutils.traceEnCours() : traceCoupe),
  lectureSeule: () => refuserEnLectureSeule(),
  quandChange: () => modifie(),
  ouvrirExporter: (reglage) => ouvrirExporter(reglage), // 0.404.0 : la fenêtre Exporter commune
  // 0.438.0 (n° 112) : endroit du curseur de la coupe montré sur le plan (celui de la page ouverte, Plateformes…).
  // 0.439.0 : la fenêtre « En bas » se pose sur le bas du plan visible (celui de la page ouverte, sinon le plan principal).
  zonePlan: () => [...(contexteOutils?.parent ?? document).querySelectorAll('.plan-cadre'), document.querySelector('#plan .plan-cadre')]
    .find((e) => e && e.getBoundingClientRect().height > 0) ?? null,
  cadrerPlan: (coins, cachee) => (contexteOutils ? contexteOutils.cadrerAuDessus?.(coins, cachee) : plan.cadrerAuDessus(coins, cachee)),
  montrerSurPlan: (point) => (contexteOutils ? contexteOutils.montrerPointCoupe?.(point) : plan.montrerPointCoupe(point)),
});

// 0.371.0 : fenêtre 3D (bouton « 3D » du plan) : ce qui est montré sur le plan, en vraie 3D.
fenetre3d = creerFenetre3d({
  obtenirParent: () => contexteOutils?.parent ?? document.body,
  obtenirDonnees: ({ surfacesIds = null } = {}) => ({
    // 0.421.0 (n° 85) : surfacesIds = « 3D du stock » : ces surfaces, même cachées sur le plan.
    surfaces: surfacesDesOutils().filter((s) => surfacesIds?.has(s.id) || contexteOutils?.idsSurfaces || estMontre(projet, s, 'surface') || s.type === 'swisstopo') /* 0.414.0 (n° 67) : terrain Swisstopo toujours dans la 3D */.map((s) => ({ id: s.id, nom: s.nom, nature: s.nature, type: s.type, etape: s.etape ?? null, triangles: trianglesDeSurface(s.id) })),
    maquettes: maquettesPourCoupe(projet.plansDxf),
    points: pointsAffiches ?? [],
    // 0.440.0 (n° 116) : couleurs du DXF, tous les calques (la 3D choisit les siens, voir vue3d/fenetre.js) et sous-dossiers.
    plans: (projet.plansDxf ?? []).filter((p) => !p.ifc && p.visible !== false && p.contenu?.traits).map((p) => ({
      id: p.id, nom: p.nom, lignes: lignesDesPlans([p], { couleursDxf: true, tousCalques: true }),
      calques: (p.calques ?? []).map((c) => ({ nom: c.nom, couleur: c.couleur ?? null, visible: c.visible !== false })),
      sousDossiers: sousDossiersEffectifs(projet, p),
    })),
    // 0.543.0 (n° 202) : avec les réseaux et les chambres des levés chantier.
    ...(() => { const l = reseauxEtChambresDesLeves(); return { reseaux: [...(projet.canalisations ?? []), ...l.reseaux], chambres: l.chambres }; })(),
    coupes: projet.coupes ?? [],
    // 0.383.0 : plans de chantier : celui de la page Plans de chantier (contexteOutils.chantier), sinon ceux montrés sur le plan
    ...chantiersPour3d(),
  }),
  altitudeReference: altitudeReferenceCoupe,
  obtenirCartouche: () => cartoucheActif(projet),
  message: (texte) => afficherMessage(texte),
  // 0.373.0 : vues enregistrées, rangées dans le projet (partagées par Drive).
  obtenirProjet: () => projet,
  lectureSeule: () => refuserEnLectureSeule(),
  quandChange: () => modifie(),
  auteur: () => abreviationActuelle() || appareilDuJournal().utilisateur || appareilDuJournal().nom || '', // 0.407.0 : l'abréviation (MGO)
  ouvrirExporter: (reglage) => ouvrirExporter(reglage), // 0.404.0 : la fenêtre Exporter commune
});

// --- Mesures (onglet Calculs › Mesures) : longueurs et aires, à part des surfaces et des volumes ---

/** Nom d'une mesure dans les listes : avec sa sorte, et son levé s'il y en a plusieurs. */
function etiquetteMesure(mesure) {
  const texte = `${mesure.nom} (${NOM_TYPE[mesure.type].toLowerCase()})`;
  const leve = projet.leves.find((l) => l.id === mesure.leveId);
  return projet.leves.length > 1 && leve ? `${texte} · ${leve.nom}` : texte;
}

const ecranMesures = creerEcranMesures(document.querySelector('#mesures'), document.querySelector('#barre-mesures'), {
  obtenirProjet: () => projet,
  obtenirPoints: (mesure) => pointsDuLeve(mesure.leveId),
  obtenirResultat: (mesure) => resultatsMesures.get(mesure.id),
  leveActifId: () => leveActif(projet)?.id ?? null,
  etiquette: etiquetteMesure,
  ajouterPhotos,
  quandChange: () => {
    // Une mesure d'un autre levé est choisie : ce levé devient le levé affiché.
    const mesure = ecranMesures.mesureActive();
    const autreLeve = mesure && mesure.leveId !== projet.leveActifId;
    if (autreLeve) projet.leveActifId = mesure.leveId;
    modifie({ recadrer: autreLeve });
  },
});

// Export des mesures : à part de celui des volumes (aucun volume dedans).
/** Vrai si cette liste (surface, métré, dessin, levé…) est cochée dans « Afficher ». */
const estAffichee = (id) => !idsMasques().has(id);

/** Calculs de volume du projet dont le résultat est connu : [{ calcul, resultat }]. */
function calculsReussis() {
  return projet.calculs
    .map((calcul) => ({ calcul, resultat: resultatsCalculs.get(calcul.id) }))
    .filter(({ resultat }) => resultat && !resultat.erreurs);
}

/**
 * Éléments de la liste « Quoi ? » de la fenêtre Exporter (0.403.0, voir export/categories-export.js), par catégorie.
 * Cochés au départ comme le plan (« Afficher ») ; formats : ceux où l'élément existe (sinon grisé).
 */
function elementsExport() {
  const nature = { stock: 'stock', terrain: 'terrain', terrassement: 'terrassement', surface: 'surface dessinée' };
  const plans = (projet.plansDxf ?? []).filter((p) => !p.pdf?.image);
  return {
    fond: [
      { id: 'fond:photo', nom: 'Photo aérienne swisstopo', detail: 'pâlie, internet', defaut: false, formats: ['pdf'] },
      { id: 'fond:cadastre', nom: 'Cadastre swisstopo', detail: 'fond de carte, internet', defaut: false, formats: ['pdf'] },
      ...(parcellesDesPlans(projet.plansDxf ?? []).length ? [{ id: 'fond:parcelles', nom: 'Numéros des parcelles', detail: 'cadastre importé', defaut: true }] : []),
      // 0.420.0 (demande n° 95) : un plan sort aussi en fond d'un PDF (mode d'Exporter) ; en DXF : Expert, comme avant.
      ...plans.filter((p) => !p.calage).map((p) => ({ id: p.id, nom: p.nom, detail: p.batiments ? 'bâtiments swisstopo' : p.dao ? 'dessin DAO' : p.recalage?.applique ? 'recalé MN95' : 'plan', defaut: false, formats: aAcces('expert') ? ['pdf', 'dxf'] : ['pdf'], plan: true })),
    ],
    // 0.409.0 (demande n° 57) : plans calés (appli Calage) dans leur catégorie, plus dans « Fond du plan ».
    cales: plans.filter((p) => p.calage).map((p) => ({ id: p.id, nom: p.nom, detail: `calé${p.calage.indice ? ` · indice ${p.calage.indice}` : ''}`, defaut: false, formats: ['pdf', 'dxf'], plan: true })),
    listes: [
      ...projet.leves.filter((l) => l.points.length > 0).map((l) => ({
        id: l.id,
        nom: l.nom,
        detail: `${l.points.length} pt${l.points.length > 1 ? 's' : ''}`,
        // Levé du récepteur : coché si c'est le levé affiché ; fichier importé : comme « Afficher ».
        defaut: estLeveDirect(l) ? l.id === projet.leveActifId : estAffichee(l.id),
      })),
      ...(projet.pointsControle.length ? [{ id: 'controle:points', nom: 'Points de contrôle', detail: `${projet.pointsControle.length} pts`, defaut: false }] : []),
    ],
    volumes: [
      ...projet.calculs.map((c) => {
        const r = resultatsCalculs.get(c.id);
        return { id: c.id, nom: nomDuCalcul(c, projet.surfaces), detail: r && !r.erreurs ? 'volume' : 'volume pas calculé', defaut: estAffichee(c.surface1Id), formats: ['pdf', 'csv'] };
      }),
      ...projet.surfaces.map((s) => ({ id: s.id, nom: etiquetteSurface(s), detail: estImportee(s) ? 'surface importée' : nature[s.nature ?? 'stock'] ?? 'surface', defaut: estAffichee(s.id), formats: ['pdf', 'dxf', 'landxml'] })),
    ],
    dessins: projet.dessins.filter((d) => d.sommets.length > 0).map((d) => ({ id: d.id, nom: d.nom, detail: `${d.sommets.length} sommets`, defaut: estAffichee(d.id) })),
    controles: projet.controles.length ? [{ id: 'controles', nom: 'Contrôles et refus', detail: `${projet.controles.length} ligne${projet.controles.length > 1 ? 's' : ''}`, defaut: true }] : [],
    implantations: projet.implantations.length ? [{ id: 'implantations', nom: 'Implantations enregistrées', detail: `${projet.implantations.length} ligne${projet.implantations.length > 1 ? 's' : ''}`, defaut: true }] : [],
    coupes: projet.coupes.filter((c) => c.debut && c.fin).map((c) => ({ id: c.id, nom: c.nom || 'Coupe', detail: '', defaut: Boolean(c.dansPdf) })),
    // 0.405.0 (étape 3) : mesures de Calculs, réseaux, métré.
    longueurs: projet.mesures.map((m) => {
      const r = resultatsMesures.get(m.id);
      return { id: m.id, nom: etiquetteMesure(m), detail: r && !r.erreurs ? valeurPrincipale(m, r) : 'pas calculée', defaut: false };
    }),
    reseaux: (projet.canalisations ?? []).map((r) => ({ id: r.id, nom: r.nom, detail: `${r.type ?? ''}${r.diametre ? ` Ø ${Math.round(r.diametre * 1000)}` : ''} · ${formaterNombre(longueurReseau(r))} m`, defaut: true })),
    metre: postesMetreExport().length ? [{ id: 'metre', nom: 'Postes du métré', detail: `${postesMetreExport().length} poste${postesMetreExport().length > 1 ? 's' : ''}`, defaut: true }] : [],
    // 0.404.0 : un plan de chantier sort avec sa Présentation, depuis Plans de chantier (le plan ouvert).
    chantier: (projet.plansChantier ?? []).map((p) => ({ id: p.id, nom: p.nom || 'Plan de chantier', detail: '', defaut: false, raison: 'depuis Plans de chantier (plan ouvert)' })),
    // 0.416.0 (demande n° 77) : mesures rapides enregistrées (« Mesure 1 »…).
    mesures: (projet.mesuresRapides ?? []).map((m) => elementMesureRapide({ id: m.id, nom: m.nom, points: m.points, fermee: m.fermee !== false, defaut: false })),
  };
}

/** Données du plan (PDF, DXF, CSV des volumes, LandXML) pour les éléments cochés (selection : Set des ids). */
function donneesPlanExport(selection) {
  const leves = projet.leves.filter((l) => selection.has(l.id));
  const choisi = ({ calcul }) => selection.has(calcul.id);
  const surfaceDe = (id) => projet.surfaces.find((s) => s.id === id);
  const nom = (calcul) => nomDuCalcul(calcul, projet.surfaces);
  // Feuille principale du PDF : calculs sur toute la surface 1 ; les calculs limités au
  // contour d'une surface ont chacun leur feuille.
  const dansUnContour = ({ calcul }) => !calcul.uneSeule && calcul.zone?.type === 'surface';
  const principaux = calculsReussis().filter((c) => choisi(c) && !dansUnContour(c));
  const affichees = projet.surfaces.filter((s) => selection.has(s.id));
  const creees = affichees.filter((s) => !estImportee(s));
  return {
    nomProjet: titreProjet(projet),
    // 0.506.0 (n° 179) : étiquettes des points par règles (comme sur le plan), pour le PDF du plan.
    etiquettesPoints: aAcces('intermediaire') ? etiquettesAMontrer(reglageEtiquettes(projet), listesPourEtiquettes(), infosPourEtiquette) : [],
    stocks: principaux.map(({ calcul }) => ({ ...surfaceDe(calcul.surface1Id), nom: nom(calcul), description: descriptionCalcul(calcul, projet.surfaces) })),
    resultats: principaux.map(({ resultat }) => resultat),
    comparaisons: calculsReussis()
      .filter((c) => choisi(c) && dansUnContour(c))
      .map(({ calcul, resultat }) => ({ nom: nom(calcul), description: descriptionCalcul(calcul, projet.surfaces), resultat })),
    volumes: projet.calculs.filter((c) => selection.has(c.id)).map((calcul) => ({ nom: nom(calcul), base: texteBase(calcul, projet.surfaces), resultat: resultatsCalculs.get(calcul.id) })),
    // PDF (0.107.4) : levés cochés qui ne sont dans aucun volume coché (« levé seul ») : contour,
    // lignes de rupture, triangles et points, sans étiquette de volume.
    levesSeuls: (() => {
      const dansUnVolume = new Set(principaux.map(({ calcul }) => calcul.surface1Id));
      return creees
        .filter((s) => !dansUnVolume.has(s.id))
        .map((s) => ({
          nom: s.nom,
          contour: s.contour ?? [],
          lignesRupture: s.lignesRupture ?? [],
          triangles: trianglesDeSurface(s.id),
          points: projet.leves.find((l) => l.id === s.leveId)?.points ?? [],
        }));
    })(),
    // DXF et LandXML : les surfaces cochées, avec ou sans volume.
    dessinSurfaces: {
      stocks: creees,
      resultats: creees.map((s) => ({ trianglesDessus: trianglesDeSurface(s.id) })),
      surfaces: affichees
        .filter(estImportee)
        .map((s) => ({ nom: s.nom, triangles: trianglesDeSurface(s.id) }))
        .filter((s) => s.triangles.length > 0),
    },
    points: leves.flatMap((l) => l.points),
    // 0.535.0 (n° 201, R1 / R3) : levés chantier cochés dessinés comme à l'écran, et légende de leurs types.
    ...chantiersPourPdf(leves),
    fichierPoints: leves.map((l) => l.nom).join(', '),
    // Numéros de parcelles du cadastre importé (calque CADASTRE_PARCELLES visible) : DXF (calque PARCELLES) et PDF.
    parcelles: parcellesDesPlans(projet.plansDxf ?? []),
    // Dessins (Calculs › Dessin) cochés : DXF (calque DESSINS) et PDF.
    dessins: projet.dessins
      .filter((d) => selection.has(d.id) && d.sommets.length > 0)
      .map((d) => ({ ferme: estFerme(d), lignes: d.type !== 'points', points: pointsDuDessin(d, projet.dessins) })),
    // Photos des surfaces cochées (case « Photos » de l'export).
    // Photo rattachée à un point (0.96.0) : le nom du point devant la légende.
    photos: affichees.flatMap((s) => (s.photos ?? []).map((photo) => ({ ...photo, surface: s.nom, legende: [photo.point, photo.legende].filter(Boolean).join(' · ') }))),
    cartouche: cartoucheActif(projet),
    // Coupes cochées « dans le PDF », avec les profils des surfaces traversées.
    // 0.370.0 : avec tout ce que montre la fenêtre Coupe (points, maquettes, réseaux, cadastre, profondeur, mesures).
    coupes: projet.coupes
      .filter((coupe) => selection.has(coupe.id) && coupe.debut && coupe.fin)
      .map((coupe) => fenetreCoupes?.pourPdf(coupe) ?? { ...coupe, profils: profilsDeCoupe(coupe) }),
  };
}

/**
 * 0.535.0 (n° 201, R1 / R3) : ce qu'il faut au PDF pour dessiner les levés chantier cochés comme à l'écran.
 * Renvoie { chantiers: [{ lignes: [{ sommets, fermee, couleur }], formes (formesDuChantier) }], stylesPoints: Map point →
 * { forme, couleur, texte (profondeur et radier d'un ouvrage) }, typesLeves: [{ texte, forme, couleur, ligne }] }.
 */
function chantiersPourPdf(leves) {
  const ids = new Set(leves.map((l) => l.id));
  const libelles = lireLibellesChantier();
  const couleurs = lireNaturesChantier().couleurs;
  const formes = formesDuChantier();
  const chantiers = [];
  const stylesPoints = new Map();
  const types = new Map();
  for (const ch of projet.autres.filter((a) => a.nature === 'chantier' && ids.has(a.leveId))) {
    const points = projet.leves.find((l) => l.id === ch.leveId)?.points ?? [];
    const parNom = new Map(points.map((p) => [p.nom, p]));
    // Couleur d'un point : celle de sa nature ; sans nature (grille, mur…), celle de son type (règle du 10.12).
    const styleDe = (c) => {
      const lib = c ? libelleChantier(c.libelle, libelles) : null;
      const sansNat = !lib || lib.libre || lib.sansNature || !c.nature;
      return { lib, couleur: sansNat ? (lib ? couleurDuType(lib) : '#6b7280') : couleurNatureChantier(c.nature, couleurs) };
    };
    const enLigne = new Set((ch.lignesRupture ?? []).flatMap((l) => l.noms));
    const lignes = (ch.lignesRupture ?? []).filter((l) => l.noms.length >= 2).map((l) => ({
      sommets: l.noms.map((n) => parNom.get(n)).filter(Boolean),
      fermee: Boolean(l.fermee),
      couleur: styleDe(parNom.get(l.noms[0])?.chantier).couleur,
      tirets: traitEnTirets(styleDe(parNom.get(l.noms[0])?.chantier).lib), // 0.539.0 (n° 203) : caniveaux en tirets
    }));
    chantiers.push({ lignes, formes: formes.filter((f) => f.id === ch.id) });
    for (const p of points) {
      if (!p.chantier || p.chantier.raccord) continue;
      const { lib, couleur } = styleDe(p.chantier);
      stylesPoints.set(p, { forme: lib?.forme ?? '', couleur, texte: lib?.ouvrage ? texteDuPoint(p.chantier, p.chantier) : '' });
      const nature = lib && !lib.libre && !lib.sansNature ? p.chantier.nature ?? '' : '';
      const cle = `${p.chantier.libelle}|${nature}`;
      if (!types.has(cle)) types.set(cle, { texte: [lib?.nom || p.chantier.libelle, nature].filter(Boolean).join(' '), forme: lib?.forme ?? '', couleur, ligne: enLigne.has(p.nom) && !lib?.ouvrage, tirets: traitEnTirets(lib) });
    }
  }
  return { chantiers, stylesPoints, typesLeves: [...types.values()] };
}

/** État d'une surface sous ses réglages : triangles, surface en plan, problèmes. */
function decrireSurface(surface) {
  const r = surfacesCalculees.get(surface.id);
  if (!r) return '';
  if (r.erreurs) return `<div class="erreur"><ul>${r.erreurs.map((e) => `<li>${echapper(e)}</li>`).join('')}</ul></div>`;
  let aire = 0;
  for (const [a, b, c] of r.triangles) aire += Math.abs((b.est - a.est) * (c.nord - a.nord) - (c.est - a.est) * (b.nord - a.nord)) / 2;
  const calcul = calculDuPlan(surface);
  const volume = calcul ? resultatsCalculs.get(calcul.id) : null;
  return `
    <p class="ok">✓ ${r.triangles.length} triangles · ${formaterNombre(aire)} m²${volume ? ` · remblai ${formaterNombre(volume.remblai)} m³` : ''}</p>
    ${r.avertissements.length > 0 ? `<div class="avertissement"><ul>${r.avertissements.map((a) => `<li>${echapper(a)}</li>`).join('')}</ul></div>` : ''}`;
}

// --- Calculs et affichage ---

/**
 * Écrans redessinés seulement quand ils se voient (0.126.0, vitesse sur tablette lente) : un écran
 * caché (autre onglet) est noté « en attente » et redessiné dès qu'il réapparaît (rattraperEcrans).
 */
function afficherSiVisible(nom, element, fonction) {
  if (estAffiche(element)) {
    ecransEnAttente.delete(nom);
    fonction();
  } else ecransEnAttente.set(nom, { element, fonction });
}
function rattraperEcrans() {
  for (const [nom, { element, fonction }] of [...ecransEnAttente]) {
    if (!estAffiche(element)) continue;
    ecransEnAttente.delete(nom);
    fonction();
  }
}
// Filet de sécurité : après chaque toucher et chaque changement de taille, les écrans devenus visibles sont redessinés.
document.addEventListener('click', () => setTimeout(rattraperEcrans, 0), true);
window.addEventListener('resize', () => setTimeout(rattraperEcrans, 0));

/** Recalcule tout (surfaces, volumes) et met à jour les écrans et le plan. */
function recalculer({ recadrer = false } = {}) {
  crayonPlan?.synchroniser();
  definirLibellesProjet(projet.libelles); // libellés de ce projet seulement (0.105.6)
  definirTypesProjet(projet.typesChantier); // 0.493.0 (n° 161) : types du Levé chantier de ce projet
  const leve = leveActif(projet);
  // Toujours la même liste vide : une nouvelle liste à chaque fois recadrerait le plan (voir plus bas).
  const points = leve?.points ?? AUCUN_POINT;

  surfacesCalculees = new Map(projet.surfaces.map((s) => [s.id, calculerSurface(s, pointsDuLeve(s.leveId))]));
  const donnees = { surfaces: projet.surfaces, triangulations: surfacesCalculees, pointsDe: (s) => pointsDuLeve(s.leveId) };
  resultatsCalculs = new Map(projet.calculs.map((c) => [c.id, calculerVolume(c, donnees)]));
  resultatsMesures = new Map(projet.mesures.map((m) => [m.id, calculerMesure(m, pointsDuLeve(m.leveId))]));

  for (const element of document.querySelectorAll('.sans-points')) element.hidden = projet.leves.length > 0;
  // En-tête : le projet ouvert en grand (affaire - lieu), puis son nom et ce qu'il contient.
  mettreAJourEtatEntete();

  editeurSurfaces.rafraichir();
  // 0.126.0 (vitesse) : les écrans cachés (Projet, Volumes…) ne sont redessinés qu'en les ouvrant.
  const panneauProjet = document.querySelector('.panneau[data-onglet="projets"]');
  afficherSiVisible('volumes', document.querySelector('.panneau[data-onglet="volumes"]'), () => ecranVolumes.afficher());
  fenetreCoupes?.rafraichir(); // 0.368.0 : la fenêtre Coupe (si ouverte) suit les changements du projet
  fenetre3d?.rafraichir(); // 0.371.0 : la fenêtre 3D aussi (refaite seulement si ce qu'elle montre a changé)
  ecranMesures.afficher();
  ecranDessin.afficher(donneesDessin());
  ecranTalusSurface.afficher(donneesTalusSurfaces());
  // Choix des côtés d'un talus (0.135.0) : sur tablette / téléphone, le plan passe en haut de Dessin (voir style.css).
  document.body.classList.toggle('en-choix-cotes-talus', choixCotesTalusActif());
  afficherSiVisible('import', panneauProjet, () => ecranImport.afficher(projetDeLAffaire(), dernierImport, dernierPlan));
  afficherSiVisible('export', panneauProjet, () => moduleExport.afficher(projet));
  montrerOngletProjet();
  // Point à implanter de la liste : ses coordonnées à jour (Annuler a pu l'enlever).
  if (implanter.cible?.id) {
    const point = projet.aImplanter.find((p) => p.id === implanter.cible.id);
    implanter.cible = point ? { ...point } : null;
  }
  envoyerImplantationAuPlan();
  ecranLeve?.afficher(donneesLeve());
  afficherSiVisible('projet', panneauProjet, afficherEcranProjet);
  // Téléphone, onglet Terrain : le plan reste en haut de l'écran (voir style.css), plus petit
  // en mode Implanter pour laisser la place aux coupes.
  document.body.classList.toggle('mode-leve', Boolean(ecranLeve));
  document.body.classList.toggle('mode-controle', Boolean(ecranLeve) && terrain.mode === 'controler');
  mettreAJourToucheVolume();

  // Plan : les listes de points cochées (menu « Points » : surfaces, métrés, Autres, fichiers,
  // points ajoutés) ; leurs points, et seulement les contours, lignes et triangles des surfaces cochées.
  // Pendant une modification (surface, mesure), comme avant : les points et surfaces du levé affiché.
  // 0.351.0 : dans une affaire, les listes d'une autre affaire ne sont ni dans « Afficher » ni dessinées.
  const toutesLesListes = listesDePoints(projet).filter((l) => pastillesVisibles(projet, l.pastilles));
  plan.afficherListesPoints(toutesLesListes);
  // Bouton « Seul » : les autres listes sont dessinées comme décochées (le menu ne change pas).
  const gardees = listesDuTravail(toutesLesListes);
  const listes = gardees ? toutesLesListes.map((l) => ({ ...l, visible: l.visible && gardees.has(l.id) })) : toutesLesListes;
  plan.afficherCouleursPoints(couleursDesPoints(projet, listes));
  plan.afficherListeDesPoints(listeDesPoints(projet, listes));
  plan.afficherPointsImport(pointsDesImports(projet, listes));
  // Points des surfaces importées (visibles dans « Afficher ») : cases Points / Altitudes de Surface Import (0.122.0).
  plan.afficherPointsSurfaces(projet.surfaces.filter((s) => estSurfaceFichier(s) && !idsMasques().has(s.id)).flatMap((s) => s.points ?? []));
  plan.afficherPhotos(photosDuPlan(listes));
  const active = editeurSurfaces.objetActif();
  const calculActif = active ? surfacesCalculees.get(active.id) : null;
  const dansSurfaces = ongletContexte === 'surfaces';
  // Triangles en trop : supprimés au doigt depuis Terrain › Lever (0.77.0 ; avant : Calculs › Surfaces).
  const trianglesAuDoigt = (dansSurfaces || (ongletContexte === 'terrain' && terrain.mode === 'lever')) && editeurSurfaces.enSuppression();
  // Calculs › Mesures : hors modification, les points des listes cochées (comme ailleurs) ; pendant la
  // modification d'une mesure, ceux de son levé (ce sont eux qu'on touche pour les ajouter).
  const enModification = (ongletContexte === 'mesures' && ecranMesures.enModification()) || editeurSurfaces.enModification();
  const cacheesParListe = new Set([...listes.filter((l) => !l.visible).map((l) => l.id), ...idsHorsSousDossier(projet)]);
  const visibles = new Set(editeurSurfaces.enModification() ? surfacesAffichees() : projet.surfaces.filter((s) => !cacheesParListe.has(s.id)));
  // Une surface importée montre ses propres points ; sinon, ceux du levé ou des listes cochées.
  let pointsDuPlan;
  if (dansSurfaces && active && estImportee(active)) pointsDuPlan = active.points;
  else if (enModification) pointsDuPlan = points;
  else if (ongletContexte === 'mesures') {
    // Mesures : les listes cochées, plus le levé affiché (les mesures sont faites sur ses points).
    const desListes = pointsDesListes(projet, listes);
    const dejaLa = new Set(desListes);
    pointsDuPlan = pointsStables([...desListes, ...points.filter((p) => !dejaLa.has(p))]);
  } else pointsDuPlan = pointsStables(pointsDesListes(projet, listes));
  // « Le plus proche » choisit parmi les points des listes cochées, même si on n'en montre qu'un.
  pointsDesListesMontres = pointsDuPlan;
  // Bouton « Seul » en Implanter : le point, la ligne ou la surface choisi, rien d'autre.
  const seul = elementSeul();
  if (seul) {
    pointsDuPlan = seul.pointNom ? pointsStables(pointsDuPlan.filter((p) => p.nom === seul.pointNom)) : AUCUN_POINT;
    for (const s of projet.surfaces) if (s.id !== seul.surfaceId) visibles.delete(s);
  }
  // Bouton « Seul » dans Lever (0.105.4) : tout est caché (plans DXF, autres levés, imports, mesures, coupes) sauf le fond et le levé en cours.
  const seulEnLever = seulTravail && ongletContexte === 'terrain' && Boolean(ecranLeve) && terrain.mode === 'lever';
  plan.afficherPlansDxf(plansPourLePlan());
  envoyerPlansChantierAuPlan();
  // Ce qui est coché (calques, « Afficher ») vaut dans tous les onglets.
  const dessinDuPlan = {
    ...editeurSurfaces.obtenirDessin(),
    cachees: new Set(projet.surfaces.filter((s) => !visibles.has(s))),
    resultats: projet.surfaces.map((s) => {
      const triangulation = surfacesCalculees.get(s.id);
      const calcul = calculDuPlan(s);
      const volume = calcul ? resultatsCalculs.get(calcul.id) : null;
      return {
        // Le volume d'abord : ses triangles du dessus sont limités à la zone du calcul,
        // mais le plan dessine toujours la surface entière.
        ...(volume ?? {}),
        trianglesDessus: triangulation?.triangles ?? null,
        segmentsEnErreur: triangulation?.segmentsEnErreur ?? [],
      };
    }),
    ecarts: null,
    // Triangles supprimés à la main : montrés (en pointillés) pendant la suppression au doigt.
    surface:
      trianglesAuDoigt && calculActif && !calculActif.erreurs
        ? { triangles: calculActif.triangles, trianglesRetires: calculActif.trianglesRetires }
        : null,
    modeTriangles: trianglesAuDoigt,
    // Coupes tracées (A – A', B – B'), et celle en cours de tracé.
    coupes: projet.coupes.filter((c) => c.debut && c.fin && c.id !== traceCoupe?.id),
    traceCoupe,
    // Mesures (aires, longueurs, nombres) des métrés cochés dans « Afficher » (et celles faites à la
    // main si « Mesures » est cochée).
    mesures: seul || seulEnLever ? [] : mesuresDuPlan(listes),
    mesureActive: null,
  };
  if (seul || seulEnLever) dessinDuPlan.coupes = [];
  if (ongletContexte === 'mesures') {
    // Onglet 3. Mesures : les mesures cochées et celle ouverte ; toucher une mesure la choisit.
    const mesureActive = ecranMesures.mesureActive();
    const mesures = mesuresDuPlan(listes);
    if (mesureActive && !mesures.some((m) => m.mesure === mesureActive)) mesures.push({ mesure: mesureActive, resultat: resultatsMesures.get(mesureActive.id) });
    plan.redessiner({
      ...dessinDuPlan,
      modeMesures: true,
      mesures,
      mesureActive,
      listeEnCours: ecranMesures.listeEnCours(),
      enEdition: ecranMesures.enModification(),
      stockActif: null,
      surface: null,
      modeTriangles: false,
      traceCoupe: null,
    });
  } else {
    // Terrain › Lever, rôle Ligne ou Contour (Intermédiaire) : toucher un point levé l'ajoute (0.78.0).
    if (toucherPourLever()) {
      const stock = stockEnCours();
      dessinDuPlan.enEdition = true;
      dessinDuPlan.listeEnCours = leveDirect.role === 'contour' ? stock.contour : ligneEnCours(stock).noms;
    }
    plan.redessiner(dessinDuPlan);
  }
  if (recadrer || pointsDuPlan !== pointsAffiches) {
    pointsAffiches = pointsDuPlan;
    nombrePointsAffiches = pointsDuPlan.length;
    plan.afficherPoints(pointsDuPlan);
  } else if (pointsDuPlan.length !== nombrePointsAffiches) {
    // Point levé avec le récepteur (ou effacé) : même liste, un point de plus ou de moins.
    nombrePointsAffiches = pointsDuPlan.length;
    plan.mettreAJourPoints(pointsDuPlan);
  }
  basculerModeDessin();
}

/**
 * Sur téléphone, pendant une modification (contour, ligne de rupture, triangles) :
 * le plan reste affiché en haut de l'écran et les outils en dessous (voir style.css, « mode-dessin »).
 */
function basculerModeDessin() {
  const dansMesures = ongletContexte === 'mesures';
  const dansDessin = ongletContexte === 'dessin';
  let enDessin = dansMesures ? ecranMesures.enModification() : editeurSurfaces.enModification();
  if (dansDessin) enDessin = piloteActif();
  // Triangles en trop depuis Terrain › Lever : l'écran Terrain reste tel quel.
  if (ongletContexte === 'terrain') enDessin = false;
  const debut = enDessin && !document.body.classList.contains('mode-dessin');
  document.body.classList.toggle('mode-dessin', enDessin);
  if (!debut) return;
  // On revient à l'onglet (s'il était sur le plan seul), puis on montre la carte modifiée.
  const onglet = dansMesures ? 'mesures' : dansDessin ? 'dessins' : 'surfaces';
  if (document.body.dataset.onglet === 'plan') afficherOnglet(onglet === 'dessins' ? 'dessin' : onglet);
  requestAnimationFrame(() => document.querySelector(`#${onglet} .en-edition`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
}
let pointsAffiches = null;
let pointsDesListesMontres = null; // points des listes cochées (avant « Seulement l'élément à implanter »)
let seulTravail = false; // bouton « Seul » du plan (0.94.0)

/**
 * Bouton « Seul » (0.94.0) : identifiants des listes à garder sur le plan, ou null (rien à cacher ;
 * en Implanter, c'est elementSeul qui choisit). Lever : le levé en cours ; Contrôle : les points
 * de contrôle ; Guidage : la surface suivie ; ailleurs : la liste cochée dans Projet (et ses levés).
 */
function listesDuTravail(listes) {
  if (!seulTravail) return null;
  if (ongletContexte === 'terrain' && ecranLeve) {
    if (terrain.mode === 'controler') return null;
    if (terrain.mode === 'lever') return new Set(stockEnCours() ? [stockEnCours().id] : []);
    if (terrain.mode === 'autocontrole') return new Set([LISTE_CONTROLE]);
    if (terrain.mode === 'lame') return new Set(terrain.lame.surfaceId ? [terrain.lame.surfaceId] : []);
  }
  return new Set(listes.filter((l) => l.leveId && l.leveId === projet.leveActifId).map((l) => l.id));
}

/**
 * « Seulement l'élément à implanter » (case de Terrain › Implanter, 0.90.1) : ce qu'il faut garder
 * sur le plan { pointNom, surfaceId } quand la case est cochée et qu'un élément est choisi ; sinon null.
 */
function elementSeul() {
  if (!seulTravail || ongletContexte !== 'terrain' || !ecranLeve || terrain.mode !== 'controler') return null;
  if (terrain.implantation === 'point') return implanter.cible ? { pointNom: implanter.cible.nom, surfaceId: null } : null;
  if (['ligne', 'talus'].includes(terrain.implantation)) return implanter.ligne ? { pointNom: null, surfaceId: terrain.implantation === 'talus' ? terrain.talus.terrainId : null } : null;
  if (terrain.implantation === 'surface') return terrain.surfaceId ? { pointNom: null, surfaceId: terrain.surfaceId } : null;
  return null;
}
const AUCUN_POINT = [];
// Points des listes cochées : toujours le même tableau (son contenu change), pour que le plan ne
// se recadre pas à chaque point levé ou à chaque liste cochée (voir recalculer).
const POINTS_DES_LISTES = [];
function pointsStables(nouveaux) {
  const pareil = nouveaux.length === POINTS_DES_LISTES.length && nouveaux.every((p, i) => p === POINTS_DES_LISTES[i]);
  if (!pareil) {
    POINTS_DES_LISTES.length = 0;
    ajouterTous(POINTS_DES_LISTES, nouveaux);
  }
  return POINTS_DES_LISTES;
}
let nombrePointsAffiches = 0;

// --- Enregistrement automatique ---
let minuterie = null;
let enregistrementPrevu = false; // 0.461.0 : un enregistrement attend (minuterie de 400 ms)

/** Après chaque modification : recalcule, retient l'étape (Annuler), puis enregistre un court instant plus tard. */
function modifie(options) {
  // Lecture seule : la modification est défaite tout de suite (retour à l'état d'avant).
  if (lectureSeule()) {
    projet = completerProjet(historique.relireActuel(modifications));
    appliquerAffichage(projet); // l'affichage de la tablette n'est pas une modification refusée (0.128.1)
    editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
    recalculer(options);
    refuserEnLectureSeule();
    return;
  }
  synchroniserSurfacesDessins();
  synchroniserTalusSurfaces();
  prefixerNoms(projet);
  rangerNouveauxDansLeSousDossier();
  if (elementsAffaires === null) elementsAffaires = new Set(elementsDesAffaires(projet).map(({ element }) => element.id));
  rangerNouveauxDansAffaire(projet, elementsAffaires);
  // Une surface supprimée : ses calculs de volume disparaissent avec elle.
  projet.calculs = nettoyerCalculs(projet.calculs, projet.surfaces);
  recalculer(options);
  historique.memoriser(modifications, projet);
  mettreAJourAnnuler();
  // 0.526.0 (n° 194) : première modification après « Sans projet » : c'est maintenant un vrai projet (gardé, puis Drive).
  if (sansProjetPourLInstant) {
    sansProjetPourLInstant = false;
    partage?.choixFait();
  }
  enregistrerBientot();
}


// --- Sous-dossiers (0.251.0, voir topo/sous-dossiers.js) ---
let elementsAffaires = null; // 0.344.0 : ids déjà rangés par affaire (un nouvel élément prend l'affaire choisie)
let elementsConnus = null; // ids des éléments déjà là : un nouvel élément est rangé dans le sous-dossier choisi

/** Un élément créé alors qu'un sous-dossier est choisi y est rangé d'office (sous « Tout » : sans dossier). */
function rangerNouveauxDansLeSousDossier() {
  const choisi = sousDossierChoisi();
  const tous = elementsRangeables(projet);
  if (elementsConnus === null) elementsConnus = new Set(tous.map(({ element }) => element.id));
  const dossierChoisi = choisi && choisi !== SANS_SOUS_DOSSIER ? [choisi] : [];
  for (const { genre, element } of tous) {
    if (elementsConnus.has(element.id)) continue;
    elementsConnus.add(element.id);
    if (element.sousDossiers !== undefined) continue;
    // 0.260.0 : les levés (toutes listes de points) et les annotations n'ont pas de dossier de base ; le reste prend le dossier choisi.
    if (genre === 'leve' || ((genre === 'autre' || genre === 'surface') && (estAnnotation(element) || element.leveId))) continue;
    if (dossierChoisi.length > 0) element.sousDossiers = dossierChoisi;
  }
}

/** Élément du projet de ce genre et de cet identifiant ('leve', 'surface', 'autre', 'plan', 'dessin', 'reseau'). */
function elementDeGenre(genre, id) {
  return elementsRangeables(projet).find((x) => x.genre === genre && x.element.id === id)?.element ?? null;
}

/** Champ « Dossier » des fenêtres d'import : le sous-dossier choisi est proposé d'office. */
function champSousDossier() {
  const choisi = sousDossierChoisi();
  return {
    cle: 'sousDossier',
    titre: 'Dossier',
    choix: [['', 'Sans dossier'], ...lireSousDossiers(projet).map((d) => [d.nom, d.nom]), ['__nouveau', '＋ Créer un dossier…']],
    valeur: choisi && choisi !== SANS_SOUS_DOSSIER ? choisi : '',
  };
}

/** Dossiers de l'élément importé d'après ce que l'utilisateur a choisi (« ＋ Créer un dossier… » demande le nom et l'ajoute à la liste). */
async function sousDossiersChoisis(valeur) {
  if (valeur === '__nouveau') {
    const nom = await creerDossierDuProjet();
    return nom ? [nom] : [];
  }
  return valeur ? [valeur] : [];
}

/** Fenêtre « nouveau dossier réservé à ce projet » : nom + couleur à toucher. Renvoie le nom retenu ou ''. */
async function creerDossierDuProjet() {
  const reponse = await demanderDossier({ titre: 'Nouveau dossier (réservé à ce projet)', nom: '', couleurs: COULEURS_CHOIX });
  if (!reponse?.nom) return '';
  const nom = ajouterSousDossierProjet(projet, reponse.nom, reponse.couleur);
  if (nom) modifie();
  return nom;
}

/** Fenêtre d'un dossier réservé au projet : changer la couleur, ou le supprimer (les éléments rangés restent, sans ce dossier). */
async function modifierDossierDuProjet(nom) {
  if (!aAcces('expert') || !estDossierDuProjet(projet, nom)) return;
  const actuel = lireSousDossiers(projet).find((d) => d.nom === nom);
  const reponse = await demanderDossier({ titre: `Dossier « ${nom} »`, couleur: actuel?.couleur, couleurs: COULEURS_CHOIX, suppression: true });
  if (!reponse) return;
  if (reponse.supprimer) {
    const nb = elementsRangeables(projet).filter(({ element }) => (element.sousDossiers ?? []).includes(nom)).length;
    const choix = await demanderChoix({
      titre: `Supprimer le dossier « ${nom} » ?`,
      texte: nb > 0 ? `${nb} élément${nb > 1 ? 's' : ''} rangé${nb > 1 ? 's' : ''} dedans ${nb > 1 ? 'restent' : 'reste'} dans le projet, sans ce dossier.` : 'Il est vide.',
      boutons: [{ cle: 'oui', texte: 'Supprimer', principal: true }, { cle: 'non', texte: 'Garder' }],
    });
    if (choix !== 'oui') return;
    retirerSousDossierProjet(projet, nom);
    if (sousDossierChoisi() === nom) choisirSousDossier('');
    modifie();
    afficherMessage(`Dossier « ${nom} » supprimé`, 3000, { ok: true });
    return;
  }
  if (changerCouleurSousDossierProjet(projet, nom, reponse.couleur)) modifie();
}

/** Identifiants masqués sur le plan : les listes décochées (le dossier choisi les a décochées, voir appliquerDossierALAffichage). */
function idsMasques() {
  return new Set(projet.listesCachees ?? []);
}

/** Sous-dossiers pour l'encadré du projet (page Applications) : ce que la tablette peut choisir. */
function donneesSousDossiers() {
  const liste = lireSousDossiers(projet);
  const nb = new Map(liste.map((d) => [d.nom, elementsRangeables(projet).filter(({ element }) => (element.sousDossiers ?? []).includes(d.nom)).length]));
  return {
    choisi: sousDossierChoisi(),
    liste: liste.map((d) => ({ ...d, nombre: nb.get(d.nom), propre: aAcces('expert') && estDossierDuProjet(projet, d.nom) })),
    visible: aAcces('expert') || sousDossiersUtilises(projet).size > 0,
    peutCreer: aAcces('expert'),
  };
}

/**
 * 0.258.0 (demande du 16.11) : choisir un dossier COCHE ce qui y est rangé et DÉCOCHE le reste (listes de points, surfaces, dessins, plans) ;
 * tout reste listé dans « Afficher » et on peut cocher à la main un élément d'un autre dossier. « Tout » remet l'affichage de départ (sans cadastre ni surfaces importées, 0.266.0).
 * Les cases sont celles de la tablette (listesCachees, plan.visible : gardées par affichage-appareil.js).
 */
function appliquerDossierALAffichage() {
  const choix = sousDossierChoisi();
  const cachees = new Set(projet.listesCachees ?? []);
  // « Tout » (0.265.0 / 0.266.0, demandes du 17.11) : l'affichage de départ revient (comme un projet ouvert pour la première fois
  // sur la tablette, voir projet/affichage-appareil.js) : tout est coché SAUF les points du cadastre et les surfaces importées.
  if (!choix && !affaireChoisie()) {
    projet.listesCachees = [...listesCadastre(projet), ...listesSurfacesImportees(projet)];
    for (const plan of projet.plansDxf ?? []) plan.visible = true;
    return;
  }
  const cadastres = new Map((projet.leves ?? []).filter((l) => l.cadastre).map((l) => [planDuCadastre(projet, l)?.id, l]));
  for (const { genre, element } of elementsRangeables(projet)) {
    if (genre === 'reseau') continue;
    if (genre === 'plan') {
      // Le plan du cadastre suit sa liste de points.
      element.visible = cadastres.has(element.id) ? estDansSousDossier(projet, cadastres.get(element.id), 'leve') : estDansSousDossier(projet, element, 'plan');
    } else if (estDansSousDossier(projet, element, genre)) cachees.delete(element.id);
    else cachees.add(element.id);
  }
  projet.listesCachees = [...cachees];
}

/**
 * Pastille de dossier (ou « + dossier ») touchée dans Afficher (Plan / Points / Surface) : petite fenêtre de cases pour changer les dossiers
 * de la liste, du plan ou de la surface (Intermédiaire et Expert, 0.260.0). Une surface d'un levé suit son levé.
 */
async function choisirDossiersDeLElement(id) {
  if (!aAcces('intermediaire') || refuserEnLectureSeule()) return;
  const trouve = elementsRangeables(projet).find((x) => x.element.id === id);
  if (!trouve) return;
  const leve = trouve.element.leveId ? projet.leves.find((l) => l.id === trouve.element.leveId) : null;
  const cible = leve && Array.isArray(leve.sousDossiers) ? leve : trouve.element;
  const actuels = new Set(sousDossiersEffectifs(projet, trouve.element, trouve.genre));
  const cochees = await demanderCases({
    titre: `Dossiers de « ${cible.nom ?? 'cet élément'} »`,
    options: lireSousDossiers(projet).map((d) => ({ cle: d.nom, texte: d.nom, coche: actuels.has(d.nom) })),
  });
  if (!cochees) return;
  cible.sousDossiers = cochees;
  modifie();
}

// --- Affaires (0.344.0, refait en 0.346.0, voir topo/affaires.js) ---

/** Pastilles (catégories d'affaire) d'un élément : Expert. Aucune pastille = visible dans toutes les affaires. */
async function changerPastillesDeLElement(element, genre) {
  const cible = (genre === 'surface' || genre === 'autre') && element.leveId ? projet.leves.find((l) => l.id === element.leveId) ?? element : element;
  const actuelles = new Set(pastillesDe(projet, cible, genre));
  const cochees = await demanderCases({
    titre: `Pastilles de « ${cible.nom ?? 'cet élément'} » (aucune = visible partout)`,
    options: affairesDe(projet).filter((a) => a.categorie).map((a) => ({ cle: a.categorie, texte: `${a.categorie} (${a.numero})`, coche: actuelles.has(a.categorie) })),
  });
  if (!cochees) return;
  if (definirPastilles(projet, cible.id, cochees)) {
    modifie();
    choisirAffaire(affaireChoisie()); // l'élément peut disparaître de la vue (ou apparaître)
  }
}

/**
 * 0.351.0 : le projet tel que les pages du projet le montrent (Liste de points, Plans, Surfaces, Gérer) : dans une affaire,
 * seulement ses éléments (et ceux sans pastille). Les tableaux sont filtrés, les éléments restent les MÊMES objets
 * (une modification faite dans une page touche bien le projet).
 */
function projetDeLAffaire() {
  if (!affaireChoisie()) return projet;
  const garder = (cle, genre) => (projet[cle] ?? []).filter((e) => dansAffaire(projet, e, genre));
  return { ...projet, leves: garder('leves', 'leve'), surfaces: garder('surfaces', 'surface'), autres: garder('autres', 'autre'), plansDxf: garder('plansDxf', 'plan'), dessins: garder('dessins', 'dessin'), canalisations: garder('canalisations', 'reseau') };
}

/** Pastilles d'affaire d'un élément trouvé par son identifiant (toucher sa pastille d'affaire) : Expert seulement. */
function choisirAffairesDeLElement(id) {
  if (!aAcces('expert')) return afficherMessage('Seul l\'Expert change les affaires d\'un élément.', 3000);
  if (refuserEnLectureSeule()) return undefined;
  const trouve = elementsDesAffaires(projet).find(({ element }) => element.id === id);
  return trouve ? changerPastillesDeLElement(trouve.element, trouve.genre) : undefined;
}

/** Choisit l'affaire de cette tablette pour ce projet (« » = Toutes, Expert seulement) et redessine tout. */
function choisirAffaire(id) {
  definirAffaire(id);
  retenirAffaire(projet.id, id);
  appliquerDossierALAffichage();
  recalculer({ recadrer: false });
  enregistrerBientot();
  navigation?.mettreAJour?.();
  mettreAJourEtatEntete();
}

/**
 * Pastille de l'en-tête : l'affaire choisie. Visible dès que le projet a plusieurs affaires, ou en Expert pour en ajouter.
 * Base / Intermédiaire : elle montre l'affaire sans pouvoir la changer (on change d'affaire par « Ouvrir »).
 */
function mettreAJourPastilleAffaire() {
  const pastille = document.querySelector('#pastille-affaire');
  if (!pastille) return;
  const expert = aAcces('expert');
  const visible = aPlusieursAffaires(projet) || expert;
  pastille.hidden = !visible;
  if (!visible) return;
  const choix = affaireChoisie();
  const a = choix ? affairesDe(projet).find((x) => x.id === choix) : null;
  pastille.textContent = `📋 ${a ? a.categorie || a.numero : 'Toutes'}${expert ? ' ▾' : ''}`;
  pastille.title = expert ? 'Affaire choisie : touche pour en changer' : `Affaire ${a?.numero ?? ''} : on change d'affaire par « Ouvrir »`;
  pastille.classList.toggle('pastille-fixe', !expert);
  // Les applis plein écran (Calage, Matériel, Plans de chantier…) recopient cette pastille dans leur bandeau.
  document.dispatchEvent(new CustomEvent('topo-affaire-changee'));
}

/** Choix d'une catégorie parmi celles qui ne sont pas déjà prises par une autre affaire (ou celle qu'on modifie). */
async function choisirCategorie(titre, idAffaire = null) {
  const prises = new Set(affairesDe(projet).filter((a) => a.id !== idAffaire && a.categorie).map((a) => a.categorie));
  const libres = categoriesAffaires().filter((c) => !prises.has(c));
  if (libres.length === 0) {
    afficherMessage('Toutes les catégories sont prises : l\'Expert peut en ajouter (« Modifier la liste des catégories »).', 5000);
    return null;
  }
  return demanderChoix({ titre, boutons: libres.map((c) => ({ cle: c, texte: c })) });
}

/** Menu des affaires (Expert) : choisir, ajouter, modifier, fusionner, retirer, liste des catégories. */
async function ouvrirMenuAffaires() {
  if (!aAcces('expert')) return; // Base / Intermédiaire : une seule affaire, choisie par « Ouvrir »
  const choix = affaireChoisie();
  const multiple = aPlusieursAffaires(projet);
  const boutons = [
    ...(multiple ? [{ cle: 'toutes', texte: `Toutes les affaires${choix === '' ? ' ✓' : ''}`, principal: choix === '' }] : []),
    ...(multiple ? affairesDe(projet).map((a) => ({ cle: `a:${a.id}`, texte: `${a.categorie || '—'} · ${a.numero}${a.id === choix ? ' ✓' : ''}`, principal: a.id === choix })) : []),
    { cle: 'ajouter', texte: '＋ Ajouter une affaire…' },
    { cle: 'modifier', texte: 'Changer le numéro / la catégorie d\'une affaire…' },
    { cle: 'fusionner', texte: 'Fusionner un autre projet ici…' },
    ...(multiple ? [{ cle: 'retirer', texte: 'Retirer une affaire sans élément…' }] : []),
    { cle: 'categories', texte: 'Modifier la liste des catégories…' },
  ];
  const reponse = await demanderChoix({ titre: 'Affaires du projet', texte: multiple ? '' : 'Ce projet n\'a qu\'une affaire. Ajoutez-en une pour y ranger un autre lot (même désignation, autre numéro, autre catégorie).', boutons });
  if (!reponse) return;
  if (reponse === 'toutes') return choisirAffaire('');
  if (reponse.startsWith('a:')) return choisirAffaire(reponse.slice(2));
  if (refuserEnLectureSeule()) return;
  const choisirUne = async (titre) => demanderChoix({ titre, boutons: affairesDe(projet).map((a) => ({ cle: a.id, texte: `${a.categorie || '—'} · ${a.numero}` })) });
  try {
    if (reponse === 'ajouter') {
      // L'affaire de départ doit avoir une catégorie avant qu'on en ajoute une autre.
      const principale = affairesDe(projet)[0];
      if (!principale.categorie) {
        const c0 = await choisirCategorie(`Catégorie de l'affaire ${principale.numero} (celle qui existe déjà)`, PRINCIPALE);
        if (!c0) return;
        modifierAffaire(projet, PRINCIPALE, principale.numero, c0);
      }
      const numero = await demanderTexte({ titre: 'Numéro de la nouvelle affaire (ex. 10 203)', clavier: 'numero' });
      if (!numero) return;
      const categorie = await choisirCategorie('Catégorie de la nouvelle affaire');
      if (!categorie) return;
      const a = ajouterAffaire(projet, numero, categorie);
      modifie();
      choisirAffaire(a.id);
    } else if (reponse === 'modifier') {
      const id = await choisirUne('Quelle affaire ?');
      if (!id) return;
      const actuelle = affairesDe(projet).find((x) => x.id === id);
      const numero = await demanderTexte({ titre: 'Numéro d\'affaire', valeur: actuelle.numero, clavier: 'numero' });
      if (!numero) return;
      const categorie = await choisirCategorie('Catégorie de l\'affaire', id);
      if (!categorie) return;
      modifierAffaire(projet, id, numero, categorie);
      modifie();
      mettreAJourEtatEntete();
    } else if (reponse === 'retirer') {
      const id = await choisirUne('Retirer quelle affaire (sans élément) ?');
      if (!id) return;
      const erreur = retirerAffaire(projet, id);
      if (erreur) return afficherMessage(erreur, 5000);
      if (affaireChoisie() === id) choisirAffaire('');
      modifie();
      mettreAJourEtatEntete();
    } else if (reponse === 'categories') {
      const texte = await demanderTexte({ titre: 'Catégories d\'affaire (séparées par des virgules)', valeur: categoriesAffaires().join(', ') });
      if (texte == null) return;
      const noms = nettoyerCategories(texte);
      if (noms.length === 0) return afficherMessage('Il faut au moins une catégorie.', 4000);
      enregistrerCategoriesAffaires(noms);
      afficherMessage('Catégories enregistrées (partagées par Drive)', 3000);
    } else if (reponse === 'fusionner') {
      const autres = (await stockage.listerProjets()).filter((p) => p.id !== projet.id).sort((a, b) => titreProjet(a).localeCompare(titreProjet(b), 'fr'));
      if (autres.length === 0) return afficherMessage('Aucun autre projet sur cet appareil.', 4000);
      const idSource = await demanderChoix({ titre: 'Quel projet fusionner ici ?', texte: 'Tous les projets de cet appareil. Le projet choisi devient une affaire de ce projet ; l\'original reste sur l\'appareil.', boutons: autres.map((p) => ({ cle: p.id, texte: titreProjet(p) })) });
      if (!idSource) return;
      const source = autres.find((p) => p.id === idSource);
      const principale = affairesDe(projet)[0];
      if (!principale.categorie) {
        const c0 = await choisirCategorie(`Catégorie de l'affaire ${principale.numero} (celle de ce projet)`, PRINCIPALE);
        if (!c0) return;
        modifierAffaire(projet, PRINCIPALE, principale.numero, c0);
      }
      const numero = await demanderTexte({ titre: 'Numéro d\'affaire du projet fusionné', valeur: String(source.cartouche?.affaire ?? '').trim(), clavier: 'numero' });
      if (!numero) return;
      const categorie = await choisirCategorie('Catégorie de l\'affaire fusionnée');
      if (!categorie) return;
      const { affaire, nombre } = fusionnerProjet(projet, source, numero, categorie);
      modifie();
      choisirAffaire(affaire.id);
      afficherMessage(`${titreProjet(source)} fusionné : affaire ${affaire.numero} ${affaire.categorie} (${nombre} éléments)`, 5000, { ok: true });
      // 0.352.0 : la ligne de la nouvelle affaire reste dans le dossier de projets du projet d'origine.
      const dossierSource = dossierDuProjet(lireDossiers(), source.id);
      if (dossierSource) ecrireDossiers(rangerProjet(lireDossiers(), `${projet.id}#${affaire.id}`, dossierSource));
      // 0.352.0 : l'original reste tant qu'on ne dit rien : on demande.
      const sort = await demanderChoix({
        titre: `Que faire de « ${titreProjet(source)} » ?`,
        texte: `Tout son contenu est maintenant dans ce projet (affaire ${affaire.categorie} · ${affaire.numero}).`,
        boutons: [
          { cle: 'garder', texte: 'Le garder', principal: true },
          { cle: 'appareil', texte: 'Le supprimer de cet appareil' },
          ...(partage?.etat.connecte ? [{ cle: 'partout', texte: 'Le supprimer partout (appareil et Drive)', classe: 'bouton-danger' }] : []),
        ],
      });
      if (sort === 'appareil') await actionsProjet.supprimerProjet(source.id);
      else if (sort === 'partout') await actionsProjet.supprimerPartout(source.id);
    }
  } catch (erreur) {
    afficherMessage(erreur.message, 6000);
  }
}
/**
 * 0.347.1 (demande du 27.11) : toucher la pastille d'affaire (Expert) ouvre une liste déroulante comme celle des sous-dossiers :
 * « Toutes » + chaque affaire (catégorie · numéro), puis « Gérer les affaires… » (ajouter, modifier, fusionner, catégories).
 */
function ouvrirMenuAffairesDeroulant() {
  const existant = document.querySelector('#menu-affaires');
  if (existant) {
    existant.remove();
    return;
  }
  if (!aAcces('expert')) return;
  const choix = affaireChoisie();
  const echappe = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ligne = (valeur, titre, actif) => `<button type="button" class="ligne-menu-dossiers ${actif ? 'actif' : ''}" data-affaire-choix="${echappe(valeur)}"><span>${echappe(titre)}</span>${actif ? '<b>✓</b>' : ''}</button>`;
  const menu = document.createElement('div');
  menu.id = 'menu-affaires';
  menu.setAttribute('role', 'menu');
  menu.innerHTML = [
    ligne('', 'Toutes', choix === ''),
    ...affairesDe(projet).filter((a) => aPlusieursAffaires(projet) || a.principale).map((a) => ligne(a.id, `${a.categorie || '—'} · ${a.numero}`, a.id === choix)),
    '<button type="button" class="ligne-menu-dossiers" data-affaire-gerer><span>⚙ Gérer les affaires…</span></button>',
  ].join('');
  // 0.351.0 : une appli plein écran ouverte (Plans de chantier, Calage…) est une fenêtre au premier plan : la liste s'ouvre
  // DANS cette fenêtre, sous sa pastille (sinon elle restait cachée derrière et on ne pouvait pas la toucher).
  const page = [...document.querySelectorAll('dialog[open]')].at(-1) ?? null;
  const pastillePage = page?.querySelector('[data-affaire-chantier], .pastille-affaire-page');
  const repere = (pastillePage ?? document.querySelector('.entete'))?.getBoundingClientRect();
  menu.style.top = `${Math.round(repere?.bottom ?? 56) + 4}px`;
  if (pastillePage) {
    menu.style.right = 'auto';
    menu.style.left = `${Math.max(8, Math.round(Math.min(repere.left, window.innerWidth - 240)))}px`;
  }
  (page ?? document.body).append(menu);
  const fermer = () => {
    menu.remove();
    document.removeEventListener('pointerdown', dehors, true);
    document.removeEventListener('keydown', touche, true);
  };
  const dehors = (evenement) => {
    if (!menu.contains(evenement.target) && !evenement.target.closest('#pastille-affaire, [data-affaire-chantier], .pastille-affaire-page')) fermer();
  };
  const touche = (evenement) => {
    if (evenement.key === 'Escape') fermer();
  };
  menu.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('[data-affaire-choix], [data-affaire-gerer]');
    if (!bouton) return;
    fermer();
    if (bouton.hasAttribute('data-affaire-gerer')) ouvrirMenuAffaires();
    else choisirAffaire(bouton.dataset.affaireChoix);
  });
  document.addEventListener('pointerdown', dehors, true);
  document.addEventListener('keydown', touche, true);
}
document.addEventListener('topo-choisir-affaires', (evenement) => choisirAffairesDeLElement(evenement.detail?.id));
document.querySelector('#pastille-affaire')?.addEventListener('click', (evenement) => {
  evenement.stopPropagation();
  ouvrirMenuAffairesDeroulant();
});

/** Choisit le sous-dossier de cette tablette pour ce projet et redessine tout. */
function choisirSousDossier(nom) {
  definirSousDossier(nom);
  appliquerDossierALAffichage();
  retenirChoix(projet.id, nom);
  recalculer({ recadrer: false }); // 0.268.0 : changer de dossier ne bouge ni la position ni le zoom du plan
  enregistrerBientot(); // les cases cochées par le dossier sont retenues par la tablette
  navigation?.mettreAJour?.();
  mettreAJourPastilleDossier();
  document.dispatchEvent(new CustomEvent('topo-dossier-change')); // 0.451.0 : les applis plein écran se remettent à jour
}

function enregistrerBientot() {
  clearTimeout(minuterie);
  enregistrementPrevu = true;
  minuterie = setTimeout(enregistrer, 400);
}

/** 0.461.0 (n° 135) : un enregistrement encore en attente (400 ms) est fait tout de suite (avant un envoi sur Drive). */
async function enregistrerSiPrevu() {
  if (!enregistrementPrevu) return;
  clearTimeout(minuterie);
  await enregistrer();
}

/**
 * 0.461.0 (n° 135) : rendre la main = enregistrer, envoyer sur Drive, puis rendre ; si l'envoi échoue, la main est gardée
 * et on le dit (avant, elle était rendue quand même et les changements se perdaient).
 */
async function rendreLaMainSure(raison) {
  await enregistrerSiPrevu();
  afficherMessage('Envoi sur Drive…', null);
  const resultat = await partage.rendreLaMain(raison);
  if (resultat?.rendue) afficherMessage('Projet envoyé sur Drive : main rendue.', 3000, { ok: true });
  else afficherMessage(`Main gardée : le projet n'est pas parti sur Drive (${resultat?.raison ?? 'raison inconnue'}). Réessaie quand le réseau revient.`, 8000);
  return resultat;
}

/**
 * 0.461.0 (n° 135) : avant de fermer l'appli : enregistrer, envoyer, rendre la main (60 s au plus, plus 5 s) ; si ça n'a
 * pas marché, on demande avant de fermer (les changements resteraient seulement sur cet appareil).
 */
async function envoyerAvantFermeture() {
  await enregistrerSiPrevu();
  afficherMessage('Envoi sur Drive avant de fermer…', null);
  const reussi = await Promise.race([partage ? partage.avantDeChanger() : Promise.resolve(true), new Promise((fin) => setTimeout(() => fin(false), 60_000))]);
  if (reussi) return true;
  const choix = await demanderChoix({
    titre: 'Projet pas envoyé sur Drive',
    texte: 'Les derniers changements sont enregistrés sur cet appareil, mais pas sur Drive : un autre appareil ne les verra pas.',
    boutons: [
      { cle: 'reessayer', texte: 'Réessayer', principal: true },
      { cle: 'fermer', texte: 'Fermer quand même' },
      { cle: 'rester', texte: 'Ne pas fermer' },
    ],
  });
  if (choix === 'reessayer') return envoyerAvantFermeture();
  if (choix === 'fermer') return true;
  const zoneMessage = document.querySelector('#message-flottant');
  if (zoneMessage) zoneMessage.hidden = true;
  return false;
}

// --- Annuler / Rétablir ---

const boutonAnnuler = document.querySelector('#bouton-annuler');
const boutonRetablir = document.querySelector('#bouton-retablir');

// Plus de boutons Annuler / Rétablir dans l'en-tête (version 0.54.0) : Ctrl+Z / Ctrl+Y restent (ordinateur).
function mettreAJourAnnuler() {
  if (boutonAnnuler) boutonAnnuler.disabled = !historique.peutAnnuler(modifications);
  if (boutonRetablir) boutonRetablir.disabled = !historique.peutRetablir(modifications);
}

/** Remplace le projet affiché par un état de l'historique, en restant au même endroit dans les écrans. */
function revenirA(etat, message) {
  if (!etat) return;
  projet = completerProjet(etat);
  editeurSurfaces.charger(projet.surfaces, { garderPosition: true });
  recalculer();
  mettreAJourAnnuler();
  afficherMessage(message);
  enregistrerBientot();
}

const annulerModification = () => revenirA(historique.annuler(modifications), 'Modification annulée');
const retablirModification = () => revenirA(historique.retablir(modifications), 'Modification rétablie');
boutonAnnuler?.addEventListener('click', annulerModification);
boutonRetablir?.addEventListener('click', retablirModification);

// Raccourcis clavier (ordinateur) : Ctrl+Z annule, Ctrl+Y ou Ctrl+Maj+Z rétablit.
// Dans une case de texte, on laisse le navigateur annuler la frappe.
document.addEventListener('keydown', (evenement) => {
  // 0.484.0 (n° 156) : F8 = Ortho de la Mesure rapide à la souris (rien → N S E O → repère), comme Plans de chantier.
  if (evenement.key === 'F8' && mesureRapideActive() && objetsMesurePc() && !document.querySelector('dialog[open]')) {
    evenement.preventDefault();
    barreMesure.cycler();
    return;
  }
  if (evenement.key === 'F8' && reseauxActif() && sourisPc() && !document.querySelector('dialog[open]')) {
    evenement.preventDefault();
    barreReseau.cycler();
    return;
  }
  if (!(evenement.ctrlKey || evenement.metaKey) || evenement.target.closest('input, textarea, select')) return;
  const touche = evenement.key.toLowerCase();
  if (touche === 'z' && !evenement.shiftKey) annulerModification();
  else if (touche === 'y' || (touche === 'z' && evenement.shiftKey)) retablirModification();
  else return;
  evenement.preventDefault();
});

/** Pastille du sous-dossier choisi, dans l'en-tête (0.251.0) : cachée sous « Tout » ; la toucher ouvre la page Applications pour en changer. */
function mettreAJourPastilleDossier() {
  const pastille = document.querySelector('#pastille-dossier');
  if (!pastille) return;
  // 0.256.2 : toujours affichée quand le projet a des dossiers (ou en Expert), « Tout » compris, pour pouvoir la toucher et changer.
  const { visible } = donneesSousDossiers();
  pastille.hidden = !visible;
  if (!visible) return;
  const choisi = sousDossierChoisi();
  const liste = lireSousDossiers(projet);
  const titre = choisi === '' ? 'Tout' : choisi === SANS_SOUS_DOSSIER ? 'Sans dossier' : choisi;
  pastille.textContent = `📁 ${titre} ▾`;
  const fond = choisi === '' ? '#334155' : choisi === SANS_SOUS_DOSSIER ? '#6b7280' : liste.find((d) => d.nom === choisi)?.couleur ?? '#6b7280';
  pastille.style.background = fond;
  pastille.style.color = texteSur(fond);
  pastille.title = 'Dossier choisi : touche pour en changer';
}

/** Menu sous la pastille de l'en-tête (0.252.0) : choisir un autre dossier sans passer par la page Applications. */
function ouvrirMenuDossiers(ancre = null) {
  const existant = document.querySelector('#menu-dossiers');
  if (existant) {
    existant.remove();
    return;
  }
  const { choisi, liste } = donneesSousDossiers();
  const remplis = liste.filter((d) => d.nombre > 0 || d.nom === choisi);
  const ligne = (valeur, titre, couleur = null) => `<button type="button" class="ligne-menu-dossiers ${valeur === choisi ? 'actif' : ''}" data-dossier-choix="${valeur.replace(/"/g, '&quot;')}">${couleur ? `<i style="background: ${couleur}"></i>` : ''}<span>${titre}</span>${valeur === choisi ? '<b>✓</b>' : ''}</button>`;
  const echappe = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const menu = document.createElement('div');
  menu.id = 'menu-dossiers';
  menu.setAttribute('role', 'menu');
  menu.innerHTML = [ligne('', 'Tout'), ...remplis.map((d) => ligne(d.nom, echappe(d.nom), d.couleur))].join('');
  // 0.451.0 (n° 124) : ouvert depuis le bandeau d'une appli plein écran : le menu va dans la page (au-dessus d'elle), sous le bouton.
  const page = ancre?.closest('dialog');
  if (ancre) {
    const r = ancre.getBoundingClientRect();
    menu.style.top = `${Math.round(r.bottom) + 4}px`;
    menu.style.right = 'auto';
    menu.style.left = `${Math.max(8, Math.min(Math.round(r.left), window.innerWidth - 240))}px`;
  } else {
    const entete = document.querySelector('.entete')?.getBoundingClientRect();
    menu.style.top = `${Math.round(entete?.bottom ?? 56) + 4}px`;
  }
  (page ?? document.body).append(menu);
  const fermer = () => {
    menu.remove();
    document.removeEventListener('pointerdown', dehors, true);
    document.removeEventListener('keydown', touche, true);
  };
  const dehors = (evenement) => {
    if (!menu.contains(evenement.target) && !evenement.target.closest('#pastille-dossier, .pastille-dossier-page')) fermer();
  };
  const touche = (evenement) => {
    if (evenement.key === 'Escape') fermer();
  };
  menu.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('[data-dossier-choix]');
    if (!bouton) return;
    choisirSousDossier(bouton.dataset.dossierChoix);
    fermer();
  });
  document.addEventListener('pointerdown', dehors, true);
  document.addEventListener('keydown', touche, true);
}

/** Ligne sous le titre du projet (en-tête) : sous-titre et l'état de Drive si connecté. */
function mettreAJourEtatEntete() {
  // Titre : affaire - lieu (ou le nom, sinon « Projet sans nom 2 »…).
  document.querySelector('#titre-projet').textContent = titreProjet(projet);
  mettreAJourPastilleDossier();
  mettreAJourPastilleAffaire();

  const drive = partage?.etat.connecte
    ? { 'a-jour': 'Drive ✓', 'a-envoyer': 'Drive : pas encore envoyé (dans 1 min au plus)', envoi: 'Drive …', repris: 'Drive', rendu: 'Drive : main rendue' }[partage.etat.etat] ?? 'Drive : en attente'
    : '';
  // 0.157.0 (demande du 08.11) : plus le nombre de points et de levés, seulement le sous-titre et Drive.
  document.querySelector('#etat').textContent = sousTitreProjet(projet);
  // 0.165.0 : l'état de Drive est une pastille à gauche de la main ; discrète quand tout est à jour,
  // orange bien visible dans tous les autres cas (envoi, attente, main rendue…).
  const pastilleDrive = document.querySelector('#etat-drive');
  pastilleDrive.hidden = !drive;
  // 0.174.1 (demande du 09.11) : partout (tablette et téléphone) seulement un nuage avec un symbole dedans et une couleur :
  // vert + ✓ à jour, orange + ⟳ envoi / connexion, gris + pause (main rendue, lecture seule), rouge + ! (erreur, attente).
  const etatDrive = partage?.etat.connecte ? partage.etat.etat : null;
  const SYMBOLES = {
    'a-jour': ['ok', '<path d="M8.6 14.2l2.4 2.4 4.6-4.8" />'],
    'a-envoyer': ['envoi', '<path d="M12 17v-6M9.5 13.2L12 10.6l2.5 2.6" />'], // 0.496.0 (n° 167) : orange tant que ce n'est pas parti
    envoi: ['envoi', '<path d="M12 17v-6M9.5 13.2L12 10.6l2.5 2.6" />'],
    connexion: ['envoi', '<path d="M12 17v-6M9.5 13.2L12 10.6l2.5 2.6" />'],
    rendu: ['pause', '<path d="M10.2 11.5v5M13.8 11.5v5" />'],
    repris: ['pause', '<path d="M10.2 11.5v5M13.8 11.5v5" />'],
  };
  const [classeDrive, symbole] = SYMBOLES[etatDrive] ?? ['alerte', '<path d="M12 11v3.2M12 16.8v.1" />'];
  pastilleDrive.hidden = !drive;
  pastilleDrive.classList.remove('etat-drive-ok', 'etat-drive-envoi', 'etat-drive-pause', 'etat-drive-alerte');
  pastilleDrive.classList.add(`etat-drive-${classeDrive}`);
  pastilleDrive.innerHTML = drive
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="nuage" d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9.2 4.4 4.4 0 0 1 17.5 18z" />${symbole}</svg>`
    : '';
  pastilleDrive.title = drive;
  // 0.213.0 : nuage barré quand Drive ne peut pas travailler : rouge hors ligne (le récepteur peut recevoir, pas Drive),
  // gris quand Google n'est pas connecté. Toucher le nuage ouvre les réglages Drive.
  const horsLigne = typeof navigator !== 'undefined' && navigator.onLine === false;
  const driveNonConnecte = Boolean(partage) && !partage.etat.connecte;
  const nuageBarre = horsLigne ? 'hors-ligne' : driveNonConnecte ? 'non-connecte' : null;
  document.body.classList.toggle('drive-hors-ligne', Boolean(partage) && nuageDriveRouge({ horsLigne, connecte: partage.etat.connecte, etat: partage.etat.etat })); // 0.261.1 : pastille rouge « Hors ligne » en haut du logo du récepteur
  if (!document.querySelector('#pastille-hors-ligne')) {
    const hl = document.createElement('div');
    hl.id = 'pastille-hors-ligne';
    hl.className = 'pastille-hors-ligne';
    hl.textContent = 'Hors ligne';
    (document.querySelector('.entete') ?? document.body).append(hl);
  }
  if (nuageBarre && partage) {
    pastilleDrive.hidden = false;
    pastilleDrive.classList.remove('etat-drive-ok', 'etat-drive-envoi', 'etat-drive-pause', 'etat-drive-alerte', 'etat-drive-hors-ligne', 'etat-drive-non-connecte');
    pastilleDrive.classList.add(`etat-drive-${nuageBarre}`);
    pastilleDrive.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="nuage" d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9.2 4.4 4.4 0 0 1 17.5 18z" /><path class="barre-nuage" d="M4 4L20 20" /></svg>';
    pastilleDrive.title = horsLigne ? 'Hors ligne : Drive ne reçoit rien, les modifications restent sur la tablette (toucher : réglages Drive)' : 'Drive non connecté : toucher pour connecter Google';
  } else {
    pastilleDrive.classList.remove('etat-drive-hors-ligne', 'etat-drive-non-connecte');
  }
  // La page Applications ouverte montre le projet à jour dans son encadré.
  navigation?.mettreAJour();

  // Verrou du partage : main verte (on a la main) ou « 🔒 Lecture seule · Tablette Paul » en rouge
  // (un autre appareil l'a ; toucher = prendre la main). Rien sans Drive.
  const pastille = document.querySelector('#pastille-verrou');
  const repris = partage?.etat.connecte && partage.etat.repris?.projetId === projet.id ? partage.etat.repris : null;
  pastille.hidden = !partage?.etat.connecte;
  // Main rendue (bouton, ou 5 minutes sans rien faire) : « 🔒 Lecture seule · main rendue » en gris ; toucher = la reprendre.
  const rendu = partage?.etat.connecte && partage.etat.rendu?.projetId === projet.id;
  if (repris) pastille.innerHTML = `${ICONES_LIGNE.cadenas} ${echapper(repris.nom)} a la main`;
  else if (rendu) pastille.innerHTML = `${ICONES_LIGNE.cadenas} Lecture seule · main rendue`;
  else pastille.innerHTML = `<svg class="main-verrou" viewBox="0 0 24 24" aria-hidden="true">${ICONE_MAIN}</svg>`;
  pastille.className = `pastille-entete ${repris ? 'pastille-rouge' : rendu ? 'pastille-grise' : 'pastille-verte'}`;
  const moiAilleurs = Boolean(repris && memeUtilisateur(repris, appareilDuJournal().utilisateur)); // 0.419.0 (n° 94)
  pastille.classList.toggle('pastille-inactive', !aAcces('expert') && !moiAilleurs);
  pastille.title = moiAilleurs ? `Tu as la main sur ${repris.nom} : toucher pour la prendre ici` : !aAcces('expert') ? (repris ? `${repris.nom} a la main` : rendu ? 'Main rendue' : 'Tu as la main') : repris ? 'Lecture seule : toucher pour prendre la main' : rendu ? 'Main rendue : toucher pour la reprendre' : 'Tu as la main : toucher pour la rendre';
  document.body.classList.toggle('lecture-seule', Boolean(repris || rendu));
}
// 0.213.0 : toucher le nuage = réglages Drive (connecter Google, voir l'état). Le réseau qui part ou revient met le nuage à jour.
document.querySelector('#etat-drive').addEventListener('click', () => ouvrirFenetreReglages('drive'));
// 0.378.0 : tuile de l'utilisateur (à côté du nom du projet) : toucher = changer d'utilisateur.
document.querySelector('#pastille-utilisateur').addEventListener('click', () => (demanderUtilisateur(() => majTuileUtilisateur(), { forcer: true }) || ouvrirFenetreReglages('drive')));
majTuileUtilisateur();
window.addEventListener('offline', () => mettreAJourEtatEntete());
window.addEventListener('online', () => mettreAJourEtatEntete());
// Main de l'en-tête (0.76.0) : rouge = prendre la main (Expert, code), grise = la reprendre,
// verte = la rendre (le projet part sur Drive, un autre appareil peut la prendre).
// Depuis 0.90.0, seulement en Expert : en Base et Intermédiaire on voit la main sans pouvoir la toucher.
document.querySelector('#pastille-dossier')?.addEventListener('click', (evenement) => {
  evenement.stopPropagation();
  ouvrirMenuDossiers();
});
document.addEventListener('topo-menu-dossiers', (evenement) => ouvrirMenuDossiers(evenement.detail?.ancre ?? null));
document.querySelector('#pastille-verrou').addEventListener('click', async () => {
  // 0.419.0 (n° 94) : la même personne sur l'autre appareil peut prendre la main ici, dans tous les modes.
  if (partage?.etat.repris?.projetId === projet.id && memeUtilisateur(partage.etat.repris, appareilDuJournal().utilisateur)) {
    partage.prendreLaMain();
    return;
  }
  if (!aAcces('expert')) return;
  if (partage?.etat.repris?.projetId === projet.id) partage.prendreLaMain();
  else if (partage?.etat.rendu?.projetId === projet.id) partage.reprendreApresRendu();
  else if (partage?.etat.connecte) {
    const choix = await demanderChoix({
      titre: 'Rendre la main ?',
      texte: 'Le projet part sur Drive ; un autre appareil peut alors le reprendre.',
      boutons: [
        { cle: 'rendre', texte: 'Rendre la main', principal: true },
        { cle: 'garder', texte: 'Garder la main' },
      ],
    });
    if (choix === 'rendre') await rendreLaMainSure('rendue à la main');
  }
});

// Fenêtre d'attente (0.76.0) : un autre appareil a pris la main sur le projet ouvert. Elle se
// ferme toute seule quand il la rend (le projet est alors repris de Drive, avec la main).
let fermetureAttente = null;
async function montrerAttenteMain(verrou) {
  fermetureAttente?.abort();
  fermetureAttente = new AbortController();
  const choix = await demanderChoix({
    titre: `${verrou.nom} a la main`,
    texte: 'Ce projet est en attente : il sera mis à jour et tu reprendras la main dès qu\'elle sera rendue.',
    boutons: [
      { cle: 'lecture', texte: 'Voir en lecture seule', detail: 'voir et implanter, sans rien enregistrer', principal: true },
      { cle: 'autre', texte: 'Ouvrir un autre projet' },
    ],
    signal: fermetureAttente.signal,
  });
  if (choix === 'autre') ouvrirPartieProjet('ouvrir');
}

/** Vrai si un autre appareil a la main sur le projet ouvert : rien ne s'enregistre (0.76.0). */
function lectureSeule() {
  // Synchronisation avec Drive en cours (0.92.1) : rien ne se modifie avant qu'elle soit finie.
  if (partage?.etat.synchroEnCours) return true;
  // Main rendue (0.80.0) : lecture seule aussi, jusqu'à la reprendre (main grise).
  return Boolean(partage?.etat.connecte && (partage.etat.repris?.projetId === projet.id || partage.etat.rendu?.projetId === projet.id));
}

/**
 * « En attente de synchronisation » (0.92.1, demande du 29.10.2026) : au démarrage et à l'ouverture
 * d'un projet, l'écran est bloqué tant que Drive n'a pas été comparé. Après 15 s (pas de réseau…),
 * « Continuer sans synchroniser » : l'écran se libère, mais le projet reste en lecture seule
 * jusqu'à la fin de la synchronisation (voir lectureSeule).
 */
const ATTENTE_AVANT_CONTINUER = 15_000;
let attenteSynchro = null; // { element, minuterie, ignoree }
function montrerAttenteSynchro() {
  const enCours = Boolean(partage?.etat.synchroEnCours);
  if (!enCours) {
    if (attenteSynchro) {
      clearTimeout(attenteSynchro.minuterie);
      attenteSynchro.element.remove();
      attenteSynchro = null;
    }
    return;
  }
  if (attenteSynchro) return;
  const element = document.createElement('div');
  element.className = 'attente-synchro';
  element.setAttribute('role', 'alertdialog');
  element.setAttribute('aria-label', 'En attente de synchronisation');
  element.innerHTML = `<div class="boite-attente-synchro">
      <span class="roue-attente" aria-hidden="true"></span>
      <strong>En attente de synchronisation</strong>
      <span class="aide">Google Drive</span>
      <button type="button" class="bouton-secondaire" data-action="continuer-sans-synchro" hidden>Continuer sans synchroniser</button>
    </div>`;
  element.querySelector('[data-action="continuer-sans-synchro"]').addEventListener('click', () => {
    element.hidden = true;
    afficherMessage('Lecture seule tant que Drive n\'est pas synchronisé', 4000);
  });
  document.body.append(element);
  attenteSynchro = {
    element,
    minuterie: setTimeout(() => {
      const bouton = element.querySelector('[data-action="continuer-sans-synchro"]');
      if (bouton) bouton.hidden = false;
    }, ATTENTE_AVANT_CONTINUER),
  };
}

/** En lecture seule : message et vrai (l'action est refusée). */
function refuserEnLectureSeule() {
  if (!lectureSeule()) return false;
  afficherMessage(partage.etat.repris ? `Lecture seule : ${partage.etat.repris.nom} a la main` : 'Lecture seule : main rendue', 3000);
  vibrer([80, 80, 80]);
  return true;
}

// Pastille « Contrôle à refaire » (0.188.1, demande du 10.11) : toujours à l'écran, sous la barre du récepteur, tant que
// cette tablette n'a pas fait son contrôle (récepteur connecté) ; elle n'apparaît qu'après 10 s de « contrôle à faire »
// de suite (pas de clignotement à l'ouverture ou à la connexion). La toucher ouvre Terrain › Contrôle.
const DELAI_PASTILLE_CONTROLE_MS = 10_000;
let controleAFaireDepuis = null;
function mettreAJourPastilleControle() {
  let pastille = document.querySelector('#pastille-controle');
  const enControle = ongletContexte === 'terrain' && terrain.mode === 'autocontrole';
  const afaire = recepteurDisponible() && Boolean(etatRecepteur?.connecte) && Boolean(projet) && projet.pointsControle?.length > 0 && !enControle // 0.229.0 : pas de point de contrôle = pas de pastille
    && controleNecessaire(projet.controles, new Date(), delaiControleMs(projet), nomDeLAppareil());
  if (!afaire) controleAFaireDepuis = null;
  else if (controleAFaireDepuis == null) controleAFaireDepuis = Date.now();
  const visible = afaire && Date.now() - controleAFaireDepuis >= DELAI_PASTILLE_CONTROLE_MS;
  if (!visible) {
    pastille?.remove();
    return;
  }
  if (pastille) return;
  pastille = document.createElement('button');
  pastille.id = 'pastille-controle';
  pastille.type = 'button';
  pastille.className = 'pastille-controle';
  pastille.innerHTML = '<span>Contrôle</span><span>à refaire</span>'; // 0.214.0 : sur le tiers bas du logo du récepteur
  pastille.setAttribute('aria-label', 'Contrôle à refaire : ouvrir le Contrôle');
  pastille.addEventListener('click', () => {
    terrain.mode = 'autocontrole';
    retenirReglagesTerrain();
    afficherOnglet('terrain');
    recalculer();
  });
  (document.querySelector('.entete') ?? document.body).append(pastille);
}
setInterval(mettreAJourPastilleControle, 1000);

// 0.214.0 : mesure de durée (appui long sur « Enreg. » : 5 / 15 / 30 s) ; en Contrôle, 5 s d'office.
installerMesureDuree({
  disponible: () => recepteurDisponible() && Boolean(etatRecepteur?.connecte) && aAcces('intermediaire'), // 0.229.0 : pas en Base
  dureeParDefaut: () => (enAutocontrole() && document.body.dataset.onglet === 'terrain' ? 5 : 0),
  refuser: (texte) => refuser(texte),
  // 0.315.0 : inclinaison perdue en cours de mesure (canne bullée au départ) : lecture d'après l'état du récepteur (RTK fixe, corrections récentes)
  lectureSecours: () => {
    const e = etatRecepteur;
    if (!e?.connecte || !e.recu || !e.position || e.qualite !== 4) return { ok: false, raison: 'RTK fixe perdu' };
    if (correctionsTropAnciennes(e.ageCorrections)) return { ok: false, raison: 'corrections trop anciennes' };
    return { ok: true, point: { ...e.position, qualite: e.qualite, nbSatellites: e.nbSatellites ?? null, hdop: e.hdop ?? null, ageCorrections: e.ageCorrections ?? null, inclinaison: e.inclinaison ?? null, precisionH: e.precisionH ?? null, precisionV: e.precisionV ?? null, pdop: e.pdop ?? null } };
  },
  avertir: () => aAcces('expert'),
});

// Rappel du contrôle aussi pendant le travail (0.90.0) : GNSS connecté, une fois la durée entre deux
// contrôles passée depuis le dernier rappel (pas seulement à la connexion du récepteur).
setInterval(() => {
  if (etatRecepteur?.connecte && Date.now() - dernierRappel >= delaiControleMs(projet)) proposerControle();
}, 60_000);

// Site (pas l'APK) : après 5 minutes sans rien faire, le projet est envoyé et la main rendue
// (demande du 26.10.2026) : lecture seule jusqu'à la reprendre (main grise, 0.80.0).
const INACTIVITE = 5 * 60 * 1000;
let derniereActivite = Date.now();
// Base et Intermédiaire (0.90.0) : la main ne se touche pas ; après 5 minutes sans activité, elle
// est reprise toute seule au premier geste.
let derniereReprise = 0;
/** Popup « Lecture seule » (0.123) : se ferme toute seule dès que la main est reprise. */
async function montrerPopupLectureSeule() {
  if (fermerPopupLectureSeule) return;
  const arret = new AbortController();
  fermerPopupLectureSeule = () => arret.abort();
  const choix = await demanderChoix({
    titre: 'Lecture seule',
    texte: 'Tu n\'as plus la main sur le projet (5 minutes sans activité). Touche l\'écran pour la reprendre.',
    boutons: [{ cle: 'reprendre', texte: 'Reprendre la main', principal: true }],
    signal: arret.signal,
  });
  fermerPopupLectureSeule = null;
  if (choix === 'reprendre') partage?.reprendreApresRendu();
}
for (const evenement of ['pointerdown', 'keydown', 'wheel']) {
  document.addEventListener(evenement, () => {
    derniereActivite = Date.now();
    // Une seule demande à la fois (la reprise passe par Drive) : pas plus d'une toutes les 10 s.
    // Expert : la main se reprend toute seule seulement après un repos du site (0.123, popup ci-dessous).
    if ((aAcces('expert') && !renduParInactivite) || partage?.etat.rendu?.projetId !== projet.id || Date.now() - derniereReprise < 10_000) return;
    derniereReprise = Date.now();
    partage.reprendreApresRendu();
  }, { passive: true, capture: true });
}
setInterval(() => {
  // Tablettes (APK, Topo Tablette) : la main est gardée ; site et Topo Bureau (0.277.0) : rendue après 5 minutes sans activité.
  if ((estDansAppliAndroid() && !estDansAppliBureau()) || !partage?.etat.connecte) return;
  if (Date.now() - derniereActivite < INACTIVITE) return;
  if (partage.etat.rendu?.projetId === projet.id || partage.etat.repris?.projetId === projet.id) return;
  enregistrerSiPrevu().then(() => partage.rendreLaMain('rendue après 5 minutes sans activité')).then(() => {
    if (partage.etat.rendu?.projetId !== projet.id) return;
    renduParInactivite = true;
    montrerPopupLectureSeule();
  });
}, 30_000);

/** Petit message sous l'en-tête (0.241.0 : toujours en haut), qui disparaît tout seul après "duree" millisecondes (null : il reste). */
let minuterieMessage = null;
function afficherMessage(texte, duree = 2000, { ok = false } = {}) {
  let zone = document.querySelector('#message-flottant');
  if (!zone) {
    zone = document.createElement('div');
    zone.id = 'message-flottant';
    zone.className = 'message-flottant';
    zone.setAttribute('role', 'status');
    // 0.126.0 : en bas de l'écran, fermé d'un toucher (avant : en haut, il cachait des boutons).
    zone.addEventListener('click', () => (zone.hidden = true));
    document.body.append(zone);
  }
  zone.textContent = texte;
  // 0.241.0 : toujours en haut, sous l'en-tête ; il laisse passer le toucher sauf s'il reste affiché (durée null).
  zone.classList.toggle('message-fermable', duree === null);
  zone.classList.toggle('message-ok', ok);
  zone.hidden = false;
  clearTimeout(minuterieMessage);
  if (duree !== null) minuterieMessage = setTimeout(() => (zone.hidden = true), duree);
}

async function enregistrer() {
  enregistrementPrevu = false;
  // 0.526.0 (n° 194) : « Sans projet » : le projet vide n'est pas gardé sur l'appareil tant qu'on n'y a rien mis.
  if (sansProjetPourLInstant) return;
  noterAffichage(projet); // affichage gardé par appareil (0.128)
  projet.modifieLe = new Date().toISOString();
  try {
    await stockage.enregistrerProjet(projet);
    stockage.memoriserDernierProjet(projet.id);
    // Seul le résumé du projet ouvert change : on ne relit pas tous les projets de l'appareil
    // (trop lent avec des plans DXF et des photos).
    mettreAJourResume(projet);
    afficherSiVisible('projet', document.querySelector('.panneau[data-onglet="projets"]'), afficherEcranProjet);
    partage?.projetEnregistre();
  } catch (erreur) {
    console.error(erreur);
    document.querySelector('#etat').textContent = `Enregistrement impossible : ${erreur.message}`;
  }
}

async function rafraichirListe() {
  resumes = (await stockage.listerProjets()).map(resumerProjet).sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));
}

/** Met à jour le résumé d'un projet dans la liste (sans relire les autres). */
function mettreAJourResume(lequel) {
  resumes = [resumerProjet(lequel), ...resumes.filter((r) => r.id !== lequel.id)].sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));
}


/**
 * Va à un onglet, ou à la liste des levés ('leves') : onglet Terrain dans l'appli Android s'il n'y
 * a encore aucun levé, sinon le bloc des levés de l'onglet Projet (import de fichiers, « Mes levés »).
 */
function allerA(onglet) {
  if (onglet !== 'leves') {
    afficherOnglet(onglet);
    return;
  }
  if (recepteurDisponible() && projet.leves.length === 0) {
    afficherOnglet('terrain');
    return;
  }
  // Import (Expert), sinon le contenu du projet : sa page à part (0.159.0).
  ouvrirPartieProjet(aAcces('expert') ? 'import' : 'points');
}

/**
 * Ouvre un projet : il devient le projet affiché, et il est enregistré.
 * Puis on va à la page Applications (0.159.0).
 */
// La fenêtre des libellés range ceux « de ce projet seulement » dans le projet (0.105.6).
surLibellesProjet((libelles) => {
  projet.libelles = libelles;
  modifie();
});

let dernierProjetNote = null; // dernier projet noté « ouvert » dans le journal de l'appareil
let dernierProjetFond = null; // 0.213.0 : projet pour lequel le fond de plan a été remis au départ
async function ouvrir(nouveau, { changerOnglet = true, sansGarder = false } = {}) {
  projet = nouveau;
  sansProjetPourLInstant = sansGarder;
  // 0.213.0 : à chaque ouverture d'un autre projet, le fond ortho est coché, transparent à 60 % (pas à chaque version reçue de Drive).
  if (projet.id !== dernierProjetFond) {
    dernierProjetFond = projet.id;
    plan.remettreFond();
  }
  // 0.128 : listes de points et plans / calques DXF masqués = choix de CET appareil, gardés au
  // redémarrage et jamais repris d'une autre tablette (aussi pour une version reçue de Drive).
  appliquerAffichage(projet);
  // 0.251.0 : sous-dossier choisi sur CETTE tablette pour ce projet (« Tout » au départ) ; les éléments déjà là ne sont jamais rangés d'office.
  definirSousDossier(lireChoix(projet));
  // 0.346.0 : Expert = « Toutes » au départ ; Base / Intermédiaire = toujours dans UNE affaire (celle de la ligne ouverte, sinon la 1re).
  let affaireDeDepart = lireAffaireRetenue(projet);
  if (aPlusieursAffaires(projet) && !aAcces('expert') && !affaireDeDepart) affaireDeDepart = affairesDe(projet)[0].id;
  definirAffaire(affaireDeDepart);
  elementsAffaires = new Set(elementsDesAffaires(projet).map(({ element }) => element.id));
  elementsConnus = new Set(elementsRangeables(projet).map(({ element }) => element.id));
  // Cadastre (0.116.4) : plan DXF relié à sa liste de points.
  lierCadastres(projet);
  // Anciens projets : un libellé absent de la liste mais utilisé par des points est recréé, pour ce projet seulement (0.105.5).
  definirLibellesProjet(projet.libelles);
  const recrees = recreerLibellesManquants(projet.leves.flatMap((l) => l.points.map((p) => p.nom)));
  if (recrees) projet.libelles = recrees;
  implanter.choix = null;
  implanter.cible = null;
  implanter.pointsLigne = [];
  implanter.ligne = null;
  implanter.ligneAValider = false;
  implanter.talusId = null;
  autocontrole.cible = null;
  dernierImport = null;
  editeurSurfaces.charger(projet.surfaces);
  montrerUneSurfaceDuLeve();
  recalculer({ recadrer: true });
  historique.reinitialiser(modifications, projet);
  mettreAJourAnnuler();
  // 0.159.0 : après l'ouverture d'un projet, la page Applications (menu de départ).
  if (changerOnglet) afficherOnglet('projets');
  await enregistrer();
  // Journal de l'appareil (0.119.0) : une ouverture par projet ouvert (pas à chaque nouvelle
  // version reçue de Drive pour le même projet).
  if (projet.id !== dernierProjetNote) {
    dernierProjetNote = projet.id;
    noterJournal({ type: 'ouverture' });
  }
  // RX2 déjà connecté : rappel du contrôle pour ce projet, s'il en faut un.
  if (etatRecepteur?.connecte) proposerControleApresDelai();
}

/**
 * Nouveau projet, avec un nom automatique tant qu'il n'a ni affaire, ni lieu, ni nom (« Projet sans
 * nom 2 »… : jamais le même qu'un projet de l'appareil ou de Drive).
 */
let sansProjetPourLInstant = false; // 0.526.0 (n° 194) : entré par « Sans projet », rien encore mis dans le projet
function nouveauProjetSansNom() {
  const nouveau = creerProjet();
  nouveau.nomAuto = nomAutomatique([...resumes.map((r) => r.titre), ...(partage?.etat.projetsDrive ?? []).map((p) => p.titre)]);
  return nouveau;
}

// --- Démarrage : fenêtre « Continuer sur… / Ouvrir un projet / Nouveau projet » (0.84.0) ---
// L'appli s'ouvre sur l'onglet Projet. Le dernier projet ouvert sur cet appareil (sinon le plus
// récent) est chargé tout de suite ; Drive ne le compare qu'après le choix.
async function demarrer() {
  afficherOnglet('projets');
  adapterAuMode();
  stockage.demanderStockagePersistant();
  try {
    await rafraichirListe();
    const id = stockage.dernierProjet();
    const lu = (id && (await stockage.lireProjet(id))) || (resumes[0] && (await stockage.lireProjet(resumes[0].id)));
    await ouvrir(lu ? completerProjet(lu) : nouveauProjetSansNom(), { changerOnglet: false });
    // 0.378.0 : une seule fenêtre en 2 étapes (1/2 « Qui utilise Topo ? », 2/2 « Continuer / Ouvrir / Nouveau ») s'il y a des
    // utilisateurs dans Matériel ; sinon comme avant (seulement la question « Que veux-tu faire ? »).
    majTuileUtilisateur();
    let choix = await demanderDemarrage({ titreProjet: lu ? titreProjet(projet) : '', nouveau: aAcces('intermediaire'), sansProjet: aAcces('expert') });
    if (choix === null) {
      // Premier lancement (aucun projet sur l'appareil) : rien à demander.
      choix = lu ? await demanderChoix({
        titre: 'Que veux-tu faire ?',
        boutons: [
          { cle: 'continuer', texte: `Continuer sur « ${titreProjet(projet)} »`, detail: 'le dernier projet ouvert sur cette tablette', principal: true },
          { cle: 'ouvrir', texte: 'Ouvrir un projet', classe: 'choix-ouvrir-projet' },
          ...(aAcces('intermediaire') ? [{ cle: 'nouveau', texte: 'Nouveau projet' }] : []),
          ...(aAcces('expert') ? [{ cle: 'sans', texte: 'Sans projet', detail: 'aller dans les applis sans ouvrir de projet' }] : []),
        ],
      }) : 'continuer';
    }
    // Partage : on se reconnecte à Drive si on l'était (le projet ouvert est alors comparé à Drive).
    partage.demarrer({ choixEnAttente: choix !== 'continuer' });
    // 0.157.0 : la page Applications est le menu de départ.
    if (choix === 'continuer') navigation.ouvrirPage();
    // 0.526.0 (n° 194, Expert) : « Sans projet » : un projet vide sans nom, pas gardé tant qu'il est vide ; toutes les applis ouvertes.
    if (choix === 'sans') {
      await ouvrir(nouveauProjetSansNom(), { changerOnglet: false, sansGarder: true });
      navigation.ouvrirPage();
    }
    if (choix === 'ouvrir') ouvrirPartieProjet('ouvrir');
    else if (choix === 'nouveau') creerNouveauProjet();
  } catch (erreur) {
    // Base de données indisponible (navigation privée...) : l'appli marche, sans enregistrement.
    console.error(erreur);
    recalculer({ recadrer: true });
    historique.reinitialiser(modifications, projet);
    document.querySelector('#etat').textContent = 'Attention : enregistrement impossible sur cet appareil';
  }
}
suivreClavier();
installerClavierTopo(); // 0.378.0 : clavier de Topo sur les tablettes (APK, Topo Tablette)
demarrer();
