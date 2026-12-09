// Bâtiments swisstopo autour d'un point (30.11, Projet › Import, mode Expert, site PC et Topo Bureau) : on touche le
// plan (un point), on donne un rayon en mètres, « Valider » : l'appli demande à swisstopo (swissBUILDINGS3D) les
// bâtiments dans le cercle, puis crée deux plans : « Bâtiment Swisstopo N » (les emprises en 2D, DXF) et « … (3D) »
// (les cubes : emprise × hauteur, ou le vrai toit ; vue 3D et coupes comme une maquette IFC). Calculs : topo/batiments.js, tuiles3d.js.
import { echapper } from '../outils/echapper.js';
import { telechargerBatiments } from './batiments.js';
import { lirePlanDxf } from '../topo/dxf-plan.js';
import { lireRayon, RAYON_MIN, RAYON_MAX, RAYON_DEPART } from '../topo/cadastre.js';
import { batimentsDesFormes, maquetteDesBatiments, dxfDesEmprises, nomDesBatiments, batimentsEnPlus, cleBatiment } from '../topo/batiments.js';
import { bornesMaquette, couleurCalqueIfc } from '../topo/ifc.js';

/** Rayon au plus (m) : une zone plus grande est trop lourde pour l'appareil (beaucoup de tuiles). */
export const RAYON_MAX_BATIMENTS = 300;

/**
 * outils : { plan, cadre, afficherMessage(texte, duree, options), allerAuPlan(), avantDeCommencer(),
 * batimentsDeja() ({ cles, dernier } des bâtiments déjà dans le plan « Bâtiments »), ajouterBatiments({ nom, planDxf, plan3d, nombre, cles }),
 * chercher, decodeur (facultatif) }.
 * Renvoie { commencer(), arreter(), changerZone(sommets), actif() }.
 */
