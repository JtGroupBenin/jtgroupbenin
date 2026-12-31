// Générateur statique JT GROUP — lit le catalogue (content/) et produit dist/.
// Usage : node build.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, 'dist');
const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readDir = (d) => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.json')).map(f => readJSON(path.join(ROOT, d, f)));

const S = readJSON(path.join(ROOT, 'content/reglages/site.json'));
// La fiche TopFire reste un brouillon : visible uniquement sur sa branche d'aperçu protégée.
const apercuTopFire = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'feature/g700-top-fire';
const modeles = readDir('content/modeles').filter(m => m.statut === 'publie' || (apercuTopFire && m.id === 'jetour-g700-top-fire' && m.statut === 'brouillon')).sort((a, b) => a.ordre - b.ordre);
const finitions = readDir('content/finitions').sort((a, b) => a.ordre - b.ordre);
const finitionsDe = (id) => finitions.filter(f => f.modele === id);

// Version des fichiers CSS/JS (empreinte du contenu) pour le cache navigateur
const VER = (await import('node:crypto')).createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'src/site.css')) + fs.readFileSync(path.join(ROOT, 'src/site.js'))).digest('hex').slice(0, 8);

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NB = '\u00A0';
const nbsp = (t = '') => String(t).replace(/(\d) (\d{3})/g, '$1\u00A0$2').replace(/(\d) (ans|km|places|L|kW|Nm)\b/g, '$1\u00A0$2');
const prix = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NB) + NB + 'FCFA' + NB + 'TTC';
const wa = (msg) => `${S.whatsapp_lien}?text=${encodeURIComponent(msg)}`;
const slug = (m) => m.id === 'jetour-g700-top-fire' ? 'jetour-g700-top-fire.html' : `${m.marque.toLowerCase()}-${m.nom.toLowerCase().trim().replace(/\s+/g, '-')}.html`;
const titreModele = (m) => `${m.marque} ${m.nom}${m.annee ? ' ' + m.annee : ''}`;
const nomFinition = (m, f) => `${m.marque} ${m.nom}${m.nom.toLowerCase().endsWith(' ' + f.libelle.toLowerCase()) ? '' : ' ' + f.libelle}`;
const prixDepart = (m) => {
  const fs_ = finitionsDe(m.id).filter(f => f.prix_ttc);
  if (!fs_.length) return null;
  const min = fs_.reduce((a, b) => (b.prix_ttc < a.prix_ttc ? b : a));
  return min.prix_approuve ? min.prix_ttc : null; // « À partir de » seulement si le prix le plus bas est approuvé
};

// SEO : « {prix} » dans un titre ou une méta-description = prix « À partir de » approuvé (mis à jour à chaque build)
const seoTxt = (t = '', m) => {
  const p = prixDepart(m);
  return p ? t.replace(/\{prix\}/g, prix(p).replace(/\u00A0/g, ' ')) : t.replace(/,?\s*(à partir de|dès)?\s*\{prix\}/gi, '');
};
const sameAs = () => Object.values(S.reseaux || {}).filter(Boolean);
const dealerLD = () => ({
  '@type': 'AutoDealer', '@id': `${S.domaine}/#dealer`, name: 'JT GROUP', url: `${S.domaine}/`, email: S.email,
  logo: `${S.domaine}/assets/icons/logo-jt-group-benin.png`,
  telephone: '+2290197777122', image: `${S.domaine}/${String(S.image_partage_defaut || '').replace(/^\//, '')}`,
  priceRange: 'FCFA', currenciesAccepted: 'XOF', areaServed: { '@type': 'Country', name: 'Bénin' },
  brand: [{ '@type': 'Brand', name: 'JETOUR' }, { '@type': 'Brand', name: 'SOUEAST' }],
  address: { '@type': 'PostalAddress', streetAddress: 'Avenue Clozel, Ganhi (à côté de la banque Société Générale)', addressLocality: 'Cotonou', addressCountry: 'BJ' },
  ...(S.latitude && S.longitude ? { geo: { '@type': 'GeoCoordinates', latitude: S.latitude, longitude: S.longitude }, hasMap: S.itineraire_lien } : {}),
  ...(S.horaires_approuves ? { openingHours: 'Mo-Su 10:00-20:00' } : {}),
  ...(sameAs().length ? { sameAs: sameAs() } : {}),
});
const crumbs = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: `${S.domaine}/${u}` })) });
const ldScript = (...g) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': g })}</script>`;

const ICON = {
  key: '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M5 17h14M6.5 17V11l2-5h7l2 5v6M6.5 11h11M8 20v-3m8 3v-3"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4a21 21 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.6V21h3.2Z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="currentColor" d="M16.6 3h-3.1v12.2a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V9.4a5.9 5.9 0 1 0 5 5.8V9.1a7.6 7.6 0 0 0 4.4 1.4V7.4a4.4 4.4 0 0 1-4.4-4.4Z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm6.5 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.3 0-2.9-1.8-2.9s-2 1.4-2 2.8V21h-4V9.5Z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.86 9.86 0 0 0 12.04 2Zm0 18.15h-.01a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24a8.24 8.24 0 0 1 8.24 8.25c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29Z"/></svg>',
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M5 3h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 7.1 7.1l1.4-2.3L21 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  dl: '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
};

