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

## Production (en service depuis le 30 décembre 2026)

Une application OAuth distincte **JT GROUP CMS – Production** est configurée avec Homepage URL https://jtgroupbenin.com et Authorization callback URL https://jtgroupbenin.com/api/callback ; ses identifiants sont enregistrés dans les variables Production. Valeurs non secrètes : `INCLUDE_ADMIN=1`, `CMS_ORIGIN=https://jtgroupbenin.com`, `CMS_GIT_BRANCH=main`. La branche `main` déploie la production. Ne pas retirer les identifiants Netlify tant que la bascule et le retour arrière n'ont pas été vérifiés. Aucun jeton et aucun secret ne doivent être enregistrés dans Git.

## Tests

`node --test tests/cms-oauth.test.mjs` — tests locaux sans réseau et sans identifiant réel, incluant un échange OAuth simulé. Les sept tests locaux ont réussi. Un enregistrement réel via le CMS d'aperçu a été validé jusqu'au commit et au redéploiement, puis annulé. JT GROUP a également publié une modification de test depuis le tableau de bord de production : commit GitHub `c0daf85a431f46fb95bf6150a41c3b3be49396a9`, déploiement Vercel READY et page juridique HTTP 200. Le fichier de réglages d'origine est restauré dans ce commit documentaire ; aucune donnée commerciale n'a été modifiée. Voir `VERCEL-MIGRATION.md` pour la vérification de la publication.
