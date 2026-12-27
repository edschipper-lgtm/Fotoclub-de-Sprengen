const APP_VERSION = 'v1.6';
const LEDEN_STORAGE_KEY = 'fotoclub_leden_logged_in_v16';
const DEFAULT_CLUB_PASSWORDS = ['desprengen', 'sprengen2026', 'heerde'];

// Vul hier de Google OAuth Client ID (Web client) en optioneel de doelmap-ID op Google Drive in:
const GOOGLE_OAUTH_CLIENT_ID = 'HIER_JOUW_GOOGLE_CLIENT_ID.apps.googleusercontent.com';
const GOOGLE_DRIVE_FOLDER_ID = 'HIER_JULLIE_MAANDFOTO_MAP_ID';
const GOOGLE_DRIVE_URL = GOOGLE_DRIVE_FOLDER_ID.startsWith('HIER_')
  ? 'https://drive.google.com/'
  : `https://drive.google.com/drive/folders/${GOOGLE_DRIVE_FOLDER_ID}`;

// Scopes passend bij de twee eerder verleende Google Drive-toegangen:
// - Ledeninlog: drive.readonly
// - Foto upload: drive.file
const GOOGLE_DRIVE_SCOPES = 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive.file';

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

const DUTCH_MONTHS = {
  januari: 0, februari: 1, maart: 2, april: 3, mei: 4, juni: 5,
  juli: 6, augustus: 7, september: 8, oktober: 9, november: 10, december: 11,
};

const DEFAULT_MEETINGS = [
  { date: '2026-09-15', type: 'clubavond', title: 'Clubavond', note: 'Afspraken vorige clubavond, lopende zaken, maandfoto’s bespreken.', location: 'De Heerd, Griftstraat 8, Heerde' },
  { date: '2026-09-29', type: 'mentoravond', title: 'Mentoravond (Theo Bijker)', note: '19:30–22:00 uur in de Lounge bij De Heerd.', location: 'Lounge bij De Heerd, Heerde' },
  { date: '2026-10-20', type: 'clubavond', title: 'Clubavond', note: 'Afspraken vorige clubavond, lopende zaken, maandfoto’s bespreken.', location: 'De Heerd, Griftstraat 8, Heerde' },
  { date: '2026-11-03', type: 'mentoravond', title: 'Mentoravond (Theo Bijker)', note: '19:30–22:00 uur in de Lounge bij De Heerd.', location: 'Lounge bij De Heerd, Heerde' },
  { date: '2026-11-17', type: 'clubavond', title: 'Clubavond', note: 'Afspraken vorige clubavond, lopende zaken, maandfoto’s bespreken.', location: 'De Heerd, Griftstraat 8, Heerde' },
  { date: '2026-12-15', type: 'clubavond', title: 'Clubavond', note: 'Afspraken vorige clubavond, lopende zaken, maandfoto’s bespreken.', location: 'De Heerd, Griftstraat 8, Heerde' },
  { date: '2027-01-12', type: 'mentoravond', title: 'Mentoravond (Theo Bijker)', note: '19:30–22:00 uur in de Lounge bij De Heerd.', location: 'Lounge bij De Heerd, Heerde' },
  { date: '2027-01-19', type: 'clubavond', title: 'Clubavond', note: 'Afspraken vorige clubavond, lopende zaken, maandfoto’s bespreken.', location: 'De Heerd, Griftstraat 8, Heerde' },
  { date: '2027-02-16', type: 'clubavond', title: 'Clubavond (Jaarvergadering)', note: 'Jaarverslag, jaarrekening en bestuursverkiezing.', location: 'De Heerd, Griftstraat 8, Heerde' },
  { date: '2027-03-02', type: 'mentoravond', title: 'Mentoravond (Theo Bijker)', note: '19:30–22:00 uur in de Lounge bij De Heerd.', location: 'Lounge bij De Heerd, Heerde' },
  { date: '2027-03-16', type: 'clubavond', title: 'Clubavond', note: 'Afspraken vorige clubavond, lopende zaken, maandfoto’s bespreken.', location: 'De Heerd, Griftstraat 8, Heerde' },
  { date: '2027-04-20', type: 'clubavond', title: 'Clubavond', note: 'Afspraken vorige clubavond, lopende zaken, maandfoto’s bespreken.', location: 'De Heerd, Griftstraat 8, Heerde' },
  { date: '2027-05-11', type: 'mentoravond', title: 'Mentoravond (Theo Bijker)', note: '19:30–22:00 uur in de Lounge bij De Heerd.', location: 'Lounge bij De Heerd, Heerde' },
  { date: '2027-05-18', type: 'clubavond', title: 'Laatste clubavond', note: 'Presentatie estafettefoto’s en afsluitend een drankje en hapje.', location: 'De Heerd, Griftstraat 8, Heerde' },
];

