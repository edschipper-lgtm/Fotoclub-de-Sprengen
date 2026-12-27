const APP_VERSION = 'v1.2';

document.title = `Fotoclub De Sprengen ${APP_VERSION}`;
const badgeEl = document.getElementById('app-version-badge');
if (badgeEl) {
  badgeEl.textContent = APP_VERSION;
}

const logoImg = document.getElementById('header-logo-img');
const logoFallback = document.getElementById('header-logo-fallback');
if (logoImg) {
  logoImg.addEventListener('error', () => {
    logoImg.style.display = 'none';
    if (logoFallback) logoFallback.style.display = 'block';
  });
}

const PAGE_LABELS = {
  home: '🏠 Home',
  nieuws: '📰 Nieuws',
  activiteiten: '📅 Activiteiten',
  jaarprogramma: '🗓 Jaarprogramma',
  fotos: '📷 Foto’s',
  workshopfoto: '🎓 Workshops',
  expo: '🖼 EXPO',
  contact: '✉ Contact',
  leden: '🔒 Leden',
  month: '📷 Maandfoto’s',
  relay: '🔁 Estafettefoto’s',
  photomembers: '👥 Fotopagina’s van leden',
};

let siteData = null;

async function loadSiteContent() {
  if (siteData) return siteData;
  const res = await fetch('site-content.json', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`site-content.json kon niet worden geladen (${res.status})`);
  }
  siteData = await res.json();
  return siteData;
}

function getPageEntry(pages, key) {
  if (!pages) return null;
  const aliases = {
    home: ['home'],
    nieuws: ['nieuws', 'news'],
    activiteiten: ['activiteiten', 'events', 'activiteiten-1', 'activities'],
    jaarprogramma: ['jaarprogramma', 'program', 'programma'],
    fotos: ['fotos', 'gallery', 'foto-s'],
    workshopfoto: ['workshopfoto', 'workshops'],
    expo: ['expo'],
    contact: ['contact'],
    month: ['month', 'maandfoto'],
    relay: ['relay', 'estafette'],
    photomembers: ['photomembers', 'ledenfotos'],
  };
  const candidates = aliases[key] || [key];
  for (const c of candidates) {
    if (pages[c]) return pages[c];
  }
  return null;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderEntryContent(entry, key) {
  const blocks = Array.isArray(entry.blocks) ? entry.blocks : [];
  const images = Array.isArray(entry.images) ? entry.images : [];
  const links = Array.isArray(entry.links) ? entry.links : [];
  const groups = Array.isArray(entry.groups) ? entry.groups : [];

  const blocksHtml = blocks.length
    ? blocks.map((b) => `<p class="text-block">${escapeHtml(b)}</p>`).join('')
    : '';

  const linksHtml = links.length
    ? `<ul class="link-list">${links.map((l) => `<li><a href="${escapeHtml(l.href || '#')}" target="_blank" rel="noopener">${escapeHtml(l.text || l.href)}</a></li>`).join('')}</ul>`
    : '';

  let mediaHtml = '';
  if (groups.length) {
    mediaHtml = groups.map((g) => {
      const gBlocks = Array.isArray(g.blocks) ? g.blocks.map((b) => `<p class="text-block">${escapeHtml(b)}</p>`).join('') : '';
      const gImgs = Array.isArray(g.images) && g.images.length
        ? `<div class="img-grid">${g.images.map((src) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(g.title || key)}" loading="lazy" />`).join('')}</div>`
        : '';
      return `<h3 class="group-title">${escapeHtml(g.title || 'Foto’s')}</h3>${gBlocks}${gImgs}`;
    }).join('');
  } else if (images.length) {
    mediaHtml = `<div class="img-grid">${images.map((src) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(entry.title || key)}" loading="lazy" />`).join('')}</div>`;
  }

  return `${blocksHtml}${linksHtml}${mediaHtml || (!blocksHtml ? '<p class="text-block">Geen inhoud beschikbaar.</p>' : '')}`;
}

async function renderPage(key) {
  const root = document.getElementById('app-root');
  document.querySelectorAll('#main-nav .nav-btn').forEach((btn) => {
    const isPhotosSub = ['month', 'relay', 'photomembers'].includes(key);
    btn.classList.toggle('active', btn.dataset.page === key || (isPhotosSub && btn.dataset.page === 'fotos'));
  });

  if (key === 'leden') {
    root.innerHTML = `
      <div class="card">
        <div class="page-header">
          <h2 style="margin:0;">${PAGE_LABELS.leden}</h2>
          <button class="btn" id="btn-back-home">← Terug</button>
        </div>
        <p class="text-block">Voer het clubwachtwoord in of gebruik je bestaande Leden-module uit de vorige versie.</p>
      </div>
    `;
    document.getElementById('btn-back-home')?.addEventListener('click', () => renderPage('home'));
    return;
  }

  root.innerHTML = `<div class="card"><p class="text-block">Gegevens laden…</p></div>`;

  try {
    const data = await loadSiteContent();
    const pages = data.pages || {};
    const entry = getPageEntry(pages, key);

    let subNavHtml = '';
    if (key === 'fotos' || ['month', 'relay', 'photomembers'].includes(key)) {
      subNavHtml = `
        <div class="sub-nav">
          <button class="btn" data-sub="month">Maandfoto’s</button>
          <button class="btn" data-sub="workshopfoto">Foto’s uit workshops</button>
          <button class="btn" data-sub="relay">Estafettefoto’s</button>
          <button class="btn" data-sub="photomembers">Fotopagina’s van leden</button>
        </div>
      `;
    }

    if (!entry) {
      root.innerHTML = `
        <div class="card">
          <div class="page-header">
            <h2 style="margin:0;">${PAGE_LABELS[key] || escapeHtml(key)}</h2>
            <button class="btn" id="btn-back-home">← Terug</button>
          </div>
          ${subNavHtml}
          <p class="text-block">Voor <strong>${escapeHtml(key)}</strong> is nog geen inhoud gevonden in <code>site-content.json</code>.</p>
          <p class="meta-note">Beschikbare sleutels: ${escapeHtml(Object.keys(pages).join(', ') || 'geen')}</p>
        </div>
      `;
    } else {
      root.innerHTML = `
        <div class="card">
          <div class="page-header">
            <h2 style="margin:0;">${PAGE_LABELS[key] || escapeHtml(entry.title || key)}</h2>
            <button class="btn" id="btn-back-home">← Terug</button>
          </div>
          ${subNavHtml}
          ${renderEntryContent(entry, key)}
          <p class="meta-note">Versie ${APP_VERSION} · Laatste sync: ${escapeHtml(data.updated || 'onbekend')}</p>
        </div>
      `;
    }

    document.getElementById('btn-back-home')?.addEventListener('click', () => renderPage('home'));
    document.querySelectorAll('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => renderPage(btn.dataset.sub));
    });
  } catch (err) {
    root.innerHTML = `
      <div class="card">
        <h2 style="margin-top:0;">Fout bij laden</h2>
        <p class="text-block">${escapeHtml(err.message)}</p>
      </div>
    `;
  }
}

document.querySelectorAll('#main-nav .nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => renderPage(btn.dataset.page));
});

renderPage('home');