// Image ou placeholder clairement signalé
function media(img = {}, { ratio = '16/9', sizes = '100vw', eager = false, cls = '' } = {}) {
  if (img.src) {
    const srcset = img.srcset ? ` srcset="${esc(img.srcset)}" sizes="${esc(sizes)}"` : '';
    const tag = `<img class="media ${cls}${img.srcset_mobile ? ' has-m' : ''}" src="${esc(img.src)}"${srcset} alt="${esc(img.alt)}" style="aspect-ratio:${ratio}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
    // Recadrage portrait dédié au mobile (photos verticales fournies par JT GROUP)
    return img.srcset_mobile ? `<picture><source media="(max-width: 599px)" srcset="${esc(img.srcset_mobile)}" sizes="100vw">${tag}</picture>` : tag;
  }
  const label = img.description_attendue || 'Visuel officiel';
  return `<div class="media ph ${cls}" style="aspect-ratio:${ratio}" role="img" aria-label="Photo officielle à fournir : ${esc(label)}">
    <svg class="ph-car" viewBox="0 0 240 90" aria-hidden="true"><path d="M14 66h10a14 14 0 0 1 28 0h120a14 14 0 0 1 28 0h26V44l-10-4-22-22H62L40 36 18 40l-4 8Z M62 18v22 M140 18v22 M196 40H40" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="38" cy="66" r="10" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="186" cy="66" r="10" fill="none" stroke="currentColor" stroke-width="2"/></svg>
    <span class="ph-tag">Photo officielle à fournir</span>
    <span class="ph-desc">${esc(label)}</span>
  </div>`;
}

const logoSoueast = (cls = '') => S.logo_soueast_blanc
  ? `<img class="logo-soueast ${cls}" src="${esc(S.logo_soueast_blanc)}" alt="SOUEAST" width="1083" height="72">` : 'SOUEAST';

function logo(kind) {
  const isJ = kind === 'jetour';
  const src = isJ ? S.logo_jetour_blanc : S.logo_jtgroup_blanc;
  const name = isJ ? 'JETOUR' : 'JT GROUP';
  const dims = isJ ? 'width="996" height="96"' : 'width="546" height="160"';
  if (src) return `<img class="logo-img logo-img-${kind}" src="${esc(src)}" alt="${name}" ${dims}>`;
  return `<span class="logo-ph logo-${kind}" title="Logo officiel ${name} (version blanche transparente) à fournir">${name}</span>`;
}

// ---------- layout ----------
function layout({ file, title, description, ogImage, body, current, jsonld = '', base = false, noindex = process.env.VERCEL_ENV === 'preview' }) {
  const canonical = `${S.domaine}/${file === 'index.html' ? '' : file}`;
  const nav = [
    ['index.html', 'Accueil'], ['jetour.html', 'JETOUR'], ['soueast.html', 'SOUEAST'],
    ['apres-vente.html', 'Après-vente'], ['showroom-contact.html', 'Showroom & Contact'],
  ];
  const navHTML = nav.map(([h, l]) => `<li><a href="${h}"${current === h ? ' aria-current="page"' : ''}>${l}</a></li>`).join('');
  const og = ogImage || S.image_partage_defaut;
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
${base ? '<base href="/">\n' : ''}<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${S.brouillon || noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="canonical" href="${canonical}">
${S.google_verification ? `<meta name="google-site-verification" content="${esc(S.google_verification)}">` : ''}
${(S.meta_verification || []).filter(v => v && v.name && v.content).map(v => `<meta name="${esc(v.name)}" content="${esc(v.content)}">`).join('\n')}
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_BJ">
<meta property="og:site_name" content="JT GROUP">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
${og ? `<meta property="og:image" content="${esc(S.domaine + '/' + og.replace(/^\//, ''))}">` : '<!-- og:image : image de partage à fournir -->'}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#141517">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/icons/favicon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
<link rel="preload" href="assets/fonts/HarmonyOS_Sans_Bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/HarmonyOS_Sans_Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/site.css?v=${VER}">
${jsonld}
${/^G-[A-Z0-9]+$/.test(S.google_analytics || '') && !noindex ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${S.google_analytics}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${S.google_analytics}',{anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false});</script>` : ''}
</head>
<body class="${file === 'index.html' ? 'v3-home' : ''}">
<a class="skip" href="#contenu">Aller au contenu</a>
${S.brouillon ? '<div class="draft" role="note"><strong>Aperçu de validation</strong> — site non publié. Les zones en pointillés attendent les photos officielles ; les mentions « finition à confirmer » doivent être validées.</div>' : ''}
<header class="hdr">
  <div class="hdr-in">
    <a class="brand brand-l" href="index.html" aria-label="JETOUR et SOUEAST — accueil JT GROUP">${logo('jetour')}${S.logo_soueast_couleur ? `<span class="brand-div" aria-hidden="true"></span><img class="logo-img logo-img-soueast" src="${esc(S.logo_soueast_couleur)}" alt="SOUEAST" width="1083" height="72">` : ''}</a>
    <nav class="nav" id="nav" aria-label="Navigation principale"><ul>${navHTML}</ul></nav>
    <a class="brand brand-r" href="index.html" aria-label="JT GROUP — accueil">${logo('jtgroup')}</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav" aria-label="Ouvrir le menu"><span></span><span></span></button>
  </div>
</header>
<main id="contenu">
${body}
</main>
<footer class="ftr">
  <div class="wrap ftr-grid">
    <div class="ftr-brands"><span class="ftr-marques">${logo('jetour')}${S.logo_soueast_couleur ? `<img class="logo-img logo-img-soueast" src="${esc(S.logo_soueast_couleur)}" alt="SOUEAST" width="1083" height="72" loading="lazy">` : ''}</span><span class="ftr-sep" aria-hidden="true"></span>${logo('jtgroup')}</div>
    <p class="ftr-line">${esc(S.accroche)}</p>
    ${reseauxHTML()}
    <ul class="ftr-contact">
      <li><a href="${S.whatsapp_lien}">WhatsApp ${S.whatsapp_affiche.replace(/ /g, NB)}</a></li>
      <li><a href="${S.telephone_lien}">Ligne directe ${S.telephone_affiche.replace(/ /g, NB)}</a></li>
      <li><a href="mailto:${S.email}">${S.email}</a></li>
      <li>${esc(S.adresse)}${S.adresse_repere ? ` — ${esc(S.adresse_repere)}` : ''}</li>
    </ul>
    <nav aria-label="Pied de page"><ul class="ftr-nav">${navHTML}</ul></nav>
    <p class="ftr-legal">© ${new Date().getFullYear()} JT GROUP. Prix catalogue indicatifs TTC, sous réserve de disponibilité. <a href="mentions-legales.html">Mentions légales et confidentialité</a></p>
  </div>
</footer>
<a class="wa-float" href="${wa('Bonjour JT GROUP, je souhaite obtenir des informations.')}" aria-label="Nous écrire sur WhatsApp" target="_blank" rel="noopener">${ICON.wa}<span>WhatsApp</span></a>
<script src="assets/site.js?v=${VER}" defer></script>
</body>
</html>`;
}

// ---------- blocs réutilisables ----------
const RESEAUX = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['linkedin', 'LinkedIn']];
function reseauxHTML() {
  const r = S.reseaux || {};
  const items = RESEAUX.filter(([k]) => r[k] && /^https?:\/\//.test(r[k]));
  if (!items.length) return '';
  return `<ul class="ftr-social" aria-label="JT GROUP sur les réseaux sociaux">${items.map(([k, l]) => `<li><a href="${esc(r[k])}" target="_blank" rel="noopener" aria-label="JT GROUP sur ${l}">${ICON[k]}</a></li>`).join('')}</ul>`;
}
// Brochure : lien direct vers le PDF, avec le poids du fichier (utile sur connexion mobile)
function brochureBtn(href) {
  let taille = '';
  try { const o = fs.statSync(path.join(ROOT, 'static', href.replace(/^\//, ''))).size; taille = ` (PDF, ${(o / 1048576).toFixed(1).replace('.', ',')}${NB}Mo)`; } catch {}
  return `<a class="btn btn-ghost" href="${href}" target="_blank" rel="noopener" type="application/pdf" title="Brochure en français${taille}" aria-label="Télécharger la brochure${taille}">${ICON.dl}<span>Télécharger la brochure</span></a>`;
}
const btn = (href, label, kind = 'primary', icon = '', ext = false) =>
  `<a class="btn btn-${kind}" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${icon}<span>${label}</span></a>`;

function carteModele(m, i) {
  const p = prixDepart(m);
  return `<li class="mcard" data-model-brand="${esc(m.marque.toLowerCase())}">
    <a href="${slug(m)}" class="mcard-link" aria-label="Découvrir le ${esc(titreModele(m))}">
      ${media(m.image_carte && m.image_carte.src ? m.image_carte : m.image_hero, { ratio: '4/3', sizes: '(min-width: 1100px) 25vw, (min-width: 600px) 50vw, 100vw', cls: m.id === 'jetour-g700-top-fire' ? 'topfire-media' : '' })}
      <div class="mcard-body">
        <h3 class="mcard-name"><span class="mcard-brand">${esc(m.marque)}</span> ${esc(m.nom)}</h3>
        <p class="mcard-desc">${esc(m.description_courte)}</p>
        ${p ? `<p class="mcard-price"><span>À partir de</span> ${prix(p)}</p>` : '<p class="mcard-price">Prix sur demande</p>'}
        <span class="mcard-cta">Découvrir ${ICON.arrow}</span>
      </div>
    </a>
  </li>`;
}

function blocGarantie() {
  return `<section class="sec warranty" aria-labelledby="garantie-t">
    <div class="wrap warranty-in">
      <div>
        <p class="eyebrow">Après-vente</p>
        <h2 id="garantie-t" class="h2">${esc(nbsp(S.garantie))}.</h2>
        <p class="lead">Toutes les pièces d’origine et l’entretien au centre de service de notre showroom, par des techniciens spécialisés venus du siège de JETOUR en Chine.</p>
      </div>
      <div class="warranty-cta">${btn('apres-vente.html', 'Après-vente', 'ghost', '', false)}</div>
    </div>
  </section>`;
}

function blocShowroom() {
  const horaires = S.horaires_approuves && S.horaires.length
    ? `<dl class="hours">${S.horaires.map(h => `<div><dt>${esc(h.jours)}</dt><dd>${esc(h.heures)}</dd></div>`).join('')}</dl>`
    : '';
  return `<section class="sec showroom" aria-labelledby="showroom-t">
    <div class="wrap showroom-in">
      <div class="showroom-media">${media({ src: S.showroom_image, srcset: S.showroom_srcset, alt: 'Façade du showroom JETOUR et SOUEAST de JT GROUP, Avenue Clozel à Cotonou', description_attendue: 'Photo du showroom JT GROUP, Avenue Clozel' }, { ratio: '4/3', sizes: '(min-width: 960px) 50vw, 100vw' })}</div>
      <div class="showroom-txt">
        ${S.showroom_ouverture ? `<p class="soon"><span class="soon-dot" aria-hidden="true"></span>Bientôt · ${esc(S.showroom_ouverture)}</p>` : ''}
        <h2 id="showroom-t" class="h2">SHOWROOM JETOUR &amp; SOUEAST</h2>
        <address class="addr">${esc(S.adresse)}${S.adresse_repere ? `<br><span class="addr-rep">${esc(S.adresse_repere)}</span>` : ''}</address>
        ${horaires}
        <div class="btn-row">
          ${btn(S.itineraire_lien, 'Itinéraire', 'ghost', ICON.map, true)}
          ${btn(wa(S.showroom_ouverture ? 'Bonjour JT GROUP, je souhaite être informé(e) de l’ouverture du showroom Avenue Clozel en Décembre 2026.' : 'Bonjour JT GROUP, je souhaite passer au showroom.'), 'WhatsApp', 'primary', ICON.wa, true)}
          ${btn(S.telephone_lien, 'Appeler', 'ghost', ICON.tel)}
        </div>
      </div>
    </div>
  </section>`;
}

// ---------- pages ----------
function panneauAccueil(m, i) {
  const fins = finitionsDe(m.id);
  const titre = titreModele(m);
  const id = `acc-${m.id}`;
  const open = i === 0;
  const desk = m.image_carte && m.image_carte.src ? m.image_carte : m.image_hero;
  const mob = m.image_hero.srcset_mobile;
  const pic = desk.src
    ? `<picture class="acc-media">${mob ? `<source media="(max-width: 899px)" srcset="${esc(mob)}" sizes="100vw">` : ''}<img src="${esc(desk.src)}"${desk.srcset ? ` srcset="${esc(desk.srcset)}" sizes="(min-width: 900px) 62vw, 100vw"` : ''} alt="" ${i < 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`
    : `<div class="acc-media ph"><span class="ph-tag">Photo officielle à fournir</span></div>`;
  const plaque = (cls) => m.plaque ? `<img class="${cls}" src="${esc(m.plaque)}" alt="" height="120">` : `<span class="${cls} acc-txtname">${esc(m.nom)}</span>`;
  const trims = fins.length
    ? `<ul class="acc-trims">${fins.map(f => `<li><span class="acc-trim">${esc(f.libelle)}</span>${f.prix_ttc && f.prix_approuve ? `<span class="acc-prix">${prix(f.prix_ttc)}</span>` : `<span class="acc-prix acc-prix-nd">Prix sur demande${S.brouillon ? ' <span class="chip chip-review">prix à fournir</span>' : ''}</span>`}</li>`).join('')}</ul>`
    : `<p class="acc-trims acc-nd">Finitions et prix sur demande${S.brouillon ? ' <span class="chip chip-review">à fournir par JT GROUP</span>' : ''}</p>`;
  const msg = fins.length === 1 && fins[0].whatsapp_message ? fins[0].whatsapp_message : `Bonjour JT GROUP, je souhaite connaître la disponibilité du ${titre}.`;
  return `<li class="acc-i${open ? ' is-open' : ''}" data-brand="${esc(m.marque.toLowerCase())}"${m.id === 'jetour-g700-top-fire' ? ' data-modele="topfire"' : ''}>
      ${pic}
      <button type="button" class="acc-b" aria-expanded="${open}" aria-controls="${id}"><span class="sr-only">${esc(titre)}</span>${plaque('acc-b-plaque')}<span class="acc-b-brand" aria-hidden="true">${esc(m.marque)}</span></button>
      <div class="acc-p" id="${id}" role="region" aria-label="${esc(titre)}">
        <div class="acc-top">
          <p class="acc-brand">${esc(m.marque)}</p>
          <h2 class="acc-name"><span class="sr-only">${esc(titre)}</span>${plaque('acc-plaque')}</h2>
          ${trims}
        </div>
        <div class="acc-ctas">
          ${btn(slug(m), 'Découvrir', 'primary')}
          ${btn(wa(msg), 'Disponibilité', 'ghost', ICON.wa, true)}
        </div>
      </div>
    </li>`;
}

function pageAccueilLegacy() {
  const acc = modeles.filter(m => m.ordre_accueil).sort((a, b) => a.ordre_accueil - b.ordre_accueil);
  const body = `
  <section class="home-intro" aria-labelledby="hero-t">
    <div class="wrap home-intro-in">
      <h1 id="hero-t" class="home-h">Découvrez la gamme JETOUR et SOUEAST au Bénin</h1>
      <div class="home-intro-side">
        <p class="hero-sub">${esc(S.accroche)}</p>
        <div class="btn-row">
          ${btn('#gamme', 'Découvrir les modèles', 'primary')}
          ${btn(wa('Bonjour JT GROUP, je souhaite des informations sur les gammes JETOUR et SOUEAST.'), 'Nous contacter sur WhatsApp', 'ghost', ICON.wa, true)}
        </div>
      </div>
    </div>
  </section>

  <section class="acc-sec" id="gamme" aria-label="Nos modèles JETOUR et SOUEAST">
    <ul class="acc wrap-wide">
      ${acc.map(panneauAccueil).join('')}
    </ul>
    <div class="wrap acc-links">
      <a class="link" href="jetour.html">Toute la gamme JETOUR ${ICON.arrow}</a>
      <a class="link" href="soueast.html">Découvrir la gamme SOUEAST ${ICON.arrow}</a>
    </div>
  </section>

  ${blocGarantie()}
  ${blocShowroom()}`;
  const ld = ldScript(dealerLD(), { '@type': 'WebSite', '@id': `${S.domaine}/#site`, name: 'JT GROUP', url: `${S.domaine}/`, inLanguage: 'fr', publisher: { '@id': `${S.domaine}/#dealer` } });
  return layout({ file: 'index.html', current: 'index.html', title: 'JT GROUP Cotonou | Concessionnaire officiel JETOUR et SOUEAST au Bénin', description: 'JT GROUP, concessionnaire officiel JETOUR et SOUEAST au Bénin : X50, T2, F700, G700, S06 et S07. Showroom à Ganhi, Cotonou, ouverture en Décembre 2026.', body, jsonld: ld });
}


function pageAccueil() {
  const range = modeles.filter(m => m.ordre_accueil).sort((a, b) => a.ordre_accueil - b.ordre_accueil);
  const featured = range.find(m => m.id === 'jetour-g700-top-fire');
  if (!featured) return pageAccueilLegacy();
  const title = titreModele(featured);
  const featuredMedia = media(featured.image_hero, { ratio: '3/2', eager: true, sizes: '(min-width: 1024px) 62vw, 100vw', cls: 'v3-hero-img' });
  const body = `
  <section class="v3-hero" aria-labelledby="hero-t">
    <div class="v3-hero-copy">
      <p class="v3-kicker">${esc(title)}</p>
      <h1 id="hero-t">L’aventure<br>sans compromis.</h1>
      <p class="v3-hero-lead">Découvrez le SUV hybride rechargeable personnalisé en usine, conçu pour l’expédition et les grands horizons.</p>
      <div class="v3-hero-facts" aria-label="Points clés du TopFire">
        <div><strong>904 ch</strong><span>Puissance cumulée</span></div>
        <div><strong>1 135 Nm</strong><span>Couple cumulé</span></div>
        <div><strong>950 mm</strong><span>Profondeur de gué*</span></div>
      </div>
      <div class="btn-row v3-hero-actions">
        ${btn(slug(featured), 'Découvrir le TopFire', 'primary', ICON.arrow)}
        ${btn('#gamme', 'Explorer la gamme', 'ghost')}
      </div>
      <p class="v3-hero-small">*Donnée constructeur, selon conditions d’utilisation.</p>
    </div>
    <div class="v3-hero-media">
      ${featuredMedia}
      <a class="v3-photo-link" href="${slug(featured)}#points-forts" aria-label="Découvrir les équipements TopFire">Équipements TopFire ${ICON.arrow}</a>
      <span class="v3-photo-note">Visuel d’illustration</span>
    </div>
  </section>
  <section class="v3-intro" aria-labelledby="v3-intro-t">
    <div class="v3-wrap v3-intro-in">
      <div>${logo('jetour')} ${logoSoueast('v3-soueast')}</div>
      <h2 id="v3-intro-t">Deux marques.<br>Un savoir-faire.</h2>
      <p>${esc(S.accroche.replace(/[.\s]+$/, ''))}. Découvrez notre gamme de SUV et pick-up, nos services et notre showroom à Cotonou.</p>
    </div>
  </section>
  <section class="v3-range" id="gamme" aria-labelledby="range-t">
    <div class="v3-wrap">
      <div class="v3-range-head">
        <div><h2 id="range-t">Trouvez votre prochain véhicule.</h2><p>Explorez les modèles disponibles auprès de JT GROUP.</p></div>
        <div class="v3-filter" role="group" aria-label="Filtrer les véhicules par marque">
          <button type="button" class="v3-filter-b" data-brand="all" aria-pressed="true">Tous</button>
          <button type="button" class="v3-filter-b" data-brand="jetour" aria-pressed="false">JETOUR</button>
          <button type="button" class="v3-filter-b" data-brand="soueast" aria-pressed="false">SOUEAST</button>
        </div>
      </div>
      <p class="sr-only" role="status" id="v3-filter-status">${range.length} modèles</p>
      <ul class="mgrid v3-grid">${range.map(carteModele).join('')}</ul>
      <div class="v3-brand-links">
        <a class="link" href="jetour.html">Toute la gamme JETOUR ${ICON.arrow}</a>
        <a class="link" href="soueast.html">Toute la gamme SOUEAST ${ICON.arrow}</a>
      </div>
    </div>
  </section>
  <section class="v3-explore" aria-labelledby="v3-explore-t">
    <div class="v3-wrap v3-explore-in">
      <div class="v3-explore-car"><img src="assets/images/g700-top-fire/jetour-g700-top-fire-trois-quarts-avant-gauche-1080.webp" alt="Vue officielle de trois quarts du JETOUR G700 TopFire" loading="lazy" decoding="async" width="1080" height="608"></div>
      <div class="v3-explore-copy">
        <h2 id="v3-explore-t">Explorez le TopFire<br>sous tous les angles.</h2>
        <p>Découvrez les détails de sa préparation tout-terrain grâce à huit vues extérieures officielles.</p>
        ${btn(slug(featured) + '#vue-360', 'Explorer la vue à 360°', 'primary', ICON.arrow)}
      </div>
    </div>
  </section>
  ${blocGarantie()}
  ${blocShowroom()}`;
  const ld = ldScript(dealerLD(), { '@type': 'WebSite', '@id': `${S.domaine}/#site`, name: 'JT GROUP', url: `${S.domaine}/`, inLanguage: 'fr', publisher: { '@id': `${S.domaine}/#dealer` } });
  return layout({ file: 'index.html', current: 'index.html', title: 'JT GROUP Cotonou | Concessionnaire officiel JETOUR et SOUEAST au Bénin', description: 'Découvrez JETOUR X50, T2, F700, G700, G700 TopFire et SOUEAST S06 et S07 chez JT GROUP à Cotonou, concessionnaire officiel au Bénin.', ogImage: featured.image_partage, body, jsonld: ld });
}

function pageGamme() {
  const jetour = modeles.filter(m => m.marque === 'JETOUR').sort((a, b) => (a.ordre_accueil || 99) - (b.ordre_accueil || 99));
  const body = `
  <section class="page-head">
    <div class="wrap">
      <p class="eyebrow">Gamme</p>
      <h1 class="h1">JETOUR au Bénin</h1>
      <p class="lead">${esc(S.accroche)}</p>
    </div>
  </section>
  <section class="sec sec-tight">
    <div class="wrap"><h2 class="sr-only">Modèles JETOUR</h2><ul class="mgrid">${jetour.map(carteModele).join('')}</ul></div>
  </section>
  ${blocGarantie()}`;
  return layout({ file: 'jetour.html', current: 'jetour.html', title: 'JETOUR Bénin : X50, T2, F700, G700 et TopFire | JT GROUP', description: 'Concessionnaire officiel JETOUR au Bénin : explorez les modèles JETOUR X50, T2, F700, G700 et G700 TopFire. Prix catalogue TTC en FCFA, garantie 5 ans ou 150 000 km. Disponibilité et essai sur WhatsApp.', body, jsonld: ldScript(dealerLD(), crumbs([['Accueil', ''], ['JETOUR', 'jetour.html']])) });
}

function pageSoueast() {
  const se = modeles.filter(m => m.marque === 'SOUEAST');
  const body = `
  <section class="soueast soueast-page" aria-labelledby="se-t">
    ${media({ ...S.soueast, src: S.soueast.image }, { ratio: '21/9', cls: 'soueast-img', eager: true })}
    <div class="wrap soueast-txt">
      <p class="eyebrow">Gamme</p>
      <h1 id="se-t" class="h1 h-logo">${logoSoueast('logo-soueast-lg')}</h1>
      <p class="lead">Des SUV modernes et connectés, à découvrir chez JT GROUP à Cotonou.</p>
    </div>
  </section>
  <section class="sec sec-tight">
    <div class="wrap">
      ${se.length ? `<h2 class="h2">Les modèles SOUEAST</h2><ul class="mgrid${se.length < 4 ? ' mgrid-2' : ''}">${se.map(carteModele).join('')}</ul>` : `
      <div class="empty">
        <h2 class="h3">La gamme SOUEAST arrive bientôt en ligne</h2>
        <p>Pour connaître les modèles SOUEAST disponibles, écrivez-nous sur WhatsApp. Notre showroom Avenue Clozel (à côté de la banque Société Générale) ouvre en Décembre 2026.</p>
        ${btn(wa('Bonjour JT GROUP, je souhaite connaître les modèles SOUEAST disponibles.'), 'Nous contacter sur WhatsApp', 'primary', ICON.wa, true)}
      </div>`}
    </div>
  </section>
  ${blocShowroom()}`;
  return layout({ file: 'soueast.html', current: 'soueast.html', jsonld: ldScript(dealerLD(), crumbs([['Accueil', ''], ['SOUEAST', 'soueast.html']])), title: 'SOUEAST Bénin : prix des S06 et S07 neufs | JT GROUP', description: 'Concessionnaire officiel SOUEAST au Bénin : SOUEAST S06 et S07 neufs à Cotonou, prix catalogue TTC en FCFA. Showroom Avenue Clozel (à côté de la banque Société Générale), ouverture en Décembre 2026.', body });
}

function pageApresVente() {
  const services = [
    ['Entretien', 'Révisions, diagnostics et réparations de votre JETOUR ou SOUEAST par des techniciens spécialisés venus du siège de JETOUR en Chine.', 'Bonjour JT GROUP, je souhaite prendre rendez-vous pour l’entretien de mon véhicule.', 'Prendre rendez-vous'],
    ['Pièces de rechange', 'Toutes les pièces de rechange d’origine, disponibles au centre de service de notre showroom.', 'Bonjour JT GROUP, je recherche une pièce de rechange pour mon véhicule.', 'Demander une pièce'],
    ['Garantie', `${S.garantie}. Batterie haute tension des JETOUR F700 et G700 hybrides rechargeables : 8 ans ou 160 000 km. Une question sur votre couverture ?`, 'Bonjour JT GROUP, j’ai une question concernant la garantie de mon véhicule.', 'Poser une question'],
  ];
  const body = `
  <section class="page-head">
    <div class="wrap">
      <p class="eyebrow">Après-vente</p>
      <h1 class="h1">Service, pièces et garantie</h1>
      <p class="lead">${esc(nbsp(S.garantie))}. ${esc(S.service_centre)}${S.showroom_ouverture ? ' Ouverture du centre de service en Décembre 2026.' : ''}</p>
    </div>
  </section>
  <section class="sec sec-tight">
    <div class="wrap">
      <ul class="svc">${services.map(([t, d, m, c]) => `<li class="svc-card"><h2 class="h3">${t}</h2><p>${esc(d)}</p>${btn(wa(m), c, 'ghost', ICON.wa, true)}</li>`).join('')}</ul>
      <p class="note">Vous pouvez aussi nous appeler au <a href="${S.telephone_lien}">${S.telephone_affiche.replace(/ /g, NB)}</a> ou écrire à <a href="mailto:${S.email}">${S.email}</a>.</p>
    </div>
  </section>
  ${blocShowroom()}`;
  return layout({ file: 'apres-vente.html', current: 'apres-vente.html', jsonld: ldScript(dealerLD(), crumbs([['Accueil', ''], ['Après-vente', 'apres-vente.html']])), title: 'Entretien et pièces JETOUR & SOUEAST à Cotonou | JT GROUP', description: 'Centre de service JETOUR & SOUEAST à Cotonou : toutes les pièces d’origine, techniciens spécialisés JETOUR, garantie 5 ans ou 150 000 km. Ouverture en Décembre 2026.', body });
}

function page404() {
  const liste = modeles.map(m => `<li><a href="${slug(m)}">${esc(titreModele(m))}</a></li>`).join('');
  const body = `
  <section class="sec nf" aria-labelledby="nf-t">
    <div class="wrap">
      <p class="eyebrow">Erreur 404</p>
      <h1 id="nf-t" class="h1">Page introuvable</h1>
      <p class="lead">La page que vous cherchez n’existe pas ou a été déplacée. Découvrez nos modèles ou écrivez-nous directement.</p>
      <div class="btn-row">
        ${btn('index.html', 'Retour à l’accueil', 'primary')}
        ${btn(wa('Bonjour JT GROUP, je souhaite obtenir des informations.'), 'Nous écrire sur WhatsApp', 'ghost', ICON.wa, true)}
      </div>
      <h2 class="h3 nf-h">Nos modèles</h2>
      <ul class="nf-list">${liste}</ul>
    </div>
  </section>`;
  return layout({ file: '404.html', current: '', title: 'Page introuvable | JT GROUP', description: 'Cette page est introuvable. Découvrez la gamme JETOUR et SOUEAST de JT GROUP au Bénin.', body, base: true, noindex: true });
}

function pageContact() {
  const body = `
  <section class="page-head">
    <div class="wrap">
      <p class="eyebrow">Showroom &amp; Contact</p>
      <h1 class="h1">${S.showroom_ouverture ? 'Rendez-vous à Ganhi en Décembre 2026' : 'Venez nous rencontrer à Ganhi'}</h1>
      <p class="lead">${esc(S.accroche)}${S.showroom_ouverture ? ' Notre showroom Avenue Clozel (à côté de la banque Société Générale) ouvre en Décembre 2026 ; d’ici là, nous restons joignables sur WhatsApp et par téléphone.' : ''}</p>
    </div>
  </section>
  ${blocShowroom()}
  <section class="sec sec-tight">
    <div class="wrap">
      <h2 class="h2">Nous joindre</h2>
      <ul class="contact-list">
        <li><span class="cl-k">WhatsApp</span><a href="${S.whatsapp_lien}" target="_blank" rel="noopener">${ICON.wa}${S.whatsapp_affiche.replace(/ /g, NB)}</a></li>
        <li><span class="cl-k">Ligne directe</span><a href="${S.telephone_lien}">${ICON.tel}${S.telephone_affiche.replace(/ /g, NB)}</a></li>
        <li><span class="cl-k">E-mail</span><a href="mailto:${S.email}">${ICON.mail}${S.email}</a></li>
        ${S.horaires_approuves && S.horaires.length ? `<li><span class="cl-k">Horaires</span><span class="cl-v">${S.horaires.map(h => `${esc(h.jours)}, ${esc(nbsp(h.heures))}`).join(' · ')}${S.showroom_ouverture ? ' (dès l’ouverture en Décembre 2026)' : ''}</span></li>` : ''}
        <li><span class="cl-k">Adresse</span><a href="${S.itineraire_lien}" target="_blank" rel="noopener">${ICON.map}<span>${esc(S.adresse)}${S.adresse_repere ? `<br><span class="addr-rep">${esc(S.adresse_repere)}</span>` : ''}</span></a></li>
      </ul>
    </div>
  </section>`;
  return layout({ file: 'showroom-contact.html', current: 'showroom-contact.html', jsonld: ldScript(dealerLD(), crumbs([['Accueil', ''], ['Showroom & Contact', 'showroom-contact.html']])), title: 'Showroom JETOUR & SOUEAST à Cotonou | Contact JT GROUP', description: 'Showroom JETOUR & SOUEAST de JT GROUP, Avenue Clozel, Ganhi, Cotonou (à côté de la banque Société Générale) : ouverture en Décembre 2026. WhatsApp +229 01 96 63 00 00, ligne directe +229 01 97 77 71 22.', body });
}

function pageLegal() {
  const L = { ...(S.legal || {}) };
  // La mention de l’hébergeur suit la plateforme du build, y compris en cas de retour Netlify.
  if (process.env.VERCEL === '1' || process.env.VERCEL_ENV) {
    L.hebergeur = L.hebergeur_vercel || 'Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis – vercel.com. Nom de domaine enregistré auprès de Squarespace Domains.';
  }
  const v = (k, label) => L[k] ? esc(L[k]) : `<span class="todo">${label} à compléter</span>`;
  const body = `
  <section class="page-head">
    <div class="wrap">
      <p class="eyebrow">Informations légales</p>
      <h1 class="h1">Mentions légales et confidentialité</h1>
      ${S.brouillon ? '<p class="lead"><span class="chip chip-review">Page provisoire : contenu à compléter et à faire valider par le conseil juridique de JT GROUP</span></p>' : ''}
    </div>
  </section>
  <section class="sec sec-tight legal">
    <div class="wrap legal-in">
      <h2 class="h3">Éditeur du site</h2>
      <dl class="legal-dl">
        <div><dt>Raison sociale</dt><dd>${v('raison_sociale', 'Raison sociale')}</dd></div>
        <div><dt>Forme juridique</dt><dd>${v('forme_capital', 'Forme juridique et capital')}</dd></div>
        <div><dt>RCCM</dt><dd>${v('rccm', 'Numéro RCCM')}</dd></div>
        <div><dt>IFU</dt><dd>${v('ifu', 'Numéro IFU')}</dd></div>
        <div><dt>Siège social</dt><dd>${v('siege', 'Adresse du siège')}</dd></div>
        <div><dt>Directeur de la publication</dt><dd>${v('directeur_publication', 'Nom du directeur de la publication')}</dd></div>
        <div><dt>Contact</dt><dd>${L.contact_nom ? esc(L.contact_nom) + '<br>' : ''}<a href="${L.contact_tel_lien || S.telephone_lien}">${(L.contact_tel || S.telephone_affiche).replace(/ /g, NB)}</a><br><a href="mailto:${S.email}">${S.email}</a></dd></div>
      </dl>

      <h2 class="h3">Hébergement</h2>
      <p>${v('hebergeur', 'Nom, adresse et contact de l’hébergeur')}</p>

      <h2 class="h3">Marques et contenus</h2>
      <p>JETOUR et SOUEAST sont des marques de leurs titulaires respectifs. JT GROUP en est le concessionnaire officiel au Bénin. Les textes, photos et logos de ce site ne peuvent être reproduits sans autorisation.</p>

      <h2 class="h3">Prix et informations produits</h2>
      <p>Les prix sont des prix catalogue indicatifs, toutes taxes comprises (TTC), exprimés en francs CFA et donnés sous réserve de disponibilité. Les caractéristiques, équipements et couleurs peuvent varier selon la finition et le stock. Seul le bon de commande signé en concession fait foi.</p>

      <h2 class="h3">Données personnelles</h2>
      <p>Lorsque vous nous contactez par WhatsApp, téléphone ou e-mail, nous utilisons vos coordonnées et votre message uniquement pour répondre à votre demande (information, disponibilité, essai, entretien). Ces données ne sont ni vendues ni cédées à des tiers.</p>
      <p>Durée de conservation : ${v('duree_conservation', 'Durée de conservation')}.</p>
      <p>Vous pouvez demander l’accès, la rectification ou la suppression de vos données en écrivant à <a href="mailto:${S.email}">${S.email}</a>. ${v('autorite', 'Référence à l’autorité de protection des données compétente et au cadre légal applicable au Bénin')}.</p>
      <p>Les échanges par WhatsApp sont également soumis aux conditions et à la politique de confidentialité de WhatsApp.</p>

      <h2 class="h3">Cookies</h2>
      ${/^G-/.test(S.google_analytics || '') ? `<p>Ce site utilise Google Analytics (Google LLC) pour mesurer son audience de façon statistique : pages consultées, type d’appareil, pays ou ville approximatifs, et clics sur les boutons WhatsApp, téléphone, e-mail ou brochure. L’adresse IP est anonymisée, aucune donnée n’est utilisée à des fins publicitaires et aucune donnée n’est vendue. Ces mesures reposent sur des cookies (_ga) conservés au maximum 13 mois. Vous pouvez les refuser en bloquant les cookies dans votre navigateur ou en installant le module de désactivation de Google Analytics (<a href="https://tools.google.com/dlpage/gaoptout?hl=fr" target="_blank" rel="noopener">tools.google.com/dlpage/gaoptout</a>).</p>` : '<p>Ce site n’utilise pas de cookies publicitaires ni de mesure d’audience. Cette section sera mise à jour si un outil de mesure est ajouté.</p>'}

      <p class="note">Dernière mise à jour : ${v('date_maj', 'Date')}.</p>
    </div>
  </section>`;
  return layout({ file: 'mentions-legales.html', current: '', title: 'Mentions légales et confidentialité | JT GROUP', description: 'Mentions légales, informations sur l’éditeur et politique de confidentialité du site de JT GROUP, concessionnaire officiel JETOUR et SOUEAST au Bénin.', body });
}

// Questions fréquentes : générées uniquement à partir des données approuvées (prix, finitions, garantie, showroom, contacts)
function faqModele(m, fins) {
  const nomM = `${m.marque} ${m.nom}`;
  const lien = (h, t, ext) => `<a href="${esc(h)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
  const q = [];
  const prixOk = fins.filter(f => f.prix_ttc && f.prix_approuve);
  if (prixOk.length) {
    const intro = `chez JT GROUP, concessionnaire officiel ${m.marque} au Bénin`;
    q.push([`Quel est le prix du ${nomM} au Bénin ?`, prixOk.length === 1
      ? `Le ${nomFinition(m, prixOk[0])} est proposé à ${prix(prixOk[0].prix_ttc)} ${intro} (prix catalogue).`
      : `Le ${nomM} est proposé à partir de ${prix(Math.min(...prixOk.map(f => f.prix_ttc)))} ${intro}. ${prixOk.map(f => `${f.libelle} : ${prix(f.prix_ttc)}`).join(' ; ')} (prix catalogue).`]);
  }
  if (fins.length && fins.some(f => f.motorisation || f.boite || f.transmission)) {
    const lc = (t = '') => t.charAt(0).toLowerCase() + t.slice(1);
    const tech = (f) => [lc(f.motorisation), lc(f.boite), lc(f.transmission)].filter(Boolean).join(', ');
    const pl = (f) => f.places && !/places/.test(f.libelle) ? ` (${f.places} places)` : '';
    const memes = fins.every(f => tech(f) === tech(fins[0]));
    const memesPl = fins.every(f => pl(f) === pl(fins[0]));
    const noms = fins.map(f => f.libelle + (memesPl ? '' : pl(f)));
    const plC = memesPl ? pl(fins[0]) : '';
    const txt = fins.length === 1 ? `Finition ${noms[0]}${plC} : ${tech(fins[0])}.`
      : memes ? `Finitions ${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}${plC}, avec la même motorisation : ${tech(fins[0])}.`
      : fins.map(f => `${f.libelle}${pl(f)} : ${tech(f)}`).join(' ; ') + '.';
    q.push([fins.length > 1 ? `Quelles sont les finitions et motorisations du ${nomM} ?` : `Quelle est la motorisation du ${nomM} ?`, nbsp(txt)]);
  }
  q.push([`Quelle est la garantie du ${nomM} ?`,
    `${esc(nbsp(S.garantie))}${m.garantie_batterie ? ` ; ${esc(nbsp(m.garantie_batterie.charAt(0).toLowerCase() + m.garantie_batterie.slice(1)))}` : ''}. Entretien et pièces d’origine au centre de service JT GROUP : voir la page ${lien('apres-vente.html', 'Après-vente')}.`, true]);
  q.push([`Comment réserver un essai du ${nomM} à Cotonou ?`,
    `Écrivez-nous sur ${lien(wa(`Bonjour JT GROUP, je souhaite réserver un essai du ${nomM}.`), `WhatsApp au ${esc(S.whatsapp_affiche)}`, true)} ou appelez la ligne directe au ${lien(S.telephone_lien, esc(S.telephone_affiche))}. Vous pouvez aussi écrire à ${lien('mailto:' + S.email, esc(S.email))}.`, true]);
  q.push([`Où voir le ${nomM} à Cotonou ?`,
    `Au showroom JETOUR &amp; SOUEAST de JT GROUP, ${esc(S.adresse)}${S.adresse_repere ? ` (${esc(S.adresse_repere.charAt(0).toLowerCase() + S.adresse_repere.slice(1))})` : ''}${S.showroom_ouverture ? `. ${esc(S.showroom_ouverture)}` : ''}. ${lien(S.itineraire_lien, 'Voir l’itinéraire sur Google Maps', true)}.`, true]);
  if (fins.some(f => f.disponibilite === 'sur_demande'))
    q.push([`Le ${nomM} est-il disponible ?`, `La disponibilité est confirmée sur demande. Contactez-nous sur ${lien(wa(`Bonjour JT GROUP, je souhaite connaître la disponibilité du ${nomM}.`), 'WhatsApp', true)} pour connaître le stock et les couleurs disponibles.`, true]);
  const pdf = [...new Set(fins.map(f => f.brochure_pdf).filter(Boolean))];
  if (pdf.length === 1) q.push([`Existe-t-il une brochure du ${nomM} ?`, `Oui, ${lien(pdf[0], 'téléchargez la brochure en français')} (PDF).`, true]);
  const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\u00A0/g, ' ');
  const html = `
  <section class="sec faq" aria-labelledby="faq-t">
    <div class="wrap">
      <div class="sec-head"><h2 id="faq-t" class="h2">Questions fréquentes</h2></div>
      <div class="faq-list">${q.map(([qq, r, isHtml]) => `<details class="faq-i"><summary>${esc(qq).replace(/ \?$/, '\u00A0?')}</summary><p>${isHtml ? r : esc(r)}</p></details>`).join('')}</div>
    </div>
  </section>`;
  const ld = { '@type': 'FAQPage', mainEntity: q.map(([qq, r, isHtml]) => ({ '@type': 'Question', name: qq.replace(/ \?$/, '\u00A0?'), acceptedAnswer: { '@type': 'Answer', text: strip(isHtml ? r : r) } })) };
  return { html, ld };
}

// Gabarit véhicule réutilisable
function pageModele(m) {
  const fins = finitionsDe(m.id);
  const titre = titreModele(m);
  const file = slug(m);
  const infoMsg = `Bonjour JT GROUP, je souhaite des informations sur le ${m.marque} ${m.nom}.`;
  const faq = faqModele(m, fins);

  const promoHTML = (f) => (f.promo_approuvee && f.promo_prix_ttc && f.promo_debut && f.promo_fin)
    ? `<p class="promo" hidden data-start="${esc(f.promo_debut)}" data-end="${esc(f.promo_fin)}"><span class="promo-tag">Offre</span> ${prix(f.promo_prix_ttc)} <span class="promo-dates">jusqu’au ${esc(new Date(f.promo_fin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }))}</span></p>` : '';

  const rows = [
    ['Places', f => f.places ? `${f.places} places` : ''],
    ['Motorisation', f => f.motorisation],
    ['Boîte de vitesses', f => f.boite],
    ['Transmission', f => f.transmission],
    ['Modes de conduite', f => f.modes_conduite],
    ['Sièges', f => f.configuration_sieges ? f.configuration_sieges.replace(/^Configuration des sièges\s*/i, '') : (f.motorisation ? '—' : '')],
  ];

  const trims = fins.length ? `
  <section class="sec" id="finitions" aria-labelledby="fin-t">
    <div class="wrap">
      <div class="sec-head"><h2 id="fin-t" class="h2">Choisissez votre finition</h2></div>
      <div class="trims" style="--n:${fins.length}">
        ${fins.map(f => `<article class="trim" aria-labelledby="t-${f.id}">
          <header class="trim-head">
            <p class="trim-model">${esc(m.marque)} ${esc(m.nom)}</p>
            <h3 id="t-${f.id}" class="trim-name">${esc(f.libelle)}</h3>
            <p class="trim-price${f.promo_approuvee ? ' has-promo' : ''}"><span class="trim-price-k">Prix catalogue</span> ${f.prix_ttc ? prix(f.prix_ttc) : 'Prix sur demande'}</p>
            ${promoHTML(f)}
          </header>
          ${rows.some(([, fn]) => fn(f)) ? '' : (S.brouillon ? '<p class="trim-nd"><span class="chip chip-review">caractéristiques à fournir par JT GROUP</span></p>' : '')}<dl class="trim-specs">${rows.filter(([, fn]) => fn(f)).map(([k, fn]) => `<div><dt>${k}</dt><dd>${esc(nbsp(fn(f)))}</dd></div>`).join('')}</dl>
          <div class="trim-cta">
            ${btn(wa(f.whatsapp_message), 'Demander la disponibilité', 'primary', ICON.wa, true)}
            ${btn(wa(`Bonjour JT GROUP, je souhaite réserver un essai du ${nomFinition(m, f)}.`), 'Demander un essai', 'ghost', ICON.key, true)}
            ${f.brochure_pdf ? brochureBtn(f.brochure_pdf) : ''}
          </div>
        </article>`).join('')}
      </div>
      <p class="note">Prix catalogue TTC, sous réserve de disponibilité. ${esc(nbsp(S.garantie))}.${m.garantie_batterie ? ' ' + esc(nbsp(m.garantie_batterie)) + '.' : ''}</p>
    </div>
  </section>` : `
  <section class="sec" aria-labelledby="prep-t">
    <div class="wrap empty">
      <h2 id="prep-t" class="h3">Fiche détaillée en préparation</h2>
      <p>Finitions, prix et caractéristiques du ${esc(titre)} : notre équipe vous répond sur WhatsApp.</p>
      ${btn(wa(infoMsg), 'Demander la disponibilité', 'primary', ICON.wa, true)}
    </div>
  </section>`;

  const pointsForts = (m.points_forts || []).filter(p => p.titre && p.texte);
  const highlights = pointsForts.length ? `
  <section class="sec model-highlights" id="points-forts" aria-labelledby="highlights-t">
    <div class="wrap">
      <div class="highlights-head">
        <h2 id="highlights-t" class="h2">${esc(m.points_forts_titre || 'Points forts')}</h2>
        ${m.points_forts_intro ? `<p class="highlights-intro">${esc(nbsp(m.points_forts_intro))}</p>` : ''}
      </div>
      <ul class="highlights-grid">
        ${pointsForts.map(p => `<li class="highlight-card">
          <h3 class="h3">${esc(p.titre)}</h3>
          ${p.valeur ? `<div class="highlight-stat"><strong>${esc(nbsp(p.valeur))}</strong>${p.precision ? `<span>${esc(p.precision)}</span>` : ''}</div>` : ''}
          <p>${esc(nbsp(p.texte))}</p>
        </li>`).join('')}
      </ul>
      ${m.points_forts_note ? `<p class="note">${esc(nbsp(m.points_forts_note))}</p>` : ''}
    </div>
  </section>` : '';

  const fichesDetaillees = fins.filter(f => (f.caracteristiques_detaillees || []).length);
  const specifications = fichesDetaillees.length ? `
  <section class="sec tech" id="caracteristiques" aria-labelledby="tech-t">
    <div class="wrap">
      <div class="sec-head"><h2 id="tech-t" class="h2">Caractéristiques techniques</h2></div>
      ${fichesDetaillees.map(f => `
      ${fichesDetaillees.length > 1 ? `<h3 class="h3 tech-trim">${esc(f.libelle)}</h3>` : ''}
      <div class="tech-grid">${f.caracteristiques_detaillees.map(g => `<article class="tech-card">
        <h3 class="h3 tech-title">${esc(g.titre)}</h3>
        <dl class="tech-list">${g.donnees.map(d => `<div><dt>${esc(d.libelle)}</dt><dd>${esc(nbsp(d.valeur))}</dd></div>`).join('')}</dl>
      </article>`).join('')}</div>`).join('')}
      ${m.note_caracteristiques ? `<p class="note">${esc(nbsp(m.note_caracteristiques))}</p>` : ''}
    </div>
  </section>` : '';

  // Galerie : chaque image est rattachée à sa finition
  const imgs = [
    ...fins.flatMap(f => [
      ...f.galerie_exterieur.map(i => ({ ...i, f, type: 'Extérieur' })),
      ...f.galerie_interieur.map(i => ({ ...i, f, type: 'Intérieur' })),
    ]),
    // Galerie au niveau du modèle (quand les finitions ne sont pas encore saisies)
    ...(m.galerie || []).filter(i => i.src).map(i => ({ ...i, f: null, type: i.type === 'Intérieur' ? 'Intérieur' : 'Extérieur' })),
  ];
  const filtre = fins.length > 1 && imgs.some(i => i.f);
  const gallery = imgs.length ? `
  <section class="sec sec-gallery" aria-labelledby="gal-t">
    <div class="wrap">
      <div class="sec-head">
        <h2 id="gal-t" class="h2">Galerie</h2>
        ${filtre ? `<div class="seg" role="group" aria-label="Filtrer la galerie par finition">
          <button type="button" class="seg-b" aria-pressed="true" data-filter="all">Toutes</button>
          ${fins.map(f => `<button type="button" class="seg-b" aria-pressed="false" data-filter="${f.id}">${esc(f.libelle)}</button>`).join('')}
        </div>` : ''}
      </div>
      ${['Extérieur', 'Intérieur'].filter(type => imgs.some(i => i.type === type)).map(type => `
      <h3 class="gal-sub">${type}</h3>
      <ul class="gal">${imgs.filter(i => i.type === type).map(i => `<li class="gal-i" data-trim="${i.f ? i.f.id : 'all'}">
        <figure>${media(i, { ratio: m.id === 'jetour-g700-top-fire' ? '9/16' : '3/2', sizes: '(min-width: 960px) 33vw, (min-width: 600px) 50vw, 100vw', cls: m.id === 'jetour-g700-top-fire' ? 'topfire-media' : '' })}
        <figcaption>${i.f ? `<span class="chip">${esc(i.f.libelle)}</span> ` : (i.finition ? `<span class="chip">${esc(i.finition)}</span> ` : '')}${i.legende ? esc(i.legende) : type}${S.brouillon && i.a_confirmer ? ` <span class="chip chip-review">${i.note_apercu ? esc(i.note_apercu) : (i.f ? 'finition' : 'modèle') + ' à confirmer'}</span>` : ''}</figcaption></figure></li>`).join('')}</ul>`).join('')}
      ${m.id === 'jetour-g700-top-fire' ? '<p class="note">Visuels d’illustration. Les détails et équipements du véhicule livré peuvent différer.</p>' : ''}
    </div>
  </section>` : '';

  const spinAngles = [
    ['face-avant', 'Face avant'], ['trois-quarts-avant-gauche', 'Trois quarts avant gauche'],
    ['profil-gauche', 'Profil gauche'], ['trois-quarts-arriere-gauche', 'Trois quarts arrière gauche'],
    ['face-arriere', 'Face arrière'], ['trois-quarts-arriere-droit', 'Trois quarts arrière droit'],
    ['profil-droit', 'Profil droit'], ['trois-quarts-avant-droit', 'Trois quarts avant droit']
  ].map(([id, label]) => ({ src: `assets/images/g700-top-fire/jetour-g700-top-fire-${id}-1080.webp`, label }));
  const spin = m.id === 'jetour-g700-top-fire' ? `
  <section class="sec v3-spin" id="vue-360" aria-labelledby="spin-t">
    <div class="wrap">
      <div class="sec-head"><div><h2 id="spin-t" class="h2">Vue extérieure à 360°</h2><p class="lead">Explorez les huit angles officiels du TopFire.</p></div></div>
      <div class="v3-spin-viewer" data-views="${esc(JSON.stringify(spinAngles))}" data-initial="1">
        <div class="v3-spin-stage" aria-label="Faites glisser horizontalement pour faire pivoter le véhicule">
          <img src="${spinAngles[1].src}" alt="JETOUR G700 TopFire — ${spinAngles[1].label}" width="1080" height="608" loading="lazy" decoding="async" draggable="false">
          <span class="v3-spin-hint">Glissez pour faire pivoter</span>
        </div>
        <div class="v3-spin-controls">
          <button type="button" class="v3-spin-prev" aria-label="Angle précédent">←</button>
          <div class="v3-spin-range"><label for="spin-angle" class="sr-only">Angle de vue</label><input id="spin-angle" type="range" min="0" max="7" step="1" value="1" aria-valuetext="${spinAngles[1].label}"><span class="v3-spin-angle" aria-live="polite">${spinAngles[1].label}</span></div>
          <button type="button" class="v3-spin-next" aria-label="Angle suivant">→</button>
        </div>
      </div>
      <p class="note">Huit vues extérieures officielles JETOUR. La couleur et la configuration peuvent varier selon disponibilité.</p>
    </div>
  </section>` : '';

  const keyFacts = fins.length && fins.every(f => f.motorisation && f.motorisation === fins[0].motorisation) ? (() => {
    const f0 = fins[0];
    const m_ = (f0.motorisation || '').match(/([\d,]+ L turbo).*?([\d,]+ kW).*?(\d{1,3}(?:[ \u00a0\u202f]\d{3})* Nm)/);
    const hyb = /hybride/i.test(f0.motorisation || '');
    const facts = m_ ? [[m_[1].replace(' L turbo', ' L'), hyb ? 'Turbo + 2 moteurs électriques' : 'Turbo essence'], [m_[2], hyb ? 'Puissance cumulée' : 'Puissance'], [m_[3].replace(/[ \u202f]/g, NB), hyb ? 'Couple cumulé' : 'Couple'], ['5 ans', 'ou 150 000 km de garantie']] : [];
    return facts.length ? `<ul class="facts">${facts.map(([v, k]) => `<li><span class="fact-v">${v}</span><span class="fact-k">${k}</span></li>`).join('')}</ul>` : '';
  })() : '';

  const pastille = (teintes, mat) => `<span class="sw${mat ? ' sw-mat' : ''}" style="background:${teintes.length > 1 ? `linear-gradient(135deg, ${teintes[0]} 50%, ${teintes[1]} 50%)` : teintes[0]}" aria-hidden="true"></span>`;
  const ext = m.couleurs_exterieur || [], int = m.couleurs_interieur || [];
  const couleurs = ext.length || int.length ? `
  <section class="sec sec-tight colors" aria-labelledby="col-t">
    <div class="wrap">
      <div class="sec-head"><h2 id="col-t" class="h2">Couleurs</h2></div>
      <div class="col-grid">
        ${ext.length ? `<div><h3 class="col-k">Extérieur</h3><ul class="col-list">${ext.map(c => `<li>${pastille([c.teinte], c.mat)}${esc(c.nom)}</li>`).join('')}</ul></div>` : ''}
        ${int.length ? `<div><h3 class="col-k">Intérieur</h3><ul class="col-list">${int.map(c => `<li>${pastille(c.teintes || [], false)}${esc(c.nom)}</li>`).join('')}</ul></div>` : ''}
      </div>
      <p class="note">Teintes présentées à titre indicatif. Disponibilité des couleurs selon la finition et le stock : demandez-nous sur WhatsApp.</p>
    </div>
  </section>` : '';
  const batterie = m.garantie_batterie ? `<p class="facts-note">${esc(nbsp(m.garantie_batterie))}.</p>` : '';

  const p = prixDepart(m);
  const brochures = [...new Set(fins.map(f => f.brochure_pdf).filter(Boolean))];
  const body = `
  <nav class="crumbs wrap" aria-label="Fil d’Ariane"><a href="index.html">Accueil</a><span aria-hidden="true">/</span><a href="${m.marque === 'SOUEAST' ? 'soueast.html' : 'jetour.html'}">${esc(m.marque)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(m.nom)}</span></nav>
  <section class="mhero" aria-labelledby="m-t">
    <div class="wrap mhero-head">
      ${apercuTopFire && m.id === 'jetour-g700-top-fire' && m.statut === 'brouillon' ? `<p class="note"><strong>Aperçu de validation :</strong> ${m.page_prete ? 'fiche prête à relire avant publication.' : 'caractéristiques et prix à confirmer avant publication.'}</p>` : ''}
      <h1 id="m-t" class="h1">${esc(titre)}</h1>
      <p class="lead">${esc(m.description_courte)}</p>
      ${p ? `<p class="mhero-price"><span>À partir de</span> ${prix(p)}</p>` : ''}
      <div class="btn-row">
        ${fins.length ? btn('#finitions', 'Voir les finitions', 'primary') : btn(wa(infoMsg), 'Demander la disponibilité', 'primary', ICON.wa, true)}
        ${fichesDetaillees.length ? btn('#caracteristiques', 'Caractéristiques techniques', 'ghost') : ''}
        ${brochures.length === 1 ? brochureBtn(brochures[0]) : ''}
      </div>
    </div>
    <div class="wrap-wide">${media(m.image_hero, { ratio: m.id === 'jetour-g700-top-fire' ? '3/2' : '16/9', eager: true, sizes: '(min-width: 1400px) 1400px, 100vw', cls: 'mhero-img' })}
      ${m.image_hero.finition ? `<p class="mhero-cap">Modèle présenté : ${esc(m.image_hero.finition)}${m.id === 'jetour-g700-top-fire' ? ' — visuel d’illustration' : ''}${S.brouillon && m.image_hero.a_confirmer ? ' <span class="chip chip-review">finition à confirmer</span>' : ''}</p>` : (fins.length && S.brouillon ? '<p class="mhero-cap">Modèle présenté : <span class="chip chip-review">finition à confirmer</span></p>' : '')}
    </div>
    <div class="wrap">${keyFacts}${batterie}</div>
  </section>
  ${highlights}
  ${spin}
  ${gallery}
  ${couleurs}
  ${trims}
  ${specifications}
  ${faq.html}
  ${blocGarantie()}
  ${blocShowroom()}
  <dialog class="lb" aria-label="Image agrandie"><button type="button" class="lb-x" aria-label="Fermer">×</button><img alt=""></dialog>`;

  const gamme = m.marque === 'SOUEAST' ? 'soueast.html' : 'jetour.html';
  const offres = fins.filter(f => f.prix_ttc && f.prix_approuve);
  const ld = ldScript(
    { '@type': 'Car', name: `${m.marque} ${m.nom}`, brand: { '@type': 'Brand', name: m.marque }, model: m.nom, url: `${S.domaine}/${file}`,
      description: m.description_courte, ...(m.image_partage || m.image_hero.src ? { image: `${S.domaine}/${String(m.image_partage || m.image_hero.src).replace(/^\//, '')}` } : {}),
      itemCondition: 'https://schema.org/NewCondition', ...(m.annee ? { modelDate: String(m.annee) } : {}),
      ...(offres.length ? { offers: offres.length === 1
        ? { '@type': 'Offer', name: m.nom.toLowerCase().endsWith(' ' + offres[0].libelle.toLowerCase()) ? titre : `${titre} ${offres[0].libelle}`, price: offres[0].prix_ttc, priceCurrency: 'XOF', url: `${S.domaine}/${file}`, seller: { '@id': `${S.domaine}/#dealer` } }
        : { '@type': 'AggregateOffer', lowPrice: Math.min(...offres.map(f => f.prix_ttc)), highPrice: Math.max(...offres.map(f => f.prix_ttc)), offerCount: offres.length, priceCurrency: 'XOF', url: `${S.domaine}/${file}`, seller: { '@id': `${S.domaine}/#dealer` } } } : {}) },
    dealerLD(),
    crumbs([['Accueil', ''], [m.marque, gamme], [`${m.marque} ${m.nom}`, file]]),
    faq.ld);
  return layout({ file, current: m.marque === 'SOUEAST' ? 'soueast.html' : 'jetour.html', title: seoTxt(m.seo_titre, m), description: seoTxt(m.seo_description, m), ogImage: m.image_partage || m.image_hero.src, body, jsonld: ld });
}

