// Fenêtre « Exporter » (0.79.0, demande du 27.10.2026 : l'ancienne barre « Envoyer » n'était pas
// pratique) : une seule fenêtre pour tous les exports. On choisit le format s'il y en a plusieurs
// (liste de points : TXT, CSV, DXF), puis :
// - « Enregistrer » : téléchargé (site) ou enregistré sur la tablette (APK) (tous les modes) ;
// - « Envoyer par mail » : à une adresse de la liste partagée (réglages ⚙) ;
// - « Envoyer autrement » : le partage de l'appareil (WhatsApp, Drive…).
// Mail et « autrement » : Intermédiaire et Expert seulement (tableau des modes).
import { echapper } from '../outils/echapper.js';
import { envoyerParMail, partagerFichier } from './partager.js';
import { lireListesPartagees } from '../reglages/listes-partagees.js';
import { ICONES_LIGNE } from '../outils/icones.js';

// Adresse choisie la dernière fois (pendant que l'appli est ouverte).
let derniereAdresse = null;

/**
 * Ouvre la fenêtre. titre : ce qu'on exporte ; formats : [[cle, titre, detail]] ou null ;
 * options : [{ cle, texte, formats }] cases à cocher (visibles pour ces formats) ;
 * fabriquer(format, choix) : { blob, nom } (le fichier ; choix = { cle: vrai / faux }) ; enregistrer(blob, nom) : téléchargement ;
 * boutonsEnPlus : [{ titre, detail, faire }] boutons d'une autre action (0.171.0 : « Enregistrer dans le levé » de la Mesure rapide) ;
 * message(texte) : petit message à l'écran ; quandFerme() : appelé quand la fenêtre se ferme (fichier suivant…).
 */
export function ouvrirFenetreExport({ titre, resume = null, formats = null, options = [], boutonsEnPlus = [], fabriquer, enregistrer, message, quandFerme = null }) {
  const adresses = lireListesPartagees().adresses;
  let format = formats?.[0]?.[0] ?? null;
  // Aperçu (0.151.0) : pour un PDF (format « pdf », ou fichier unique en .pdf).
  const estPdf = () => (formats ? format === 'pdf' : /\.pdf$/i.test(titre));
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-export';
  fenetre.innerHTML = `
    <div class="entete-fenetre-champs">
      <h2>Exporter « ${echapper(titre)} »</h2>
      <button type="button" class="bouton-retour" data-cle="fermer" title="Fermer" aria-label="Fermer">✕</button>
    </div>
    ${formats ? `<div class="formats-export" role="radiogroup" aria-label="Format">
        ${formats.map(([cle, nom, detail]) => `<label class="puce-format ${cle === format ? 'actif' : ''}">
          <input type="radio" name="format-export" value="${cle}" ${cle === format ? 'checked' : ''} /><strong>${nom}</strong><span>${echapper(detail ?? '')}</span></label>`).join('')}
      </div>` : ''}
    ${resume ? `<p class="resume-export">${echapper(resume)}</p>` : ''}
    ${options.map((o) => `<label class="case option-export" data-option="${echapper(o.cle)}" ${o.formats.includes(format) ? '' : 'hidden'}><input type="checkbox" data-option-case="${echapper(o.cle)}" /> ${echapper(o.texte)}</label>`).join('')}
    <div class="boutons-choix">
      ${boutonsEnPlus.map((b, i) => `<button type="button" class="bouton-secondaire" data-cle="plus-${i}"><strong>${echapper(b.titre)}</strong><span>${echapper(b.detail ?? '')}</span></button>`).join('')}
      <button type="button" class="bouton-secondaire bouton-apercu-pdf" data-cle="apercu" ${estPdf() ? '' : 'hidden'}><strong>${ICONES_LIGNE.oeil} Aperçu</strong><span>voir le PDF avant de l'exporter</span></button>
      <button type="button" class="bouton" data-cle="enregistrer"><strong>Enregistrer</strong><span>sur cet appareil</span></button>
      <div class="envoi-mail seulement-intermediaire">
        ${adresses.length > 0
          ? `<select data-champ="adresse" aria-label="Adresse mail">${adresses.map((a) => `<option ${a === derniereAdresse ? 'selected' : ''}>${echapper(a)}</option>`).join('')}</select>`
          : '<p class="aide">Aucune adresse : réglages ⚙ › Listes partagées.</p>'}
        <button type="button" class="bouton-secondaire" data-cle="mail" ${adresses.length > 0 ? '' : 'disabled'}><strong>Envoyer par mail</strong></button>
      </div>
      <button type="button" class="bouton-secondaire seulement-intermediaire" data-cle="partager"><strong>Envoyer autrement</strong><span>WhatsApp, Drive…</span></button>
    </div>`;
  fenetre.addEventListener('change', (evenement) => {
    if (evenement.target.name !== 'format-export') return;
    format = evenement.target.value;
    for (const o of options) fenetre.querySelector(`[data-option="${o.cle}"]`).hidden = !o.formats.includes(format);
    for (const puce of fenetre.querySelectorAll('.puce-format')) puce.classList.toggle('actif', puce.contains(evenement.target));
    fenetre.querySelector('[data-cle="apercu"]').hidden = !estPdf();
  });
  fenetre.addEventListener('click', async (evenement) => {
    const bouton = evenement.target.closest('button[data-cle]');
    if (!bouton) return;
    const cle = bouton.dataset.cle;
    if (cle === 'fermer') {
      fenetre.close();
      return;
    }
    if (cle.startsWith('plus-')) {
      fenetre.close();
      boutonsEnPlus[Number(cle.slice(5))]?.faire();
      return;
    }
    const choix = Object.fromEntries(options.map((o) => [o.cle, o.formats.includes(format) && fenetre.querySelector(`[data-option-case="${o.cle}"]`).checked]));
    // 0.370.0 : un fichier impossible à fabriquer le dit (jamais d'échec silencieux).
    let fichier;
    try {
      fichier = await fabriquer(format, choix);
    } catch (erreur) {
      message(erreur?.message || 'Le fichier n\'a pas pu être fabriqué');
      return;
    }
    const { blob, nom } = fichier;
    if (cle === 'apercu') {
      // L'aperçu se pose par-dessus ; « Exporter » ou « Fermer » ramène ici (Enregistrer, mail…).
      const { montrerApercuPdf } = await import('./apercu-pdf.js');
      await montrerApercuPdf(blob, { titre: nom, resume });
      return;
    }
    if (cle === 'enregistrer') {
      enregistrer(blob, nom);
      message(`« ${nom} » enregistré`);
    } else if (cle === 'mail') {
      derniereAdresse = fenetre.querySelector('[data-champ="adresse"]')?.value ?? null;
      const probleme = await envoyerParMail(blob, nom, derniereAdresse, enregistrer);
      if (probleme) message(probleme);
    } else if (cle === 'partager') {
      const probleme = await partagerFichier(blob, nom);
      if (probleme) message(probleme);
    }
    fenetre.close();
  });
  fenetre.addEventListener('close', () => {
    fenetre.remove();
    quandFerme?.();
  });
  document.body.append(fenetre);
  fenetre.showModal();
}
