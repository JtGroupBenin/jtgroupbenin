# JT GROUP — site concessionnaire JETOUR & SOUEAST Bénin

Site statique généré à partir du catalogue éditable, en ligne sur https://jtgroupbenin.com. **Voir `HANDOVER.md` pour la passation complète du projet.** (`content/reglages/site.json` → `"brouillon": true` remettrait la bannière d’aperçu et le `noindex`.)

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

## Mise en ligne : Vercel + domaine Squarespace

Depuis le 30 décembre 2026, le site est hébergé sur **Vercel Pro** (équipe JETOUR Benin, projet jtgroupbenin). **jtgroupbenin.com** reste enregistré et géré dans Squarespace Domains ; **www.jtgroupbenin.com** redirige vers le domaine principal. Le projet Netlify d'origine est conservé pour un éventuel retour arrière.

### 1. Dépôt et déploiement
- [GitHub : JtGroupBenin/jtgroupbenin](https://github.com/JtGroupBenin/jtgroupbenin), branche `main` → [Vercel production](https://vercel.com/jetour-benin/jtgroupbenin).
- Node.js 24 LTS, `node build.mjs`, dossier `dist`; voir `vercel.json` et `build.mjs`.
- L'aperçu protégé sur `migration/vercel` permet de tester sans modifier la production. Ne pas y saisir de données commerciales réelles.
- En production, conserver `"brouillon": false` (pas de bannière d'aperçu, indexation autorisée).

### 2. Édition du catalogue (Decap CMS)
- Portail : https://jtgroupbenin.com/admin/. Se connecter avec GitHub et utiliser un compte disposant de l'accès en écriture au dépôt.
- Chaque publication crée un commit sur `main` ; Vercel reconstruit le site automatiquement.
- Les applications OAuth GitHub Production et Preview sont séparées. Les identifiants secrets restent dans les variables d'environnement Vercel correspondantes. Voir `CMS-VERCEL.md`.
- Le dépôt est public et le CMS utilise le scope `public_repo`. Ne pas passer le dépôt en privé avant de reconfigurer et tester l'authentification.

### 3. Domaine et suivi
- Ne pas modifier les enregistrements de messagerie, de vérification ou les serveurs DNS Squarespace. Les trois enregistrements web Vercel actuels et les procédures de retour arrière sont documentés dans `VERCEL-MIGRATION.md`.
- Vérifier le statut READY dans Vercel après publication et contrôler les pages concernées sur téléphone et ordinateur. Sitemap : https://jtgroupbenin.com/sitemap.xml.
- Respecter les règles de validation JT GROUP avant toute modification commerciale ou visuelle importante.

Intégration Omega Tech : prévoir un import qui met à jour `disponibilite` des finitions une fois l’API/export vérifié.