let siteData = null;
let googleAccessToken = null;
let preparedUploadBlob = null;
let preparedUploadFilename = '';

// --- Lightbox ---
let lightboxImages = [];
let lightboxIndex = 0;
const lightboxEl = document.getElementById('lightbox');
const lightboxImgEl = document.getElementById('lightbox-img');
const lightboxCounterEl = document.getElementById('lightbox-counter');

function openLightbox(images, index) {
  if (!images.length) return;
  lightboxImages = images;
  lightboxIndex = (index + images.length) % images.length;
  updateLightboxView();
  lightboxEl.classList.add('open');
}

function updateLightboxView() {
  const item = lightboxImages[lightboxIndex];
  lightboxImgEl.src = item.src;
  lightboxImgEl.alt = item.alt || '';
  lightboxCounterEl.textContent = `${lightboxIndex + 1} / ${lightboxImages.length}`;
}

function closeLightbox() {
  lightboxEl.classList.remove('open');
}

function stepLightbox(delta) {
  if (!lightboxImages.length) return;
  lightboxIndex = (lightboxIndex + delta + lightboxImages.length) % lightboxImages.length;
  updateLightboxView();
}

document.getElementById('lightbox-prev')?.addEventListener('click', () => stepLightbox(-1));
document.getElementById('lightbox-next')?.addEventListener('click', () => stepLightbox(1));
document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
lightboxEl?.addEventListener('click', (e) => {
  if (e.target === lightboxEl) closeLightbox();
});
document.addEventListener('keydown', (e) => {
  if (!lightboxEl.classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') stepLightbox(-1);
  if (e.key === 'ArrowRight') stepLightbox(1);
});

function bindLightboxToPageImages() {
  const imgs = Array.from(document.querySelectorAll('#app-root img'));
  const items = imgs.map((img) => ({ src: img.src, alt: img.alt || '' }));
  imgs.forEach((img, idx) => {
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', () => openLightbox(items, idx));
  });
}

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

function parseProgramMeetings(programEntry) {
  const blocks = programEntry && Array.isArray(programEntry.blocks) ? programEntry.blocks : [];
  if (!blocks.length) return DEFAULT_MEETINGS;

  const parsed = [];
  let mode = 'clubavond';
  const dateRe = /^(\d{1,2})\s+(januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december)\s+(20\d{2})$/i;

  for (const raw of blocks) {
    const line = String(raw).trim();
    const low = line.toLowerCase();
    if (low.includes('mentoravond')) {
      mode = 'mentoravond';
    } else if (low.includes('clubavonden')) {
      mode = 'clubavond';
    }
    const m = line.match(dateRe);
    if (m) {
      const day = String(parseInt(m[1], 10)).padStart(2, '0');
      const monthIdx = DUTCH_MONTHS[m[2].toLowerCase()];
      const month = String(monthIdx + 1).padStart(2, '0');
      const year = m[3];
      const iso = `${year}-${month}-${day}`;
      let title = mode === 'mentoravond' ? 'Mentoravond (Theo Bijker)' : 'Clubavond';
      let note = mode === 'mentoravond'
        ? '19:30–22:00 uur in de Lounge bij De Heerd.'
        : 'Afspraken vorige clubavond, lopende zaken, maandfoto’s bespreken.';
      let location = mode === 'mentoravond'
        ? 'Lounge bij De Heerd, Heerde'
        : 'De Heerd, Griftstraat 8, Heerde';

      if (iso === '2027-02-16') {
        title = 'Clubavond (Jaarvergadering)';
        note = 'Jaarverslag, jaarrekening en bestuursverkiezing.';
      } else if (iso === '2027-05-18') {
        title = 'Laatste clubavond';
        note = 'Presentatie estafettefoto’s en afsluitend een drankje en hapje.';
      }

      if (!parsed.some((p) => p.date === iso && p.type === mode)) {
        parsed.push({ date: iso, type: mode, title, note, location });
      }
    }
  }

  return parsed.length ? parsed.sort((a, b) => a.date.localeCompare(b.date)) : DEFAULT_MEETINGS;
}

function formatDutchDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('nl-NL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function isTuesdayClubavond(meeting) {
  const [y, m, d] = meeting.date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return meeting.type === 'clubavond' && dt.getDay() === 2;
}

function getSaturdayDeadline(meeting) {
  const [y, m, d] = meeting.date.split('-').map(Number);
  return new Date(y, m - 1, d - 3, 23, 59, 59);
}

function buildCountdownHtml(meeting) {
  if (!isTuesdayClubavond(meeting)) return '';
  const dl = getSaturdayDeadline(meeting);
  const now = new Date();
  const diffMs = dl.getTime() - now.getTime();
  const dlLabel = dl.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  if (diffMs <= 0) {
    return `<div class="countdown-pill">⏱ De maandfoto moest uiterlijk de zaterdag ervoor (${escapeHtml(dlLabel)} om 23:59 uur) ingeleverd zijn.</div>`;
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  return `<div class="countdown-pill" data-deadline="${dl.toISOString()}">⏱ Aftellen: nog ${days}d ${hours}u ${minutes}m — Maandfoto uiterlijk de zaterdag ervoor (${escapeHtml(dlLabel)}) om 23:59 uur inleveren.</div>`;
}

function downloadIcs(meeting) {
  const [y, m, d] = meeting.date.split('-');
  const start = `${y}${m}${d}T193000`;
  const end = `${y}${m}${d}T220000`;
  const uid = `${meeting.date}-${meeting.type}@fotoclubdesprengen.nl`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Fotoclub De Sprengen//Jaarprogramma v1.6//NL',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART;TZID=Europe/Amsterdam:${start}`,
    `DTEND;TZID=Europe/Amsterdam:${end}`,
    `SUMMARY:Fotoclub De Sprengen - ${meeting.title}`,
    `DESCRIPTION:${meeting.note}`,
    `LOCATION:${meeting.location}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fotoclub-de-sprengen-${meeting.date}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function renderMeetingCard(m, showCountdown = true) {
  const badgeClass = m.type === 'mentoravond' ? 'meeting-type mentor' : 'meeting-type';
  const badgeLabel = m.type === 'mentoravond' ? 'Mentoravond' : 'Clubavond';
  return `
    <div class="meeting-card">
      <div class="meeting-title-row">
        <span class="meeting-date">${escapeHtml(formatDutchDate(m.date))}</span>
        <span class="${badgeClass}">${badgeLabel}</span>
      </div>
      <div class="meeting-detail"><strong>${escapeHtml(m.title)}</strong> · ${escapeHtml(m.note)}</div>
      <div class="meeting-detail">📍 ${escapeHtml(m.location)} · 19:30–22:00 uur</div>
      ${showCountdown ? buildCountdownHtml(m) : ''}
      <div class="meeting-actions">
        <button type="button" class="btn btn-outline" data-ics-date="${m.date}" data-ics-type="${m.type}">📅 Zet in agenda</button>
      </div>
    </div>
  `;
}

function bindIcsButtons(meetings) {
  document.querySelectorAll('[data-ics-date]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = meetings.find((x) => x.date === btn.dataset.icsDate && x.type === btn.dataset.icsType);
      if (m) downloadIcs(m);
    });
  });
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

// --- Google Identity Services Token Client ---
let gisScriptLoading = null;
function ensureGisLoaded() {
  if (window.google && window.google.accounts && window.google.accounts.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptLoading) return gisScriptLoading;
  gisScriptLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Google Identity Services kon niet worden geladen.'));
    document.head.appendChild(s);
  });
  return gisScriptLoading;
}

function requestGoogleDriveToken() {
  return new Promise(async (resolve, reject) => {
    if (GOOGLE_OAUTH_CLIENT_ID.startsWith('HIER_')) {
      reject(new Error('Vul eerst GOOGLE_OAUTH_CLIENT_ID in bovenaan app.js.'));
      return;
    }
    try {
      await ensureGisLoaded();
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_OAUTH_CLIENT_ID,
        scope: GOOGLE_DRIVE_SCOPES,
        callback: (resp) => {
          if (resp && resp.access_token) {
            googleAccessToken = resp.access_token;
            resolve(resp.access_token);
          } else {
            reject(new Error(resp?.error || 'Google Drive-toegang geannuleerd.'));
          }
        },
      });
      tokenClient.requestAccessToken({ prompt: googleAccessToken ? '' : 'consent' });
    } catch (err) {
      reject(err);
    }
  });
}

async function listDriveFoldersAndPdfs(token) {
  const folderQuery = GOOGLE_DRIVE_FOLDER_ID.startsWith('HIER_')
    ? "mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    : `'${GOOGLE_DRIVE_FOLDER_ID}' in parents and trashed = false`;

  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(folderQuery)}&pageSize=30&fields=files(id,name,mimeType,webViewLink)&orderBy=folder,name`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Google Drive API fout (${res.status})`);
  }
  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

async function resizePhotoForUpload(file) {
  const maxSide = 1500;
  const maxBytes = 1024 * 1024;
  const bitmap = await createImageBitmap(file);
  let width = bitmap.width;
  let height = bitmap.height;

  if (width > maxSide || height > maxSide) {
    if (width >= height) {
      height = Math.round((height * maxSide) / width);
      width = maxSide;
    } else {
      width = Math.round((width * maxSide) / height);
      height = maxSide;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);

  let quality = 0.88;
  let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  while (blob && blob.size > maxBytes && quality > 0.45) {
    quality -= 0.08;
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  }
  return blob || file;
}

async function uploadPhotoToGoogleDrive(token, blob, filename, metadata) {
  const boundary = '-------FotoclubDeSprengenBoundary';
  const driveMeta = {
    name: filename,
    description: metadata,
  };
  if (!GOOGLE_DRIVE_FOLDER_ID.startsWith('HIER_')) {
    driveMeta.parents = [GOOGLE_DRIVE_FOLDER_ID];
  }

  const metaPart =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(driveMeta)}\r\n`;
  const fileHeader =
    `--${boundary}\r\n` +
    `Content-Type: ${blob.type || 'image/jpeg'}\r\n\r\n`;
  const endPart = `\r\n--${boundary}--\r\n`;

  const body = new Blob([metaPart, fileHeader, blob, endPart], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body,
  });
  if (!res.ok) {
    throw new Error(`Upload naar Google Drive mislukt (${res.status})`);
  }
  return res.json();
}

function renderLedenPage(root) {
  const isLoggedIn = localStorage.getItem(LEDEN_STORAGE_KEY) === 'true';

  if (!isLoggedIn) {
    root.innerHTML = `
      <div class="card">
        <div class="page-header">
          <h2 style="margin:0;">🔒 Inloggen voor clubleden</h2>
          <button class="btn" id="btn-back-home">← Terug</button>
        </div>
        <p class="text-block">Voer eerst het gezamenlijke clubwachtwoord in om toegang te krijgen tot de Google Drive-omgeving en foto-upload.</p>
        <form class="login-form" id="leden-login-form">
          <div class="login-row">
            <input type="password" class="login-input" id="leden-password" placeholder="Clubwachtwoord" required autocomplete="current-password" />
            <button type="submit" class="btn">Inloggen</button>
          </div>
          <label class="checkbox-label">
            <input type="checkbox" id="toggle-password-visibility" />
            Toon wachtwoord
          </label>
        </form>
        <div class="login-error" id="leden-login-error"></div>
      </div>
    `;

    document.getElementById('btn-back-home')?.addEventListener('click', () => renderPage('home'));
    document.getElementById('toggle-password-visibility')?.addEventListener('change', (e) => {
      const inp = document.getElementById('leden-password');
      if (inp) inp.type = e.target.checked ? 'text' : 'password';
    });
    document.getElementById('leden-login-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = (document.getElementById('leden-password')?.value || '').trim().toLowerCase();
      if (DEFAULT_CLUB_PASSWORDS.includes(val)) {
        localStorage.setItem(LEDEN_STORAGE_KEY, 'true');
        renderLedenPage(root);
      } else {
        document.getElementById('leden-login-error').textContent = 'Onjuist wachtwoord. Probeer het opnieuw.';
      }
    });
    return;
  }

  root.innerHTML = `
    <div class="card">
      <div class="page-header">
        <h2 style="margin:0;">🔓 Clubleden · Google Drive</h2>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-outline" id="btn-back-home">← Terug</button>
          <button class="btn" id="btn-logout">Uitloggen</button>
        </div>
      </div>

      <div class="maandfoto-info-card">
        <strong>Maandfoto</strong>
        <p class="text-block">Je foto wordt automatisch verkleind naar 1500 pixels aan de langszijde en verkleind tot maximaal 1MB.</p>
        <p class="text-block"><strong>Alle velden zijn verplicht *</strong></p>
      </div>

      <div class="meeting-actions" style="margin-top:12px;">
        <button type="button" class="btn" id="btn-maandfoto-insturen">📷 Maandfoto insturen</button>
        <button type="button" class="btn btn-outline" id="btn-connect-drive">🔗 Verbind Google Drive (mappen &amp; pdf’s)</button>
        <a href="${escapeHtml(GOOGLE_DRIVE_URL)}" target="_blank" rel="noopener" class="btn btn-outline">📁 Open Drive in nieuw tabblad</a>
      </div>

      <div id="drive-status"></div>
      <div id="drive-items"></div>

      <div class="upload-panel" id="upload-panel">
        <h3 style="margin-top:0;">📷 Maandfoto uploaden naar Google Drive</h3>
        <form id="maandfoto-upload-form">
          <div class="form-grid">
            <div class="form-field">
              <label for="mf-naam">Naam lid *</label>
              <input type="text" id="mf-naam" class="form-input" required placeholder="Bijv. Jan Jansen" />
            </div>
            <div class="form-field">
              <label for="mf-titel">Titel foto *</label>
              <input type="text" id="mf-titel" class="form-input" required placeholder="Bijv. Mist boven de Sprengen" />
            </div>
          </div>
          <div class="form-field" style="margin-top:10px;">
            <label for="mf-bestand">Selecteer foto *</label>
            <input type="file" id="mf-bestand" class="form-input" accept="image/jpeg,image/png,image/webp" required />
          </div>
          <div class="upload-preview-wrap" id="upload-preview-wrap">
            <img id="upload-preview-img" class="upload-preview-img" alt="Voorbeeld maandfoto" />
            <div class="meta-note" id="upload-preview-meta"></div>
          </div>
          <div class="meeting-actions" style="margin-top:14px;">
            <button type="submit" class="btn" id="btn-submit-upload">⬆️ Upload naar Google Drive</button>
          </div>
        </form>
        <div id="upload-status"></div>
      </div>

      <h3 style="margin-top:24px;">📁 Clubleden</h3>
      <div class="folder-list">
        <div class="folder-item">📁 Clubavond</div>
        <div class="folder-item">📁 Opdrachten maandfoto</div>
      </div>
    </div>
  `;

  document.getElementById('btn-back-home')?.addEventListener('click', () => renderPage('home'));
  document.getElementById('btn-logout')?.addEventListener('click', () => {
    localStorage.removeItem(LEDEN_STORAGE_KEY);
    googleAccessToken = null;
    renderLedenPage(root);
  });

  document.getElementById('btn-maandfoto-insturen')?.addEventListener('click', () => {
    document.getElementById('upload-panel')?.classList.toggle('open');
  });

  document.getElementById('btn-connect-drive')?.addEventListener('click', async () => {
    const statusEl = document.getElementById('drive-status');
    const itemsEl = document.getElementById('drive-items');
    statusEl.innerHTML = '<div class="status-box warn">Bezig met verbinden met Google Drive…</div>';
    try {
      const token = await requestGoogleDriveToken();
      const files = await listDriveFoldersAndPdfs(token);
      statusEl.innerHTML = '<div class="status-box ok">Verbonden met Google Drive.</div>';
      if (!files.length) {
        itemsEl.innerHTML = '<p class="meta-note">Geen mappen of bestanden gevonden in de geselecteerde map.</p>';
      } else {
        itemsEl.innerHTML = `
          <ul class="drive-file-list">
            ${files.map((f) => {
              const icon = f.mimeType === 'application/vnd.google-apps.folder' ? '📁' : '📄';
              const link = f.webViewLink ? `<a href="${escapeHtml(f.webViewLink)}" target="_blank" rel="noopener">${escapeHtml(f.name)}</a>` : escapeHtml(f.name);
              return `<li>${icon} ${link}</li>`;
            }).join('')}
          </ul>
        `;
      }
    } catch (err) {
      statusEl.innerHTML = `<div class="status-box warn">${escapeHtml(err.message)}</div>`;
    }
  });

  document.getElementById('mf-bestand')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    const previewWrap = document.getElementById('upload-preview-wrap');
    const previewImg = document.getElementById('upload-preview-img');
    const previewMeta = document.getElementById('upload-preview-meta');
    if (!file) {
      preparedUploadBlob = null;
      previewWrap.classList.remove('visible');
      return;
    }
    try {
      preparedUploadBlob = await resizePhotoForUpload(file);
      const safeName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
      preparedUploadFilename = safeName;
      previewImg.src = URL.createObjectURL(preparedUploadBlob);
      const kb = Math.round(preparedUploadBlob.size / 1024);
      previewMeta.textContent = `Klaar voor upload: ${safeName} (${kb} KB, max 1500px / 1MB)`;
      previewWrap.classList.add('visible');
    } catch (err) {
      preparedUploadBlob = file;
      preparedUploadFilename = file.name;
      previewImg.src = URL.createObjectURL(file);
      previewMeta.textContent = `Origineel bestand geselecteerd: ${file.name}`;
      previewWrap.classList.add('visible');
    }
  });

  document.getElementById('maandfoto-upload-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const uploadStatus = document.getElementById('upload-status');
    const naam = (document.getElementById('mf-naam')?.value || '').trim();
    const titel = (document.getElementById('mf-titel')?.value || '').trim();
    if (!preparedUploadBlob) {
      uploadStatus.innerHTML = '<div class="status-box warn">Kies eerst een foto.</div>';
      return;
    }
    uploadStatus.innerHTML = '<div class="status-box warn">Foto uploaden naar Google Drive…</div>';
    try {
      const token = googleAccessToken || await requestGoogleDriveToken();
      const slugNaam = naam.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lid';
      const slugTitel = titel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'maandfoto';
      const finalName = `maandfoto-${slugNaam}-${slugTitel}.jpg`;
      const result = await uploadPhotoToGoogleDrive(token, preparedUploadBlob, finalName, `Lid: ${naam} | Titel: ${titel}`);
      const linkHtml = result.webViewLink
        ? ` <a href="${escapeHtml(result.webViewLink)}" target="_blank" rel="noopener">Bekijk in Drive</a>`
        : '';
      uploadStatus.innerHTML = `<div class="status-box ok">Geüpload als ${escapeHtml(result.name || finalName)}.${linkHtml}</div>`;
    } catch (err) {
      uploadStatus.innerHTML = `<div class="status-box warn">${escapeHtml(err.message)}</div>`;
    }
  });
}

