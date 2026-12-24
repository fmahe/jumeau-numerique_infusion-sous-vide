# Jumeau numérique de l’infusion sous vide

**Un simulateur pédagogique pour comprendre, pas à pas, la fabrication d’une pièce composite par infusion de résine sous vide.**

### [▶ Lancer l’application](https://fmahe.github.io/jumeau-numerique_infusion-sous-vide/)

Rien à installer : l’application s’ouvre dans le navigateur, sur ordinateur, tablette ou téléphone. Elle fonctionne aussi hors ligne : téléchargez le fichier [`index.html`](index.html) et ouvrez-le.

![Infusion en cours : le front de résine avance dans la grille drainante](docs/img/05-infusion.jpg)

---

## Ce que le jumeau modélise

- Écoulement de Darcy dans un modèle 2,5D à deux couches (grille drainante et renfort), avec front explicite.
- Perméabilité (Kozeny–Carman, tenseur drapé), compaction du renfort et contrainte effective de Terzaghi.
- Air et vides : vides de front, poches emprisonnées, fuites, ébullition sous vide.
- Réaction : cinétique de Kamal–Sourour, vitrification (DiBenedetto), viscosité de Castro–Macosko, effet du dosage.
- Thermique : équation de la chaleur, exotherme, défauts associés.
- Pièce finale : épaisseur, taux de fibres, porosité, voilement (théorie classique des stratifiés).

Les fiches **Modèles physiques** de la fenêtre **Documentation** donnent les équations, les paramètres et les calages, ainsi que les limites connues du modèle.

## Licence

**© 2026 François MAHÉ, Arts et Métiers Institute of Technology, LAMPA (Angers).**

L’ensemble du dépôt (application, code, textes, quiz, illustrations) est sous licence **[Creative Commons Attribution – Pas d’utilisation commerciale – Pas de modification 4.0 International (CC BY-NC-ND 4.0)](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.fr)**. Voir le fichier [LICENSE](LICENSE).

**Ce que la licence permet**, sans demander d’autorisation :

- utiliser l’application en cours, en TP, en autoformation ;
- la partager telle quelle (lien, copie du fichier, mise en ligne sur un espace de cours) ;
- diffuser les rapports PDF et les captures produits avec l’outil.

**À une condition** : citer l’auteur et la licence, par exemple
*« Jumeau numérique de l’infusion sous vide, F. MAHÉ, Arts et Métiers – LAMPA, CC BY-NC-ND 4.0 »*.

**Ce que la licence ne permet pas** sans accord écrit de l’auteur :

- un usage commercial (vente, intégration dans une formation ou un produit payant) ;
- la diffusion d’une version modifiée ou adaptée de l’application.

Pour une demande d’autorisation, signaler un problème ou proposer une amélioration, ouvrez une *issue* sur ce dépôt.

Les composants intégrés gardent leur propre licence : three.js r147 (MIT) et les polices Barlow, Barlow Condensed et IBM Plex Mono (SIL Open Font License 1.1). Leurs textes sont dans [`licences-tiers/`](licences-tiers/).

## Pour les développeurs

| Chemin | Rôle |
| --- | --- |
| `index.html` | Application complète et autonome (servie par GitHub Pages) |
| `src/index.html` | Source à modifier (charge three.js r147 depuis le CDN jsDelivr) |
| `outils/bundle.py` | Produit `index.html` à partir de la source en y intégrant three.js et les polices |
| `outils/extraire-script.py` | Extrait un bloc `<script>` (le moteur de calcul, pour les tests Node) |
| `tests/` | Tests du moteur sous Node et tests d’interface Playwright |

Construire l’application autonome :

```sh
mkdir pkgs && cd pkgs
npm pack three@0.147.0 @fontsource/barlow@5.3.1 @fontsource/barlow-condensed@5.3.1 @fontsource/ibm-plex-mono@5.3.2
for f in *.tgz; do mkdir -p "x_${f%.tgz}" && tar xzf "$f" -C "x_${f%.tgz}"; done
cd ..
PKGS=pkgs python3 outils/bundle.py src/index.html index.html
```

Contrôle automatique du moteur (à lancer après chaque modification, aucune installation) : `node tests/moteur.js`. Il vérifie le remplissage, le bilan de résine, la cuisson, les empilements et les défauts sur une douzaine de pièces, et signale tout écart.

Autres tests du moteur, qui affichent des valeurs à lire : `python3 outils/extraire-script.py index.html 3 tests/engine.js`, puis `node tests/eng1.js`, `node tests/sweep.js` ou `node tests/mass.js`. Tests d’interface (`npm i playwright`) : `node tests/ux.js`, `tests/ux2.js`, `tests/mob.js` ou `tests/e2e.js` ; la variable `LIVE` désigne une autre page que `index.html`, `CHROME` l’exécutable du navigateur.

## Avertissement

Ce jumeau numérique est un **outil pédagogique**. Ses résultats sont des ordres de grandeur issus de modèles simplifiés, dont les limites sont décrites dans la fenêtre Documentation, rubrique Modèles physiques. Il illustre les tendances du procédé, mais **il ne remplace ni des essais réels, ni des simulations numériques dédiées** (logiciels de simulation d’injection et de cuisson calés sur vos matériaux). Il ne doit pas servir à dimensionner une pièce ni à valider une fabrication.
