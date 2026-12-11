// JT GROUP — interactions légères
(() => {
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  if (btn && nav) {
    const set = (open) => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu'); };
    btn.addEventListener('click', () => set(!nav.classList.contains('open')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  }

  // Filtre galerie par finition
  const seg = document.querySelectorAll('.seg-b');
  seg.forEach((b) => b.addEventListener('click', () => {
    seg.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const f = b.dataset.filter;
    document.querySelectorAll('.gal-i').forEach((i) => { i.hidden = f !== 'all' && i.dataset.trim !== f; });
  }));

  // Promotions : affichées uniquement pendant leur période de validité
  const today = new Date(); today.setHours(0, 0, 0, 0);
  document.querySelectorAll('.promo[data-start][data-end]').forEach((p) => {
    const s = new Date(p.dataset.start), e = new Date(p.dataset.end);
    if (!isNaN(s) && !isNaN(e) && today >= s && today <= e) {
      p.hidden = false;
      p.previousElementSibling?.classList.add('is-struck');
    }
  });

  // Agrandissement des photos réelles
  const lb = document.querySelector('.lb');
  if (lb && typeof lb.showModal === 'function') {
    const img = lb.querySelector('img');
    document.querySelectorAll('.gal img.media').forEach((el) => el.addEventListener('click', () => {
      img.src = el.src; img.alt = el.alt; lb.showModal();
    }));
    lb.querySelector('.lb-x').addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }
})();

// Accueil — accordéon des modèles
(() => {
  const items = [...document.querySelectorAll('.acc-i')];
  if (!items.length) return;
  const openItem = (it) => items.forEach((x) => {
    const on = x === it;
    x.classList.toggle('is-open', on);
    x.querySelector('.acc-b').setAttribute('aria-expanded', String(on));
  });
  items.forEach((it) => {
    const b = it.querySelector('.acc-b');
    b.addEventListener('click', () => {
      openItem(it);
      if (matchMedia('(max-width: 899px)').matches) setTimeout(() => it.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 350);
    });
    let t;
    it.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover) and (min-width: 900px)').matches) t = setTimeout(() => openItem(it), 160); });
    it.addEventListener('mouseleave', () => clearTimeout(t));
  });
})();

/* Badge « Powered by Netlify » (offre gratuite) : remonter le bouton WhatsApp tant qu'il est affiché */
(() => {
  const sync = () => {
    const f = document.getElementById('nl-badge-frame');
    const r = f && f.getBoundingClientRect(); const on = !!r && r.height > 0 && getComputedStyle(f).display !== 'none' && getComputedStyle(f).visibility !== 'hidden';
    document.documentElement.classList.toggle('nl-badge', on);
  };
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
  addEventListener('load', sync);
})();

// Mesure des contacts (Google Analytics, uniquement si activé dans les réglages)
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || typeof window.gtag !== 'function') return;
  const h = a.getAttribute('href') || '';
  const page = location.pathname.replace(/^\/|\.html$/g, '') || 'accueil';
  let ev = null;
  if (h.includes('wa.me/')) ev = /essai/i.test(decodeURIComponent(h)) ? 'demande_essai_whatsapp' : 'clic_whatsapp';
  else if (h.startsWith('tel:')) ev = 'clic_telephone';
  else if (h.startsWith('mailto:')) ev = 'clic_email';
  else if (/\.pdf($|\?)/i.test(h)) ev = 'telechargement_brochure';
  else if (/google\.[a-z.]+\/maps/i.test(h)) ev = 'clic_itineraire';
  if (ev) window.gtag('event', ev, { page_modele: page, lien: h.slice(0, 100), transport_type: 'beacon' });
}, { capture: true });
