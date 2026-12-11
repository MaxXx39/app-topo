// 0.527.0 (n° 193, dès Base, maquette validée le 11.12) : le profil en long d'Implanter › Ligne ouvert en grand.
// Toute la ligne au départ ; glisser = se déplacer, pincer / molette / + − = zoomer ; « Tout voir » ; « Suivre la canne »
// (la vue reste sur la canne, coupé dès qu'on glisse) ; « Hauteurs × n » (hauteurs grossies : Auto, 1, 2, 5, 10, 20).
// La canne continue de bouger : le dessin est refait 2 fois par seconde par dessiner({ largeur, hauteur, exageration }),
// qui rend { svg, exageration, titre, d, z, zLigne } ou null (plus de position).
// 0.529.0 (n° 197) : la même fenêtre pour une coupe d'Implanter › Surface : nom (« Coupe dans l'axe »), ses propres
// facteurs de hauteur (exagerations, exageration de départ), pas de « Suivre la canne » (la canne y est toujours au
// milieu) ; le dessin donne alors sa ligne de lecture toute faite (lecture) ; la feuille prend la largeur du dessin.
import { echapper } from '../outils/echapper.js';
import { fixe3 } from '../topo/format.js';

const LARGEUR = 1100;
const HAUTEUR = 420;
const EXAGERATIONS = [null, 1, 2, 5, 10, 20];

