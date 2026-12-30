# Migration du CMS Decap vers Vercel

Le CMS continue à utiliser le même dépôt et les mêmes collections. Le fichier source `admin/config.yml` reste compatible Netlify. Sur Vercel, le build génère une copie de sa configuration avec l'origine et la branche appropriées.

## Aperçu isolé (migration/vercel)

URL du portail : https://jtgroupbenin-git-migration-vercel-jetour-benin.vercel.app/admin/

Créer une application OAuth GitHub avec cette origine comme Homepage URL et `/api/callback` sur la même origine comme Authorization callback URL. Configurer ces variables Vercel pour Preview, branche migration/vercel :

- `INCLUDE_ADMIN=1`
- `CMS_ORIGIN=https://jtgroupbenin-git-migration-vercel-jetour-benin.vercel.app`
- `CMS_GIT_BRANCH=migration/vercel`
- `CMS_GITHUB_CLIENT_ID` (identifiant de l'application OAuth)
- `CMS_GITHUB_CLIENT_SECRET` (secret sensible ; jamais dans le dépôt)

Redéployer après modification des variables. Ne pas utiliser l'URL unique du déploiement pour se connecter. Le serveur OAuth exige une correspondance exacte de l'origine et de la branche, vérifie state/PKCE, et vérifie l'autorisation d'écriture sur le dépôt. L'application OAuth demande la permission GitHub `public_repo`, qui donne accès aux dépôts publics auxquels le compte GitHub autorisé a accès ; aucun scope de dépôt privé n'est demandé. Le portail d'aperçu écrit sur migration/vercel, pas main. Ne pas enregistrer de modifications commerciales réelles depuis l'aperçu.

## Production (uniquement lors de la bascule approuvée)

Créer une application OAuth distincte avec Homepage URL https://jtgroupbenin.com et Authorization callback URL https://jtgroupbenin.com/api/callback ; mettre ses identifiants dans les variables Production. Définir `INCLUDE_ADMIN=1`, `CMS_ORIGIN=https://jtgroupbenin.com`, `CMS_GIT_BRANCH=main`. Déployer main après validation. Ne pas retirer les identifiants Netlify tant que la bascule et le retour arrière n'ont pas été vérifiés. Aucun jeton et aucun secret ne doivent être enregistrés dans Git.

## Tests

`node --test tests/cms-oauth.test.mjs` — tests locaux sans réseau et sans identifiant réel, incluant un échange OAuth simulé. Un test en conditions réelles avec un compte GitHub autorisé reste nécessaire après configuration de l'application OAuth.