// ---------- écriture ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'static'), OUT, { recursive: true });
fs.rmSync(path.join(OUT, 'admin'), { recursive: true, force: true });
// Interface CMS (/admin) : incluse seulement pour le site hébergé (INCLUDE_ADMIN=1, défini dans netlify.toml), pas dans l’aperçu
if (process.env.INCLUDE_ADMIN === '1') {
  fs.cpSync(path.join(ROOT, 'admin'), path.join(OUT, 'admin'), { recursive: true });
  // Le fichier source reste compatible avec Netlify. Vercel configure uniquement sa copie générée.
  if (process.env.CMS_ORIGIN || process.env.VERCEL) {
    const { cmsOrigin } = await import('./lib/cms-oauth.mjs');
    const { origin, branch } = cmsOrigin();
    const configPath = path.join(OUT, 'admin/config.yml');
    const adminPath = path.join(OUT, 'admin/index.html');
    fs.writeFileSync(adminPath, fs.readFileSync(adminPath, 'utf8').replace('connexion GitHub via le fournisseur OAuth de Netlify (voir README)', 'connexion GitHub OAuth via Vercel (voir CMS-VERCEL.md)'));
    const config = fs.readFileSync(configPath, 'utf8');
    if (!config.includes('  branch: main') || !config.includes('  base_url: https://api.netlify.com')) {
      throw new Error('CMS source configuration changed unexpectedly');
    }
    fs.writeFileSync(configPath, config
      .replace('# Connexion des éditeurs avec un compte GitHub, via le fournisseur OAuth de Netlify\n# (Git Gateway est obsolète chez Netlify pour les nouveaux sites). Voir README.', '# Connexion des éditeurs via GitHub OAuth sur Vercel. Voir CMS-VERCEL.md.')
      .replace('  branch: main', '  branch: ' + branch)
      .replace('  base_url: https://api.netlify.com', '  base_url: ' + origin + '\n  auth_endpoint: api/auth'));
  }
}
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
// HarmonyOS Sans : déclarée seulement si les fichiers fournis sont présents dans static/assets/fonts
const fontDir = path.join(ROOT, 'static/assets/fonts');
const poids = { Regular: 400, Medium: 500, Bold: 700 };
const ff = Object.entries(poids).filter(([n]) => fs.existsSync(path.join(fontDir, `HarmonyOS_Sans_${n}.woff2`)))
  .map(([n, w]) => `@font-face{font-family:"HarmonyOS Sans";src:url("fonts/HarmonyOS_Sans_${n}.woff2") format("woff2");font-weight:${w};font-display:swap}`).join('\n');