/** Ouvre la fenêtre ; rend la fonction qui la ferme. */
export function ouvrirProfilGrand({ dessiner, nom = 'Profil en long', suivre: avecSuivre = true, exagerations = EXAGERATIONS, exageration: exagerationDepart = null }) {
  document.querySelector('dialog.fenetre-profil-grand')?.remove();
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-profil-grand';
  fenetre.innerHTML = `
    <div class="barre-profil-grand"><span data-titre>${echapper(nom)}</span><button type="button" data-fermer aria-label="Fermer">✕</button></div>
    <div class="zone-profil-grand">
      <div class="feuille-profil-grand"></div>
      <p class="lecture-profil-grand" data-lecture></p>
      <div class="zoom-profil-grand"><button type="button" data-zoom="1.5" aria-label="Zoomer">+</button><button type="button" data-zoom="0.667" aria-label="Dézoomer">−</button></div>
    </div>
    <div class="bas-profil-grand">
      <button type="button" data-tout>Tout voir</button>
      <button type="button" data-suivre aria-pressed="false" ${avecSuivre ? '' : 'hidden'}>Suivre la canne</button>
      <button type="button" data-hauteurs>Hauteurs : auto</button>
    </div>`;
  document.body.append(fenetre);
  const zone = fenetre.querySelector('.zone-profil-grand');
  const feuille = fenetre.querySelector('.feuille-profil-grand');
  const boutonSuivre = fenetre.querySelector('[data-suivre]');
  let echelle = 1;
  let x = 0;
  let y = 0;
  let suivre = false;
  let exageration = exagerationDepart; // null = choisie toute seule
  let hauteurDessin = HAUTEUR;
  let largeurDessin = LARGEUR;
  let premier = true;

  const poser = () => { feuille.style.transform = `translate(${x}px, ${y}px) scale(${echelle})`; };
  const toutVoir = () => {
    echelle = Math.min(zone.clientWidth / largeurDessin, zone.clientHeight / hauteurDessin);
    x = (zone.clientWidth - largeurDessin * echelle) / 2;
    y = (zone.clientHeight - hauteurDessin * echelle) / 2;
    poser();
  };
  const zoomer = (facteur, cx = zone.clientWidth / 2, cy = zone.clientHeight / 2) => {
    const nouvelle = Math.min(12, Math.max(0.1, echelle * facteur));
    x = cx - ((cx - x) * nouvelle) / echelle;
    y = cy - ((cy - y) * nouvelle) / echelle;
    echelle = nouvelle;
    poser();
  };
  const reglerSuivre = (oui) => {
    suivre = oui;
    boutonSuivre.classList.toggle('actif', oui);
    boutonSuivre.setAttribute('aria-pressed', String(oui));
  };
  /** Met la canne (rond bleu du dessin) au milieu de la vue. */
  const centrerSurCanne = () => {
    const canne = feuille.querySelector('.canne-coupe');
    if (!canne) return;
    x = zone.clientWidth / 2 - Number(canne.getAttribute('cx')) * echelle;
    y = zone.clientHeight / 2 - Number(canne.getAttribute('cy')) * echelle;
    poser();
  };
  const redessiner = () => {
    const dessin = dessiner({ largeur: LARGEUR, hauteur: HAUTEUR, exageration });
    if (!dessin) {
      fenetre.querySelector('[data-lecture]').textContent = 'En attente de la position…';
      return;
    }
    feuille.innerHTML = dessin.svg;
    const svg = feuille.querySelector('svg');
    const cadre = svg?.getAttribute('viewBox')?.split(' ') ?? [];
    largeurDessin = Number(cadre[2]) || LARGEUR;
    hauteurDessin = Number(cadre[3]) || HAUTEUR;
    feuille.style.width = `${largeurDessin}px`;
    feuille.style.height = `${hauteurDessin}px`;
    fenetre.querySelector('[data-titre]').textContent = `${nom} · ${dessin.titre}`;
    fenetre.querySelector('[data-lecture]').textContent = dessin.lecture ?? `Canne : ${dessin.d.toFixed(2)} m · Z ${fixe3(dessin.z)}${dessin.zLigne == null ? '' : ` · ligne ${fixe3(dessin.zLigne)}`}`;
    fenetre.querySelector('[data-hauteurs]').textContent = exageration ? `Hauteurs × ${String(exageration).replace('.', ',')}` : `Hauteurs : auto (× ${dessin.exageration})`;
    if (premier) { premier = false; toutVoir(); } else if (suivre) centrerSurCanne();
  };

  // Doigts et souris : un doigt glisse, deux doigts pincent, la molette zoome.
  const doigts = new Map();
  let ecartAvant = 0;
  zone.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('button')) return;
    zone.setPointerCapture(ev.pointerId);
    doigts.set(ev.pointerId, [ev.clientX, ev.clientY]);
  });
  zone.addEventListener('pointermove', (ev) => {
    const avant = doigts.get(ev.pointerId);
    if (!avant) return;
    doigts.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (doigts.size === 1) {
      x += ev.clientX - avant[0];
      y += ev.clientY - avant[1];
      if (suivre) reglerSuivre(false);
      poser();
      return;
    }
    const [a, b] = [...doigts.values()];
    const ecart = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const r = zone.getBoundingClientRect();
    if (ecartAvant) zoomer(ecart / ecartAvant, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
    ecartAvant = ecart;
  });
  const lacher = (ev) => { doigts.delete(ev.pointerId); ecartAvant = 0; };
  zone.addEventListener('pointerup', lacher);
  zone.addEventListener('pointercancel', lacher);
  zone.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const r = zone.getBoundingClientRect();
    zoomer(ev.deltaY < 0 ? 1.2 : 1 / 1.2, ev.clientX - r.left, ev.clientY - r.top);
  }, { passive: false });

  fenetre.addEventListener('click', (ev) => {
    const zoom = ev.target.closest('[data-zoom]');
    if (zoom) zoomer(Number(zoom.dataset.zoom));
    else if (ev.target.closest('[data-tout]')) { reglerSuivre(false); toutVoir(); }
    else if (ev.target.closest('[data-suivre]')) { reglerSuivre(!suivre); if (suivre) centrerSurCanne(); }
    else if (ev.target.closest('[data-hauteurs]')) {
      exageration = exagerations[(exagerations.indexOf(exageration) + 1) % exagerations.length];
      redessiner();
      if (suivre) centrerSurCanne(); else toutVoir();
    } else if (ev.target.closest('[data-fermer]')) fenetre.close();
  });
  const minuterie = setInterval(redessiner, 500);
  fenetre.addEventListener('close', () => { clearInterval(minuterie); fenetre.remove(); });
  fenetre.showModal();
  redessiner();
  return () => fenetre.close();
}
