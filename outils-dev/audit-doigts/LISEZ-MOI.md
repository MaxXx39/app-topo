# Audit des boutons au doigt (09.12.2026)

Outils pour Claude, pas dans l'appli. Ils ont servi à faire `docs/audit-2026-12-doigts/index.html`.

- `base.mjs` : ouvre Topo comme Topo Tablette Windows (1113 × 696 points, la vraie taille de la fenêtre) et mesure chaque
  zone qui réagit au doigt (`mesurer`) : rouge sous 6 mm, orange de 6 à 7,5 mm sur une tablette 7" (151 mm de large).
- `mesurer.mjs` : le parcours (menu, Lever, Implanter, Contrôle, Mesure rapide, Réglages, Annotation) ; une capture
  annotée et un fichier `.json` par état d'écran, dans `/tmp/audit-doigts/`.
- `maquettes.mjs` + `maq-defs.mjs` : les maquettes des propositions (la vraie appli, retouchée par du CSS ou un panneau ajouté).
- `page.mjs` : fabrique la page à partir des `.json`.

Lancer : `npm run build`, `npm run preview -- --port 4173`, `mkdir -p /tmp/audit-doigts`, puis depuis ce dossier
`node mesurer.mjs`, `node maquettes.mjs`, `node page.mjs` (les images de la page sont les `.png` réduits en `.jpg` 1484 px).