fs.writeFileSync(path.join(OUT, 'assets/site.css'), fs.readFileSync(path.join(ROOT, 'src/site.css'), 'utf8').replace('/*FONTFACE*/', ff));
fs.copyFileSync(path.join(ROOT, 'src/site.js'), path.join(OUT, 'assets/site.js'));
const pages = { 'index.html': pageAccueil(), 'jetour.html': pageGamme(), 'soueast.html': pageSoueast(), 'apres-vente.html': pageApresVente(), 'showroom-contact.html': pageContact(), 'mentions-legales.html': pageLegal() };
for (const m of modeles) pages[slug(m)] = pageModele(m);
for (const [f, html] of Object.entries(pages)) fs.writeFileSync(path.join(OUT, f), html);
fs.writeFileSync(path.join(OUT, '404.html'), page404());
const today = new Date().toISOString().slice(0, 10);
// Sitemap avec images (Google Images) : plus grande variante de chaque image utilisée sur la page
const imagesDe = (html) => {
  const set = new Map();
  for (const [, src] of html.matchAll(/(?:src|srcset)="([^"]+)"/g))
    for (const part of src.split(',')) {
      const u = part.trim().split(/\s+/)[0];
      if (!/^assets\/images\/.+\.(webp|jpe?g|png)$/.test(u)) continue;
      const key = u.replace(/-(?:mobile-)?\d+\.(webp|jpe?g|png)$/, '');
      const w = +(u.match(/-(\d+)\.\w+$/) || [0, 0])[1];
      if (!set.has(key) || w > set.get(key).w) set.set(key, { u, w });
    }
  return [...set.values()].map(v => `<image:image><image:loc>${S.domaine}/${v.u}</image:loc></image:image>`).join('');
};
const urls = Object.entries(pages).map(([f, html]) => `<url><loc>${S.domaine}/${f === 'index.html' ? '' : f}</loc><lastmod>${today}</lastmod>${imagesDe(html)}</url>`).join('');
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${urls}</urlset>`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), (S.brouillon || process.env.VERCEL_ENV === 'preview') ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${S.domaine}/sitemap.xml\n`);
// Outil QA interne : uniquement sur la branche de migration protégée.
if (process.env.VERCEL_ENV === 'preview' && process.env.CMS_GIT_BRANCH === 'migration/vercel') {
  fs.copyFileSync(path.join(ROOT, 'tests/responsive-qa.html'), path.join(OUT, 'qa-responsive.html'));
}
console.log('Pages générées :', Object.keys(pages).join(', '));