async function renderPage(key) {
  const root = document.getElementById('app-root');
  document.querySelectorAll('#main-nav .nav-btn').forEach((btn) => {
    const isPhotosSub = ['month', 'relay', 'photomembers'].includes(key);
    btn.classList.toggle('active', btn.dataset.page === key || (isPhotosSub && btn.dataset.page === 'fotos'));
  });

  if (key === 'leden') {
    renderLedenPage(root);
    return;
  }

  root.innerHTML = `<div class="card"><p class="text-block">Gegevens laden…</p></div>`;

  try {
    const data = await loadSiteContent();
    const pages = data.pages || {};
    const programEntry = getPageEntry(pages, 'jaarprogramma');
    const meetings = parseProgramMeetings(programEntry);

    if (key === 'home') {
      const todayIso = new Date().toISOString().slice(0, 10);
      const upcoming = meetings.filter((m) => m.date >= todayIso).slice(0, 2);
      const homeEntry = getPageEntry(pages, 'home');
      root.innerHTML = `
        <div class="card">
          <h2 style="margin-top:0;">📅 Eerstkomende 2 bijeenkomsten</h2>
          <div class="upcoming-stack">
            ${upcoming.length ? upcoming.map((m) => renderMeetingCard(m, true)).join('') : '<p class="text-block">Geen komende bijeenkomsten gevonden.</p>'}
          </div>
        </div>
        <div class="card">
          <h2 style="margin-top:0;">${PAGE_LABELS.home}</h2>
          ${homeEntry ? renderEntryContent(homeEntry, 'home') : '<p class="text-block">Welkom bij Fotoclub De Sprengen.</p>'}
          <p class="meta-note">Versie ${APP_VERSION} · Laatste sync: ${escapeHtml(data.updated || 'onbekend')}</p>
        </div>
      `;
      bindIcsButtons(meetings);
      bindLightboxToPageImages();
      return;
    }

    if (key === 'jaarprogramma') {
      const byYear = {};
      for (const m of meetings) {
        const y = m.date.slice(0, 4);
        if (!byYear[y]) byYear[y] = [];
        byYear[y].push(m);
      }
      const years = Object.keys(byYear).sort();
      const columnsHtml = years.map((y) => `
        <div class="year-column">
          <h3>${escapeHtml(y)}</h3>
          ${byYear[y].map((m) => renderMeetingCard(m, false)).join('')}
        </div>
      `).join('');

      root.innerHTML = `
        <div class="card">
          <div class="page-header">
            <h2 style="margin:0;">${PAGE_LABELS.jaarprogramma}</h2>
            <button class="btn" id="btn-back-home">← Terug</button>
          </div>
          <p class="text-block">Overzicht per jaar met agendaknop per bijeenkomst.</p>
          <div class="program-grid">
            ${columnsHtml}
          </div>
          <p class="meta-note">Versie ${APP_VERSION} · Laatste sync: ${escapeHtml(data.updated || 'onbekend')}</p>
        </div>
      `;
      document.getElementById('btn-back-home')?.addEventListener('click', () => renderPage('home'));
      bindIcsButtons(meetings);
      bindLightboxToPageImages();
      return;
    }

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
    bindLightboxToPageImages();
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
