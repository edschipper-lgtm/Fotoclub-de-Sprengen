const APP_VERSION = 'v1.1';

document.title = `Fotoclub De Sprengen ${APP_VERSION}`;
const badgeEl = document.getElementById('app-version-badge');
if (badgeEl) {
  badgeEl.textContent = APP_VERSION;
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
  // Directe match + veilige fallbacks voor oude/nieuwe sleutelnamen in site-content.json
  const aliases = {
    nieuws: ['nieuws', 'news'],
    activiteiten: ['activiteiten', 'activiteiten-1', 'activities'],
    jaarprogramma: ['jaarprogramma', 'programma'],
    fotos: ['fotos', 'foto-s'],
    workshopfoto: ['workshopfoto', 'workshops'],
    expo: ['expo'],
    contact: ['contact'],
    home: ['home'],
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

async function renderPage(key) {
  const root = document.getElementById('app-root');
  document.querySelectorAll('#main-nav .nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.page === key);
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

    if (!entry) {
      root.innerHTML = `
        <div class="card">
          <div class="page-header">
            <h2 style="margin:0;">${PAGE_LABELS[key] || escapeHtml(key)}</h2>
            <button class="btn" id="btn-back-home">← Terug</button>
          </div>
          <p class="text-block">Voor <strong>${escapeHtml(key)}</strong> is nog geen inhoud gevonden in <code>site-content.json</code>.</p>
          <p class="meta-note">Beschikbare sleutels: ${escapeHtml(Object.keys(pages).join(', ') || 'geen')}</p>
        </div>
      `;
      document.getElementById('btn-back-home')?.addEventListener('click', () => renderPage('home'));
      return;
    }

    const blocks = Array.isArray(entry.blocks) ? entry.blocks : [];
    const images = Array.isArray(entry.images) ? entry.images : [];
    const links = Array.isArray(entry.links) ? entry.links : [];

    const blocksHtml = blocks.length
      ? blocks.map((b) => `<p class="text-block">${escapeHtml(b)}</p>`).join('')
      : '<p class="text-block">Nog geen tekstregels beschikbaar.</p>';

    const imagesHtml = images.length
      ? `<div class="img-grid">${images.map((src) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(entry.title || key)}" loading="lazy" />`).join('')}</div>`
      : '';

    const linksHtml = links.length
      ? `<ul class="link-list">${links.map((l) => `<li><a href="${escapeHtml(l.href || '#')}" target="_blank" rel="noopener">${escapeHtml(l.text || l.href)}</a></li>`).join('')}</ul>`
      : '';

    root.innerHTML = `
      <div class="card">
        <div class="page-header">
          <h2 style="margin:0;">${PAGE_LABELS[key] || escapeHtml(entry.title || key)}</h2>
          <button class="btn" id="btn-back-home">← Terug</button>
        </div>
        ${blocksHtml}
        ${linksHtml}
        ${imagesHtml}
        <p class="meta-note">Versie ${APP_VERSION} · Laatste sync: ${escapeHtml(data.updated || 'onbekend')}</p>
      </div>
    `;
    document.getElementById('btn-back-home')?.addEventListener('click', () => renderPage('home'));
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

renderPage('nieuws');
