# JT GROUP — site concessionnaire (aperçu)

Site statique généré à partir du catalogue éditable. **Ne pas publier avant validation JT GROUP** (`content/reglages/site.json` → `"brouillon": true` ajoute `noindex` et la bannière d’aperçu).

## Structure
- `content/modeles/*.json` — collection **Modèles** (marque, nom, année, description courte, image principale, ordre, statut, SEO, image de partage)
- `content/finitions/*.json` — collection **Finitions**, liée au modèle par `modele` (= `id` du modèle) : places, motorisation, boîte, transmission, prix TTC approuvé, promo (prix + dates + approbation), galeries extérieur/intérieur, brochure PDF, message WhatsApp, disponibilité (manuelle, `sur_demande` par défaut)
- `content/reglages/site.json` — coordonnées, logos, horaires (affichés seulement si `horaires_approuves: true`), visuels hero/SOUEAST/showroom
- `src/` — CSS et JS ; `build.mjs` — générateur ; `admin/config.yml` — configuration Decap CMS (collections liées)

## Générer
`node build.mjs` → `dist/` (toutes les pages, sitemap, robots).

## Règles du catalogue
- « À partir de » s’affiche seulement si la finition la moins chère a `prix_approuve: true`.
- La promo s’affiche seulement si `promo_approuvee`, prix et dates sont renseignés, et uniquement pendant la période.
- « Télécharger la brochure » apparaît dès qu’un PDF est renseigné sur la finition.
- Une image vide affiche un placeholder « Photo officielle à fournir ».
- Polices : HarmonyOS Sans (Regular, Medium, Bold) en woff2 sous-ensemble latin dans `static/assets/fonts/`.

## Activation CMS (manuel)
1. Pousser le projet sur GitHub. 2. Héberger (Netlify ou équivalent) avec `node build.mjs`, dossier `dist`. 3. Activer Identity + Git Gateway, copier `admin/` dans le site publié avec l’index Decap. 
Intégration Omega Tech : prévoir un import qui met à jour `disponibilite` des finitions une fois l’API/export vérifié.
