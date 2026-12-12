// Crayon du plan (0.534.0, demande n° 199, maquette validée le 11.12) : bouton en bas à gauche du plan de Lever qui
// ouvre les outils pour modifier ce qui est levé (relier des réseaux, point entre 2 points, poser une pièce…). On ne
// voit que les outils de son mode ; d'autres viendront ici plus tard.
import { bulle } from '../aide/bulles.js';
import { echapper } from '../outils/echapper.js';

const DESSIN_CRAYON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L16.6 4a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z" /><path d="M14.5 6.1l3.4 3.4" /><path d="M4 20l4.6-1.2" /></svg>';

/**
 * Pose le crayon dans le panneau du plan. lireOutils() : null (crayon caché) ou [{ cle, texte, detail, mode
 * ('Expert'…, montré à droite, facultatif) }] ; quandChoisir(cle). Renvoie { synchroniser } (à appeler après un changement).
 */
export function creerCrayonPlan(panneau, { lireOutils, quandChoisir }) {
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'crayon-plan';
  bouton.setAttribute('aria-label', 'Modifier (crayon)');
  bouton.setAttribute('aria-expanded', 'false');
  bouton.title = 'Modifier';
  bouton.innerHTML = DESSIN_CRAYON;
  bouton.hidden = true;
  const menu = document.createElement('div');
  menu.className = 'menu-crayon-plan';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  panneau.append(menu, bouton);

  const fermer = () => {
    menu.hidden = true;
    bouton.classList.remove('ouvert');
    bouton.setAttribute('aria-expanded', 'false');
  };
  bouton.addEventListener('click', (evenement) => {
    evenement.stopPropagation();
    if (!menu.hidden) {
      fermer();
      return;
    }
    const outils = lireOutils() ?? [];
    // 0.538.0 (n° 201, R49) : plus de phrase sous chaque outil : l'explication est dans la bulle d'aide du titre.
    menu.innerHTML = `<p class="titre-menu-crayon">Modifier ${bulle('crayonPlan')}</p>${outils.map((o) => `<button type="button" role="menuitem" data-outil="${echapper(o.cle)}" title="${echapper(o.detail ?? '')}">
        <span><b>${echapper(o.texte)}</b></span>${o.mode ? `<i>${echapper(o.mode)}</i>` : ''}</button>`).join('')}`;
    menu.hidden = false;
    bouton.classList.add('ouvert');
    bouton.setAttribute('aria-expanded', 'true');
  });
  menu.addEventListener('click', (evenement) => {
    evenement.stopPropagation();
    const outil = evenement.target.closest('[data-outil]')?.dataset.outil;
    if (!outil) return;
    fermer();
    quandChoisir(outil);
  });
  // Toucher ailleurs ferme la liste.
  document.addEventListener('pointerdown', (evenement) => {
    if (!menu.hidden && !menu.contains(evenement.target) && !bouton.contains(evenement.target)) fermer();
  });

  /**
   * 0.537.0… 0.538.0 (n° 201 R14) : en bas à gauche de la partie visible du plan, toujours juste au-dessus des bandeaux de
   * Lever (ils changent de hauteur selon le type) : le crayon ne se pose plus sur « ☰ Lever » (Topo Tablette Windows).
   */
  function placer() {
    if (bouton.hidden) return;
    const zone = panneau.getBoundingClientRect();
    const bandeaux = [...document.querySelectorAll('#leve-direct .bandeaux-a5')].map((b) => b.getBoundingClientRect()).find((r) => r.height > 0);
    const bas = Math.min(zone.bottom - 26, bandeaux ? bandeaux.top - 8 : Infinity);
    // Le crayon est posé en « absolute » : on mesure où tombe son origine (le bloc qui le contient change selon l'appli),
    // puis on le place à l'écran ; le menu (même bloc) se pose au-dessus de lui (translateY(-100 %)).
    const actuel = bouton.getBoundingClientRect();
    if (actuel.width === 0) return; // caché (fenêtre ouverte, page des applications) : on le placera en revenant
    const origineX = actuel.left - (parseFloat(bouton.style.left) || 0);
    const origineY = actuel.top - (parseFloat(bouton.style.top) || 0);
    const x = Math.round(zone.left + 8 - origineX);
    bouton.style.left = `${x}px`;
    bouton.style.top = `${Math.round(bas - 46 - origineY)}px`;
    menu.style.left = `${x}px`;
    menu.style.top = `${Math.round(bas - 54 - origineY)}px`;
  }
  function synchroniser() {
    const outils = lireOutils();
    const cache = !outils?.length;
    if (bouton.hidden !== cache) bouton.hidden = cache;
    if (cache) fermer();
    else requestAnimationFrame(placer);
  }
  window.addEventListener('resize', () => requestAnimationFrame(placer));
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => requestAnimationFrame(placer)).observe(document.body);
  synchroniser();
  return { synchroniser, fermer, placer };
}
