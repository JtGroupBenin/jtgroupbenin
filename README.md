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

## Mise en ligne : Netlify + domaine Squarespace

Le site est hébergé sur **Netlify** ; le nom de domaine **jtgroupbenin.com** reste enregistré chez **Squarespace Domains**. Ne rien rendre public avant la validation de l’aperçu par JT GROUP.

### 1. Dépôt GitHub
1. Créer un compte ou une organisation GitHub pour JT GROUP, puis un dépôt privé (ex. `jtgroupbenin`).
2. Pousser ce projet sur la branche `main`.
3. `admin/config.yml` pointe déjà vers le dépôt `JtGroupBenin/jtgroupbenin` (https://github.com/JtGroupBenin/jtgroupbenin).

### 2. Site Netlify
1. Netlify → **Add new project → Import an existing project → GitHub**, choisir le dépôt.
2. Les réglages sont lus dans `netlify.toml` : commande `node build.mjs`, dossier `dist`, interface CMS incluse (`INCLUDE_ADMIN=1`).
3. Tant que `content/reglages/site.json` contient `"brouillon": true`, le site affiche la bannière d’aperçu et bloque l’indexation (`noindex`, `robots.txt`).

### 3. Connexion au CMS (Decap CMS, compte GitHub)
Git Gateway étant obsolète chez Netlify pour les nouveaux sites, le CMS utilise la connexion GitHub :
1. GitHub → **Settings → Developer settings → OAuth Apps → Register a new application** ; *Authorization callback URL* : `https://api.netlify.com/auth/done`. Noter le *Client ID* et générer un *Client Secret*.
2. Netlify → **Project configuration → Security → OAuth → Install provider → GitHub**, coller le *Client ID* et le *Client Secret*.
3. Chaque éditeur JT GROUP a besoin d’un compte GitHub avec accès en écriture au dépôt. Connexion : `https://jtgroupbenin.com/admin/`.
4. Chaque enregistrement dans le CMS crée un commit ; Netlify reconstruit et publie le site automatiquement (1 à 2 minutes).

### 4. Domaine chez Squarespace (DNS externe)
1. Netlify → **Domain management → Add a domain** : `jtgroupbenin.com` (choisir « DNS externe »).
2. Squarespace → **Domains → jtgroupbenin.com → DNS → DNS Settings** : supprimer les enregistrements Squarespace par défaut qui pointent vers un site Squarespace, puis ajouter :
   - `A` · hôte `@` · valeur `75.2.60.5`
   - `CNAME` · hôte `www` · valeur `<nom-du-site>.netlify.app`
3. Conserver les enregistrements e-mail (`MX`, `TXT`/SPF) de contact@jtgroupbenin.com.
4. Netlify active le HTTPS automatiquement après la propagation DNS (quelques minutes à 48 h).

### 5. Lancement (après approbation JT GROUP)
1. CMS → Réglages → décocher **brouillon** (retire la bannière, autorise l’indexation, active le sitemap).
2. Vérifier l’aperçu Netlify sur téléphone, tablette et ordinateur, puis déclarer le sitemap dans Google Search Console.

Intégration Omega Tech : prévoir un import qui met à jour `disponibilite` des finitions une fois l’API/export vérifié.