export function creerBatimentsAutour(outils) {
  let centre = null;
  let dejaTrace = false;
  let actif = false;
  let occupe = false;
  let rayonTape = String(Math.min(RAYON_DEPART * 2, RAYON_MAX_BATIMENTS));
  let formeTapee = 'reel'; // 'cube' (toit plat au point le plus haut) ou 'reel' (vrai toit) ; 0.480.0 (n° 59, essai pas OK) : « Toit réel » par défaut
  let barre = null;

  const rayonValide = () => {
    const r = lireRayon(rayonTape);
    return r !== null && r <= RAYON_MAX_BATIMENTS ? r : null;
  };

  function dessinerBarre() {
    if (!barre) {
      barre = document.createElement('div');
      barre.className = 'barre-pointage barre-swisstopo';
      barre.addEventListener('click', (evenement) => {
        const action = evenement.target.closest('button[data-action]')?.dataset.action;
        if (action === 'fermer') arreter();
        else if (action === 'valider') valider();
      });
      barre.addEventListener('change', (evenement) => {
        if (evenement.target.matches('[data-champ="forme"]')) formeTapee = evenement.target.value;
      });
      barre.addEventListener('input', (evenement) => {
        if (evenement.target.matches('[data-champ="rayon"]')) {
          rayonTape = evenement.target.value;
          if (centre) outils.plan.tracerZone({ sommets: [centre], rayon: rayonValide() });
        }
      });
      outils.cadre.append(barre);
    }
    barre.innerHTML = `<div class="ligne-barre-pointage">
        <span class="titre-pointage">Bâtiments autour d'un point</span>
        <button type="button" class="bouton-lien" data-action="fermer" ${occupe ? 'disabled' : ''}>fermer</button>
      </div>
      <div class="ligne-barre-pointage">
        <label>Rayon (m) <input type="text" inputmode="decimal" data-champ="rayon" value="${echapper(rayonTape)}" size="4" ${occupe ? 'disabled' : ''} /></label>
        <label>Forme <select data-champ="forme" ${occupe ? 'disabled' : ''}><option value="cube" ${formeTapee === 'cube' ? 'selected' : ''}>Cube</option><option value="reel" ${formeTapee === 'reel' ? 'selected' : ''}>Toit réel</option></select></label>
        <button type="button" class="bouton" data-action="valider" ${!centre || occupe ? 'disabled' : ''}>${occupe ? 'Patiente…' : 'Valider'}</button>
      </div>
      ${centre ? '' : `<p class="aide-pointage">${echapper('Touche le plan')}</p>`}`;
  }

  function commencer() {
    outils.avantDeCommencer?.();
    centre = null;
    dejaTrace = false;
    actif = true;
    occupe = false;
    outils.plan.tracerZone({ sommets: [] });
    dessinerBarre();
    outils.allerAuPlan?.();
  }

  function arreter() {
    actif = false;
    centre = null;
    occupe = false;
    barre?.remove();
    barre = null;
    outils.plan.tracerZone(null);
  }

  /** Point touché ou glissé sur le plan : seul le dernier compte. */
  function changerZone(sommets) {
    if (!actif || occupe || sommets.length === 0) return;
    centre = { est: sommets[sommets.length - 1].est, nord: sommets[sommets.length - 1].nord };
    if (sommets.length > 1 || !dejaTrace) outils.plan.tracerZone({ sommets: [centre], rayon: rayonValide() });
    dejaTrace = true;
    dessinerBarre();
  }

  async function valider() {
    const rayon = rayonValide();
    if (rayon === null) {
      outils.afficherMessage(`Bâtiments : rayon de ${RAYON_MIN} à ${RAYON_MAX_BATIMENTS} m`, 6000);
      return;
    }
    occupe = true;
    dessinerBarre();
    try {
      const progres = (texte) => outils.afficherMessage(texte, null);
      const recu = await telechargerBatiments(centre, rayon, progres, outils.chercher, outils.decodeur ?? null);
      progres('Calcul des emprises et des hauteurs…');
      await new Promise((fin) => setTimeout(fin, 30));
      const { batiments: recus, ignores } = batimentsDesFormes(recu.formes, centre, rayon);
      if (recus.length === 0) throw new Error(`aucun bâtiment dans ce cercle (${recu.formes.length} reçu(s) autour, ${ignores} sans forme lisible)`);
      // 0.411.0 (n° 59) : un seul plan « Bâtiments » ; seuls les bâtiments pas encore dedans sont ajoutés.
      const deja = outils.batimentsDeja?.() ?? { cles: new Set(), dernier: 0 };
      const batiments = batimentsEnPlus(recus, deja.cles, deja.dernier);
      if (batiments.length === 0) throw new Error(`les ${recus.length} bâtiment(s) de ce cercle sont déjà dans le plan « Bâtiments »`);
      const nom = nomDesBatiments();
      const { plan: planDxf, erreur } = lirePlanDxf(dxfDesEmprises(batiments), nom);
      if (erreur) throw new Error(erreur);
      const maquette = maquetteDesBatiments(batiments, { toitReel: formeTapee === 'reel' });
      const bornes = bornesMaquette(maquette);
      const triangles = maquette.objets.reduce((s, o) => s + o.i.length / 3, 0);
      const plan3d = {
        nom: `${nom} (3D${formeTapee === 'reel' ? ', toit réel' : ''})`,
        origine: maquette.origine,
        bornes,
        calques: maquette.types.map((t) => ({ nom: t, couleur: couleurCalqueIfc(t), visible: true })),
        contenu: { maquette },
        compte: { objets: maquette.objets.length, ignores: {} },
        ifc: { niveaux: [], schema: 'swissBUILDINGS3D', triangles },
      };
      const approximatifs = batiments.filter((b) => b.methode === 'enveloppe').length;
      arreter();
      outils.ajouterBatiments({ nom, planDxf, plan3d, nombre: batiments.length, cles: batiments.map(cleBatiment) });
      outils.afficherMessage(`${nom} : ${batiments.length} bâtiment(s) ajouté(s)${recus.length > batiments.length ? ` (${recus.length - batiments.length} déjà là)` : ''}, hauteur de ${Math.min(...batiments.map((b) => b.hauteur)).toFixed(1)} à ${Math.max(...batiments.map((b) => b.hauteur)).toFixed(1)} m${approximatifs > 0 ? ` · ${approximatifs} contour(s) approximatif(s) (enveloppe)` : ''}${ignores > 0 ? ` · ${ignores} forme(s) ignorée(s)` : ''}`, 9000, { ok: true });
    } catch (erreur) {
      occupe = false;
      if (actif) dessinerBarre();
      outils.afficherMessage(`Bâtiments : ${erreur.message}`, 30000);
    }
  }

  return { commencer, arreter, changerZone, actif: () => actif };
}
