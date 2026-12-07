// Topo Web : pastille « Mettre à jour » dans l'en-tête (0.456.0, demande n° 130, maquette B ; tous les modes).
// Le site se met à jour tout seul en arrière-plan (service worker de vite-plugin-pwa, « autoUpdate ») : la nouvelle version
// est téléchargée puis prend la main, mais la page ouverte garde l'ancienne jusqu'au prochain chargement. Quand la nouvelle
// a pris la main (événement « controllerchange »), la pastille apparaît ; la toucher enregistre le projet puis recharge.
// Seulement dans le navigateur : Topo Android et Topo Tablette Windows / Bureau ont leur propre mise à jour.

/** Texte de la pastille : « Mettre à jour · 0.456.0 » (sans numéro si on ne l'a pas lu). */
export function texteMiseAJourSite(version) {
  return /^\d+\.\d+\.\d+$/.test(version ?? '') ? `Mettre à jour · ${version}` : 'Mettre à jour';
}

/** Vrai si la version publiée lue est différente de celle qui tourne (« 0.456.0 » ≠ « 0.455.0 »). */
export function versionDifferente(publiee, actuelle) {
  return /^\d+\.\d+\.\d+$/.test(publiee ?? '') && publiee !== actuelle;
}

const ICONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>';
const TRENTE_MINUTES = 30 * 60 * 1000;

/**
 * Branche la surveillance. bouton = la pastille (cachée au départ) ; base = adresse du site (« /app-topo/ ») ;
 * avantRecharger() = enregistrer le projet (promesse) ; dansAppli = vrai dans Topo Android / Windows (rien n'est fait).
 */
export function surveillerMiseAJourSite({ bouton, base, avantRecharger = async () => {}, dansAppli = false }) {
  const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : null;
  if (!bouton || dansAppli || !sw) return;
  // Au tout premier passage, le service worker prend la main sans que ce soit une nouvelle version.
  let avaitUnControleur = Boolean(sw.controller);
  const montrer = async () => {
    let version = '';
    try {
      const r = await fetch(`${base}version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (r.ok) version = (await r.json()).version ?? '';
    } catch {
      // Pas de connexion : la pastille sans numéro suffit.
    }
    bouton.innerHTML = `${ICONE}<span>${texteMiseAJourSite(version)}</span>`;
    bouton.title = 'Une nouvelle version de Topo est prête : toucher pour l\'afficher (le projet est enregistré avant)';
    bouton.hidden = false;
  };
  sw.addEventListener('controllerchange', () => {
    if (avaitUnControleur) montrer();
    avaitUnControleur = true;
  });
  // Chercher une nouvelle version de temps en temps et au retour sur l'onglet (sinon : seulement à l'ouverture).
  const chercher = () => sw.getRegistration?.().then((r) => r?.update()).catch(() => {});
  setInterval(chercher, TRENTE_MINUTES);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') chercher(); });
  bouton.addEventListener('click', async () => {
    bouton.disabled = true;
    try {
      await avantRecharger();
    } finally {
      location.reload();
    }
  });
}
