// LRNify Eliquiz — musikkquiz på Firebase Realtime Database, uten romkode.
//
// Forsiden lar deg velge rolle:
//   #/skjerm  PC/TV: det alle ser, og stedet lyden kommer fra (Spotify)
//   #/vert    mobil: styrer spillet og retter svar
//   #/play    mobil: spillerne (QR-koden går rett hit)
//
// Fasit (quiz-data-host.js) lastes bare av skjerm og vert, aldri av spillerne.
//
// SPILLPLASSER: databasereglene lar bare eieren slette et spill de første 12
// timene. For at en ny vert alltid skal få en fersk lobby uten regelendringer,
// finnes det flere faste plasser. Nyeste spill (createdAt) er det som gjelder.

const app = document.querySelector('#app');
const SLOTS = ['GAME', 'GAME1', 'GAME2', 'GAME3', 'GAME4', 'GAME5', 'GAME6', 'GAME7'];
const MAX_AGE_MS = 12 * 60 * 60 * 1000; // samme grense som i databasereglene
const ROUNDS = 16;
const FINALE_MS = 5 * 60 * 1000;

// ── Lagikoner — 24 illustrerte sommerfugler (icons/*.webp, beskåret og
// komprimert til 192×192 fra de originale bildene i icons-source/) ──
const ICONS = [
  { id: '01', file: 'icons/01-rounded-gold-coral.webp' },
  { id: '02', file: 'icons/02-long-wings-purple-turquoise.webp' },
  { id: '03', file: 'icons/03-angular-teal-gold.webp' },
  { id: '04', file: 'icons/04-heart-wings-pink-coral.webp' },
  { id: '05', file: 'icons/05-narrow-blue-cream.webp' },
  { id: '06', file: 'icons/06-broad-lower-wings-purple-gold.webp' },
  { id: '07', file: 'icons/07-scalloped-turquoise-pink.webp' },
  { id: '08', file: 'icons/08-slim-coral-charcoal.webp' },
  { id: '09', file: 'icons/09-geometric-teal-coral.webp' },
  { id: '10', file: 'icons/10-soft-oval-purple-gold.webp' },
  { id: '11', file: 'icons/11-asymmetric-turquoise-cream.webp' },
  { id: '12', file: 'icons/12-pointed-pink-gold.webp' },
  { id: '13', file: 'icons/13-compact-bluegreen-coral.webp' },
  { id: '14', file: 'icons/14-airy-purple-teal.webp' },
  { id: '15', file: 'icons/15-bold-outline-gold-turquoise.webp' },
  { id: '16', file: 'icons/16-sweeping-coral-purple.webp' },
  { id: '17', file: 'icons/17-heavy-metal.webp' },
  { id: '18', file: 'icons/18-pixel.webp' },
  { id: '19', file: 'icons/19-goat.webp' },
  { id: '20', file: 'icons/20-candy.webp' },
  { id: '21', file: 'icons/21-origami.webp' },
  { id: '22', file: 'icons/22-stained-glass.webp' },
  { id: '23', file: 'icons/23-art-deco.webp' },
  { id: '24', file: 'icons/24-neon.webp' },
];
function iconImg(iconId, size = 44) {
  const theme = ICONS.find(i => i.id === iconId) || ICONS[0];
  return `<img class="icon-img" src="${theme.file}" width="${size}" height="${size}" alt="" loading="lazy">`;
}

// ── Flagrende sommerfugler i bakgrunnen — rent dekorativt, aldri i veien
// for innhold (pointer-events:none, lav opasitet). Monteres én gang og
// lever utenfor #app, så den overlever alle re-render.
let bgButterfliesMounted = false;
function mountAmbientButterflies(count = 9) {
  if (bgButterfliesMounted) return;
  bgButterfliesMounted = true;
  const layer = document.createElement('div');
  layer.id = 'bgButterflies';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) {
    const ic = ICONS[Math.floor(Math.random() * ICONS.length)];
    const size = Math.round(26 + Math.random() * 38);
    const img = document.createElement('img');
    img.src = ic.file;
    img.width = size; img.height = size;
    img.alt = '';
    img.style.left = (Math.random() * 92) + '%';
    img.style.top = (Math.random() * 90) + '%';
    img.style.opacity = (0.14 + Math.random() * 0.18).toFixed(2);
    img.style.animationDelay = (Math.random() * 5).toFixed(2) + 's';
    img.style.animationDuration = (6 + Math.random() * 5).toFixed(2) + 's';
    layer.appendChild(img);
  }
  document.body.appendChild(layer);
}

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBdbRSnz-02Cq2BITAcKY_mvWI5D91BYBM',
  authDomain: 'poll-c6bd2.firebaseapp.com',
  databaseURL: 'https://poll-c6bd2-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'poll-c6bd2',
  storageBucket: 'poll-c6bd2.firebasestorage.app',
  messagingSenderId: '541647069675',
  appId: '1:541647069675:web:d8ee426e242e7757dbf9ae',
};
const FIREBASE_KILDE = 'https://www.gstatic.com/firebasejs/10.12.2/';
let FB = null, fbDb = null, fbLoadingP = null;
function loadFirebase() {
  if (FB) return Promise.resolve(FB);
  if (!fbLoadingP) {
    fbLoadingP = Promise.all([
      import(FIREBASE_KILDE + 'firebase-app.js'),
      import(FIREBASE_KILDE + 'firebase-database.js'),
      import(FIREBASE_KILDE + 'firebase-auth.js'),
    ]).then(([a, d, g]) => {
      const fapp = a.initializeApp(FIREBASE_CONFIG);
      fbDb = d.getDatabase(fapp);
      const auth = g.getAuth(fapp);
      FB = {
        ref: d.ref, set: d.set, update: d.update, get: d.get, onValue: d.onValue,
        remove: d.remove, serverTimestamp: d.serverTimestamp,
        auth, signInAnonymously: g.signInAnonymously,
      };
      return FB;
    }).catch(e => { fbLoadingP = null; throw e; });
  }
  return fbLoadingP;
}
const R = path => FB.ref(fbDb, path);

let uid = null, authP = null;
function ensureAuth() {
  if (uid) return Promise.resolve(uid);
  if (!authP) {
    authP = loadFirebase().then(() => FB.signInAnonymously(FB.auth)).then(c => uid = c.user.uid)
      .catch(e => { authP = null; throw e; });
  }
  return authP;
}

function esc(s = '') { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c])); }

// ── QR-kode for å bli med (lastes kun ved behov, ingen server) ──────────
let qrLoadP = null;
function loadQr() {
  if (window.QRCode) return Promise.resolve();
  if (!qrLoadP) {
    qrLoadP = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Klarte ikke å laste QR-biblioteket.'));
      document.head.appendChild(s);
    }).catch(e => { qrLoadP = null; throw e; });
  }
  return qrLoadP;
}
function joinUrl() { return `${location.origin}${location.pathname}#/play`; }
async function renderQrInto(elId, url, size = 200) {
  try {
    await loadQr();
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = '';
    new window.QRCode(el, { text: url, width: size, height: size, colorDark: '#181818', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
  } catch (e) { /* koden i tekst er nok til å bli med selv om QR-biblioteket ikke lastet */ }
}

// ── Offentlig, avledet spillestand (ingen fasit her — kun det som er publisert) ──
function musicScoreFor(g, teamUid) {
  let s = 0;
  for (const r of Object.values(g.results || {})) s += (r.perTeam && r.perTeam[teamUid] && r.perTeam[teamUid].points) || 0;
  return s;
}
function timelineScoreFor(g, teamUid) { return (g.finalResults && g.finalResults[teamUid] && g.finalResults[teamUid].correct) || 0; }
function totalFor(g, teamUid) { return musicScoreFor(g, teamUid) + timelineScoreFor(g, teamUid); }
function leaders(g, final = false) {
  const arr = Object.entries(g.teams || {}).map(([teamUid, t]) => ({ uid: teamUid, ...t }));
  arr.sort((a, b) => {
    const sa = final ? totalFor(g, a.uid) : musicScoreFor(g, a.uid);
    const sb = final ? totalFor(g, b.uid) : musicScoreFor(g, b.uid);
    if (sb !== sa) return sb - sa;
    return (a.name || '').localeCompare(b.name || '');
  });
  return arr;
}
// Sangkort til tidslinje-ekstraoppgaven: hentes fra det som allerede er
// avslørt under musikkrunden (results/{runde}.songId/artist/title) — aldri
// fra en egen "fasit"-fil, og aldri årstall før laget selv plasserer dem.
function revealedSongCards(g) {
  return Object.values(g.results || {})
    .filter(r => r && r.songId)
    .map(r => ({ id: r.songId, title: r.title, artist: r.artist })); // i rekkefølgen de ble spilt; id-ene følger årstallene og ville avslørt fasit
}
// Noen sanger kan mangle tittel eller artist i fasit-dataene — vis alltid
// noe lesbart i stedet for en tom linje.
function songCardBody(s) {
  const main = s.title || s.artist || `Sang ${s.id}`;
  const sub = (s.title && s.artist) ? `<div class="small">${esc(s.artist)}</div>` : '';
  return `<div class="song-title">${esc(main)}</div>${sub}`;
}
// ══════════════════════════════════ TILSTAND ══════════════════════════════════

const slotPath = slot => 'eliquiz/' + slot;
const store = { games: {}, loaded: null, offset: 0 };
const serverNow = () => Date.now() + store.offset;
let quiz = null; // fasit-modulen, kun for vert og skjerm

// Spillet som gjelder nå: nyeste gyldige spill yngre enn 12 timer, ellers null.
function cur() {
  let best = null;
  for (const slot of SLOTS) {
    const g = store.games[slot];
    if (!g || !g.owner || typeof g.createdAt !== 'number') continue;
    if (serverNow() - g.createdAt > MAX_AGE_MS) continue;
    if (!best || g.createdAt > best.g.createdAt) best = { slot, g };
  }
  return best;
}
const curRef = (sub = '') => R(slotPath(cur().slot) + (sub ? '/' + sub : ''));

function connect() {
  if (!store.loaded) {
    store.loaded = ensureAuth().then(() => new Promise((resolve, reject) => {
      FB.onValue(R('.info/serverTimeOffset'), s => { store.offset = s.val() || 0; });
      let everConnected = false;
      FB.onValue(R('.info/connected'), s => {
        if (s.val()) everConnected = true;
        document.body.classList.toggle('offline', everConnected && !s.val());
      });
      const waiting = new Set(SLOTS);
      for (const slot of SLOTS) {
        FB.onValue(R(slotPath(slot)), snap => {
          store.games[slot] = snap.val();
          waiting.delete(slot);
          if (!waiting.size) { resolve(); draw(); }
        }, reject);
      }
    })).catch(e => { store.loaded = null; throw e; });
  }
  return store.loaded;
}

// Sletter alt gammelt og åpner en tom lobby.
async function newLobby() {
  const usable = [];
  const c = cur();
  if (c && c.g.owner === uid) usable.push(c.slot);
  const mine = SLOTS.filter(s => store.games[s] && store.games[s].owner === uid);
  const empty = SLOTS.filter(s => !store.games[s]);
  const old = SLOTS.filter(s => store.games[s] && serverNow() - store.games[s].createdAt > MAX_AGE_MS);
  for (const s of [...mine, ...empty, ...old]) if (!usable.includes(s)) usable.push(s);
  let target = null;
  for (const slot of usable) {
    try {
      await FB.set(R(slotPath(slot)), {
        owner: uid, createdAt: FB.serverTimestamp(), phase: 'lobby', currentRound: 0, roundStatus: 'ready', podiumStep: 0,
      });
      target = slot;
      break;
    } catch (e) { /* plassen var opptatt, prøv neste */ }
  }
  if (!target) throw new Error('Fikk ikke åpnet en ny lobby. Sjekk nettet og prøv igjen.');
  for (const slot of [...mine, ...old]) {
    if (slot !== target) FB.remove(R(slotPath(slot))).catch(() => {});
  }
  overrides = {};
}

// ══════════════════════════════════ TEGNING ══════════════════════════════════
// paint() rører bare siden når innholdet faktisk er endret. Derfor beholder
// skrivefelt tekst og fokus når andre lag svarer. Knappehandlere må alltid
// lese tilstanden med cur(), aldri fra spillet de ble tegnet med.

let lastHtml = null;
function paint(html, after) {
  if (html === lastHtml) return false;
  lastHtml = html;
  app.innerHTML = html;
  if (after) after();
  return true;
}
const $ = sel => document.querySelector(sel);
const $$ = sel => document.querySelectorAll(sel);
function top(title = 'MUSIKKQUIZ', tag = '') {
  return `<div class="topbar"><div class="brand">${iconImg('01', 34)} ${title}</div>${tag ? `<div class="pill">${tag}</div>` : ''}</div>`;
}
function shell(inner, { title, tag, cls = '' } = {}) {
  return `<main class="shell ${cls}">${top(title, tag)}${inner}<p class="switch-role"><a href="#/">Bytt rolle</a></p></main>`;
}
const messageCard = (h, p = '') => `<section class="card hero"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</section>`;

// ── Nedtelling ──
function countdownHTML() { return '<div class="countdown"><div class="countdown-track"><div class="countdown-fill" data-clip-fill></div></div><div class="countdown-label" data-clip-label></div></div>'; }
function tick() {
  const c = cur();
  const pb = c && c.g.playback;
  const left = pb ? Math.max(0, Math.min(pb.durationMs, pb.startedAt + pb.durationMs - serverNow())) : 0;
  $$('[data-clip-fill]').forEach(el => { el.style.width = (pb ? left / pb.durationMs * 100 : 0) + '%'; });
  $$('[data-clip-label]').forEach(el => { el.textContent = left > 0 ? Math.ceil(left / 1000) + ' s' : 'Skriv ferdig svaret!'; });
  const finaleLeft = c ? finaleRemaining(c.g) : FINALE_MS;
  $$('[data-finale]').forEach(el => {
    const sec = Math.ceil(finaleLeft / 1000);
    el.textContent = finaleLeft > 0 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : 'Tiden er ute!';
  });
  if (role === 'play' && c && c.g.phase === 'timeline' && finaleLeft <= 0) draw(); // lås tidslinjen
}
function finaleRemaining(g) { return g.finaleDeadline ? Math.max(0, g.finaleDeadline - serverNow()) : FINALE_MS; }

// ── Hold skjermen våken (best effort) ──
let wakeLock = null;
async function keepAwake() {
  if (!role || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
  try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* ikke støttet eller strømsparing */ }
}
document.addEventListener('visibilitychange', keepAwake);

function leaderboardHTML(g, final) {
  return `<div class="leaderboard">${leaders(g, final).map((t, i) => `<div class="leader" data-uid="${t.uid}"><div class="rank">${i + 1}</div><div class="leader-icon">${iconImg(t.icon, 40)}</div><div><b>${esc(t.name)}</b></div><div class="score">${final ? totalFor(g, t.uid) : musicScoreFor(g, t.uid)}</div></div>`).join('')}</div>`;
}
const teamList = g => Object.entries(g.teams || {}).map(([id, t]) => ({ uid: id, ...t }));
function answerOf(g, teamUid, round) { return (g.answers && g.answers[teamUid] && g.answers[teamUid][round]) || { artist: '', title: '' }; }
function hasAnswered(g, teamUid) { const a = answerOf(g, teamUid, g.currentRound || 0); return !!(a.artist || a.title); }

// ══════════════════════════════════ FORSIDE ══════════════════════════════════

let homeMode = 'choose'; // choose | confirm | busy
let homeError = '';
function drawHome() {
  if (homeMode === 'busy') { paint(shell(messageCard('Åpner lobbyen…'))); return; }
  const c = cur();
  if (homeMode === 'confirm' && c) {
    const where = c.g.phase === 'timeline' ? 'ekstraoppgaven' : `sang ${(c.g.currentRound || 0) + 1} av ${ROUNDS}`;
    paint(shell(`<section class="card hero"><h1>Et spill er i gang</h1><p>Det er på ${where}.</p><div class="role-list">${c.g.owner === uid ? '<button class="btn primary btn-big" id="resume">Fortsett spillet</button>' : ''}<button class="btn danger btn-big" id="wipe">Slett og start ny lobby</button><button class="btn" id="back">Tilbake</button></div></section>`), () => {
      if ($('#resume')) $('#resume').onclick = () => { homeMode = 'choose'; location.hash = '#/vert'; };
      $('#wipe').onclick = openLobby;
      $('#back').onclick = () => { homeMode = 'choose'; draw(); };
    });
    return;
  }
  const btn = (id, emoji, title, text) => `<button class="role-btn" id="${id}"><span class="role-emoji">${emoji}</span><span><b>${title}</b><span class="small">${text}</span></span></button>`;
  paint(shell(`<section class="card hero"><h1>Hvem er du?</h1><div class="role-list">${btn('goPlay', '🎤', 'Spiller', 'Svar på mobilen din')}${btn('goScreen', '📺', 'Skjerm', 'PC-en eller TV-en alle ser på')}${btn('goHost', '🎛️', 'Vert', 'Starter en ny lobby og styrer spillet')}</div>${homeError ? `<p class="notice">${esc(homeError)}</p>` : ''}</section>`).replace(/<p class="switch-role">.*?<\/p>/, ''), () => {
    $('#goPlay').onclick = () => { location.hash = '#/play'; };
    $('#goScreen').onclick = () => { location.hash = '#/skjerm'; };
    $('#goHost').onclick = async () => {
      homeMode = 'busy'; homeError = ''; draw();
      try { await connect(); } catch (e) { homeMode = 'choose'; homeError = 'Klarte ikke å koble til. Sjekk nettet og prøv igjen.'; draw(); return; }
      const now = cur();
      if (now && (now.g.phase === 'music' || now.g.phase === 'timeline')) { homeMode = 'confirm'; draw(); return; }
      openLobby();
    };
  });
}
async function openLobby() {
  homeMode = 'busy'; draw();
  try { await newLobby(); homeMode = 'choose'; homeError = ''; location.hash = '#/vert'; }
  catch (e) { homeMode = 'choose'; homeError = e.message; draw(); }
}

// ══════════════════════════════════ SPILLER ══════════════════════════════════

const LS_TEAM = 'eliquiz_team';
function savedTeam() { try { return JSON.parse(localStorage.getItem(LS_TEAM)) || {}; } catch (e) { return {}; } }
const joinIcon = ICONS[Math.floor(Math.random() * ICONS.length)].id; // så ikke alle får den samme
let selectedSong = null;
let pending = null; // { slot, createdAt, round, artist, title, timer } — ulagret svar

function flushAnswer() {
  const p = pending;
  if (!p) return;
  pending = null;
  clearTimeout(p.timer);
  const c = cur();
  if (!c || c.slot !== p.slot || c.g.createdAt !== p.createdAt) return; // nytt spill i mellomtiden
  if (c.g.roundStatus === 'revealed' || (c.g.currentRound || 0) !== p.round) return;
  const status = $('#saveStatus');
  FB.update(curRef(`answers/${uid}/${p.round}`), { artist: p.artist, title: p.title, updatedAt: serverNow() })
    .then(() => { if (status) status.textContent = '✓ Svaret er lagret. Du kan endre det til verten sjekker svarene.'; })
    .catch(() => { if (status) status.textContent = 'Ikke lagret. Sjekk nettet og trykk «Send svar».'; });
}

function drawPlay() {
  const c = cur();
  if (!c) { paint(shell(messageCard('Snart klart!', 'Venter på at verten åpner lobbyen. Siden oppdaterer seg selv.'))); return; }
  const g = c.g;
  const t = g.teams && g.teams[uid];
  if (!t) { drawJoin(); return; }
  if (pending && g.roundStatus !== 'answering') flushAnswer();

  if (g.phase === 'lobby') { paint(shell(`<section class="card hero">${iconImg(t.icon, 72)}<h1>${esc(t.name)}</h1><p>Du er med! Venter på at quizen starter.</p></section>`)); return; }
  if (g.phase === 'music') { drawPlayMusic(c); return; }
  if (g.phase === 'timeline') { drawPlayTimeline(g); return; }
  // Plasseringen vises først når den er avslørt på skjermen.
  const place = leaders(g, true).findIndex(x => x.uid === uid) + 1;
  const step = g.podiumStep || 0;
  const shown = step >= (place === 3 ? 1 : place === 2 ? 2 : place === 1 ? 3 : 4);
  paint(shell(`<section class="card hero">${iconImg(t.icon, 72)}${shown ? `<h1>${place}. plass!</h1><p>${esc(t.name)}</p><h2>${totalFor(g, uid)} poeng</h2>` : '<h1>Se på skjermen!</h1><p>Resultatet avsløres nå.</p>'}</section>`));
}

function drawJoin() {
  const saved = savedTeam();
  const startIcon = ICONS.some(i => i.id === saved.icon) ? saved.icon : joinIcon;
  paint(shell(`<section class="card"><h1>Bli med</h1><label class="label" for="name">Navn</label><input id="name" class="input" maxlength="28" placeholder="Team Sommerfugl" autocomplete="off" value="${esc(saved.name || '')}"><div class="label">Velg sommerfugl</div><div class="icon-grid">${ICONS.map(ic => `<button class="icon-choice ${ic.id === startIcon ? 'active' : ''}" data-icon="${ic.id}" aria-label="Sommerfugl ${ic.id}">${iconImg(ic.id, 40)}</button>`).join('')}</div><div class="actions bottom-bar"><button class="btn primary btn-big" id="join">Bli med</button></div><p id="msg" class="small"></p></section>`), () => {
    let iconId = startIcon;
    $$('.icon-choice').forEach(b => b.onclick = () => {
      iconId = b.dataset.icon;
      $$('.icon-choice').forEach(x => x.classList.toggle('active', x === b));
    });
    $('#join').onclick = async () => {
      const name = $('#name').value.trim();
      if (!name) { $('#msg').textContent = 'Skriv et navn først.'; $('#name').focus(); return; }
      const button = $('#join');
      button.disabled = true;
      try {
        try { localStorage.setItem(LS_TEAM, JSON.stringify({ name, icon: iconId })); } catch (e) { /* privat modus */ }
        await FB.set(curRef(`teams/${uid}`), { name, icon: iconId, joinedAt: serverNow() });
      } catch (e) {
        button.disabled = false;
        if ($('#msg')) $('#msg').textContent = 'Noe gikk galt. Prøv igjen.';
      }
    };
  });
}

function drawPlayMusic({ slot, g }) {
  const round = g.currentRound || 0;
  const tag = `Sang ${round + 1} / ${ROUNDS}`;
  if (g.roundStatus === 'ready') { paint(shell(messageCard('Gjør dere klare!', 'Første sang starter snart.'), { tag })); return; }
  if (g.roundStatus === 'scoring') { paint(shell(messageCard('Svarene er låst', 'Verten sjekker svarene nå…'), { tag })); return; }
  if (g.roundStatus === 'revealed') {
    const r = (g.results && g.results[round]) || {};
    const mine = (r.perTeam && r.perTeam[uid]) || { points: 0 };
    paint(shell(`<section class="card reveal"><div class="artist">${esc(r.artist || '')}</div><div class="title">${esc(r.title || '')}</div><div class="spacer"></div><div class="result-line"><b>Artist/film</b><b>${mine.artistCorrect ? '✅ Riktig' : '❌ Feil'}</b></div><div class="result-line"><b>Sang</b><b>${mine.titleCorrect ? '✅ Riktig' : '❌ Feil'}</b></div><h2>+${mine.points} poeng</h2><p class="small">Totalt ${musicScoreFor(g, uid)} poeng</p></section>`, { tag }));
    return;
  }
  // data-game gjør at skjemaet tegnes på nytt (tomt) for hver runde og hvert spill.
  paint(shell(`<section class="card" data-game="${g.createdAt}-${round}"><h1 class="round-title">Lytt og svar!</h1><label class="label" for="artist">Hvilken artist/film?</label><input id="artist" class="input" maxlength="80" autocomplete="off" autocapitalize="words" enterkeyhint="next"><label class="label" for="title">Hva heter sangen?</label><input id="title" class="input" maxlength="80" autocomplete="off" enterkeyhint="done"><div class="actions"><button class="btn primary btn-big" id="submit">Send svar</button></div><p class="small" id="saveStatus">Svaret lagres også mens du skriver.</p></section>`, { tag }), () => {
    const a = $('#artist'), ti = $('#title');
    const saved = answerOf(g, uid, round);
    a.value = saved.artist; ti.value = saved.title;
    const queue = () => {
      if (pending) clearTimeout(pending.timer);
      pending = { slot, createdAt: g.createdAt, round, artist: a.value.trim(), title: ti.value.trim(), timer: setTimeout(flushAnswer, 700) };
      $('#saveStatus').textContent = 'Lagrer…';
    };
    a.oninput = queue; ti.oninput = queue;
    a.onblur = flushAnswer; ti.onblur = flushAnswer;
    a.onkeydown = e => { if (e.key === 'Enter') ti.focus(); };
    ti.onkeydown = e => { if (e.key === 'Enter') ti.blur(); };
    $('#submit').onclick = () => { if (!pending) queue(); flushAnswer(); a.blur(); ti.blur(); };
  });
}

function drawPlayTimeline(g) {
  const placed = (g.finalAnswers && g.finalAnswers[uid]) || {};
  const cards = revealedSongCards(g);
  const open = finaleRemaining(g) > 0;
  const byYear = {};
  for (const [id, y] of Object.entries(placed)) byYear[y] = cards.find(s => s.id === Number(id));
  const years = Array.from({ length: 16 }, (_, i) => 2011 + i);
  const unplaced = cards.filter(s => !placed[s.id]);
  const count = cards.length - unplaced.length;
  const submitted = !!(g.finalSubmitted && g.finalSubmitted[uid]);
  if (!open) selectedSong = null;
  const sel = cards.find(s => s.id === selectedSong);
  const card = s => `<button class="song-card ${s.id === selectedSong ? 'selected' : ''}" data-song="${s.id}" ${open ? '' : 'disabled'}>${songCardBody(s)}</button>`;
  const picker = sel ? `<div class="year-sheet"><div class="year-sheet-title">Når kom <b>${esc(sel.title || sel.artist)}</b>?</div><div class="year-grid">${years.map(y => `<button class="year-btn ${byYear[y] ? 'taken' : ''} ${byYear[y] === sel ? 'mine' : ''}" data-year="${y}">${y}</button>`).join('')}</div><p class="small">Gule årstall er brukt. Velger du et av dem, blir sangen som sto der, ledig igjen.</p><button class="btn small" id="cancelPick">Avbryt</button></div>` : '';
  const note = !open ? '<p class="notice">Tiden er ute. Se på skjermen!</p>'
    : submitted ? '<p class="notice">Levert! Du kan endre til tiden er ute.</p>'
    : count === cards.length ? '<button class="btn primary btn-big" id="finalSubmit">Lever</button>'
    : '<div class="small">Trykk på en sang og velg årstall.</div>';
  paint(shell(`<div class="card sticky"><div class="finale-row"><div data-finale class="countdown-label"></div><div class="progress">${count} / ${cards.length} plassert</div></div>${note}</div><div class="spacer"></div>${unplaced.length ? `<section class="card"><h2>Sanger</h2><div class="bank">${unplaced.map(card).join('')}</div></section><div class="spacer"></div>` : ''}<section class="card"><h2>Tidslinjen</h2><div class="my-timeline">${years.map(y => `<div class="year-row"><div class="year">${y}</div>${byYear[y] ? card(byYear[y]) : '<div class="year-empty"></div>'}</div>`).join('')}</div></section>${picker}`, { title: 'TIDSLINJEN', cls: sel ? 'sheet-open' : '' }), () => {
    tick();
    $$('[data-song]').forEach(b => b.onclick = () => { selectedSong = Number(b.dataset.song); draw(); });
    $$('[data-year]').forEach(b => b.onclick = () => {
      const year = Number(b.dataset.year), song = selectedSong;
      if (!song) return;
      selectedSong = null;
      const now = (cur().g.finalAnswers && cur().g.finalAnswers[uid]) || {};
      const updates = { [song]: year };
      for (const [id, y] of Object.entries(now)) if (Number(y) === year && Number(id) !== song) updates[id] = null;
      FB.update(curRef(`finalAnswers/${uid}`), updates).catch(() => {});
      draw();
    });
    if ($('#cancelPick')) $('#cancelPick').onclick = () => { selectedSong = null; draw(); };
    if ($('#finalSubmit')) $('#finalSubmit').onclick = () => FB.set(curRef(`finalSubmitted/${uid}`), true).catch(() => {});
  });
}

// ══════════════════════════════════ SKJERM ══════════════════════════════════

const shownUrl = () => `${location.host}${location.pathname}`.replace(/\/$/, '');
let leaderTops = {};
function drawScreen() {
  const c = cur();
  syncAudio(c);
  drawSoundBar();
  if (!c) { paint(shell(messageCard('Musikkquiz', 'Venter på verten. Velg «Vert» på mobilen for å åpne lobbyen.'), { cls: 'screen' })); return; }
  const g = c.g, teams = teamList(g), round = g.currentRound || 0;
  const opts = { cls: 'screen', tag: g.phase === 'music' ? `Sang ${round + 1} / ${ROUNDS}` : '' };
  const board = () => { animateLeaders(); };

  if (g.phase === 'lobby') {
    paint(shell(`<div class="lobby"><section class="card hero"><h1>Bli med!</h1><div class="qr-box" id="qrbox"></div><p>Skann koden, eller gå til<br><b>${esc(shownUrl())}</b></p></section><section class="card"><h2>Med så langt (${teams.length})</h2><div class="team-grid">${teams.map(t => `<div class="team">${iconImg(t.icon, 44)}<b>${esc(t.name)}</b></div>`).join('') || '<p class="small">Ingen ennå. Hvem blir først?</p>'}</div></section></div>`, opts), () => { leaderTops = {}; renderQrInto('qrbox', joinUrl(), 260); });
    return;
  }
  if (g.phase === 'music') {
    if (g.roundStatus === 'ready') { paint(shell(messageCard('Gjør dere klare!', 'Skriv hvilken artist eller film det er, og hva sangen heter.'), opts)); return; }
    if (g.roundStatus === 'answering') {
      const n = teams.filter(t => hasAnswered(g, t.uid)).length;
      paint(shell(`<section class="card hero"><h1>Hvilken artist/film?<span class="sub">Hva heter sangen?</span></h1>${g.playback ? countdownHTML() : ''}<p class="answer-status">${n} av ${teams.length} har svart</p></section>`, opts), tick);
      return;
    }
    if (g.roundStatus === 'scoring') { paint(shell(messageCard('Svarene sjekkes…', 'Hvem fikk det til?'), opts)); return; }
    const r = (g.results && g.results[round]) || {};
    paint(shell(`<section class="card reveal"><div class="artist">${esc(r.artist || '')}</div><div class="title">${esc(r.title || '')}</div></section><div class="spacer"></div><section class="card"><h2>Toppliste</h2>${leaderboardHTML(g, false)}</section>`, opts), board);
    return;
  }
  if (g.phase === 'timeline') {
    const done = teams.filter(t => g.finalSubmitted && g.finalSubmitted[t.uid]).length;
    paint(shell(`<section class="card hero"><div data-finale class="countdown-big"></div><h1>Hvilket år kom sangene ut?</h1><p>Plasser alle sangene på tidslinjen, fra 2011 til 2026. Ett poeng for hvert riktige år.</p><p class="answer-status">${done} av ${teams.length} har levert</p></section>`, opts), tick);
    return;
  }
  if ((g.podiumStep || 0) === 0) {
    const songs = quiz ? [...quiz.SONGS].sort((a, b) => a.year - b.year) : [];
    paint(shell(`<section class="card"><h1 class="center">Slik var tidslinjen</h1><div class="answer-timeline">${songs.map(s => `<div class="answer-year"><b class="year">${s.year}</b><div class="song-title">${esc(s.title)}</div><div class="small">${esc(s.artist)}</div></div>`).join('')}</div></section>`, opts));
    return;
  }
  paint(shell(podiumHTML(g), opts));
}

function podiumHTML(g) {
  const step = g.podiumStep || 0;
  const [first, second, third] = leaders(g, true);
  const slot = (team, place, needed) => {
    if (step < needed) return `<div class="podium-slot place-${place}"><div class="podium-rank">${place}.</div><div class="podium-mystery">?</div></div>`;
    if (!team) return `<div class="podium-slot place-${place}"><div class="podium-rank">${place}.</div><div class="podium-mystery">–</div></div>`;
    return `<div class="podium-slot place-${place} ${step === needed ? 'newly' : ''}"><div class="podium-rank">${place}.</div><div class="leader-icon big">${iconImg(team.icon, 72)}</div><div class="podium-name">${esc(team.name)}</div><div class="podium-score">${totalFor(g, team.uid)} p</div></div>`;
  };
  return `<h1 class="center">Sluttresultat</h1><section class="podium-stage">${slot(third, 3, 1)}${slot(first, 1, 3)}${slot(second, 2, 2)}</section>${step >= 4 ? `<section class="card podium-table-in"><h2>Full liste</h2>${leaderboardHTML(g, true)}</section>` : ''}`;
}

// Lagene glir fra plassen de hadde sist topplisten ble vist.
function animateLeaders() {
  const next = {};
  $$('.leader[data-uid]').forEach(el => {
    const r = el.getBoundingClientRect();
    next[el.dataset.uid] = { x: r.left, y: r.top };
    const old = leaderTops[el.dataset.uid];
    if (!old || (Math.abs(old.y - r.top) < 1 && Math.abs(old.x - r.left) < 1)) return;
    el.style.transition = 'none';
    el.style.transform = `translate(${old.x - r.left}px, ${old.y - r.top}px)`;
    el.classList.add('moved');
    el.getBoundingClientRect();
    setTimeout(() => { el.style.transition = ''; el.style.transform = ''; }, 350);
    setTimeout(() => el.classList.remove('moved'), 1200);
  });
  leaderTops = next;
}

// ── Lyd: skjermen spiller når verten starter et klipp i databasen ──
const sound = { mod: null, armed: false, busy: false, error: '', key: null };
const bar = document.createElement('div');
bar.id = 'soundbar';
document.body.appendChild(bar);

function drawSoundBar() {
  let html = '';
  if (role === 'skjerm') {
    if (!sound.mod) html = '<span>Spotify er ikke tilgjengelig. Verten kan åpne sangene fra mobilen.</span>';
    else if (sound.busy) html = '<span>Kobler til lyden…</span>';
    else if (!sound.mod.isConnected()) html = '<span>🔇 Lyden er ikke koblet til (krever Spotify Premium)</span><button class="btn primary small" data-snd="login">Koble til Spotify</button>';
    else if (sound.error) html = `<span>⚠️ ${esc(sound.error)}</span><button class="btn primary small" data-snd="arm">Prøv igjen</button><button class="btn small" data-snd="login">Logg inn på nytt</button>`;
    else if (!sound.armed) html = '<span>🔇 Trykk her før dere starter</span><button class="btn primary small" data-snd="arm">Slå på lyden</button>';
    else html = '<span>🔊 Lyden er klar</span>';
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) html += '<button class="btn small" data-snd="full">Fullskjerm</button>';
  }
  if (bar.dataset.html === html) return;
  bar.dataset.html = html;
  bar.innerHTML = html;
  bar.querySelectorAll('[data-snd]').forEach(b => b.onclick = () => soundAction(b.dataset.snd));
}
document.addEventListener('fullscreenchange', drawSoundBar);

async function soundAction(act) {
  if (act === 'full') { document.documentElement.requestFullscreen().catch(() => {}); return; }
  try {
    if (act === 'login') {
      try { sessionStorage.setItem('eliquiz_return', '#/skjerm'); } catch (e) { /* havner på forsiden i stedet */ }
      await sound.mod.beginLogin();
      return;
    }
    sound.busy = true; sound.error = ''; drawSoundBar();
    await sound.mod.activate();
    sound.armed = true; sound.key = null;
  } catch (e) { sound.error = e.message || 'Fikk ikke koblet til Spotify.'; }
  sound.busy = false;
  drawSoundBar();
  syncAudio(cur());
}

async function syncAudio(c) {
  if (!sound.armed || !quiz) return;
  const g = c && c.g;
  const pb = g && g.phase === 'music' && g.roundStatus === 'answering' ? g.playback : null;
  const key = pb ? `${c.slot}|${pb.startedAt}` : null;
  if (key === sound.key) return;
  sound.key = key;
  try {
    if (!pb) { await sound.mod.pause(); return; }
    const song = quiz.songForRound(g.currentRound || 0);
    const elapsed = Math.max(0, serverNow() - pb.startedAt);
    if (pb.durationMs - elapsed < 2000) return; // klippet var ferdig før skjermen kom på nett
    const skip = elapsed > 3000 ? elapsed : 0;
    await sound.mod.playClip({ trackId: song.spotifyTrackId, startMs: song.startMs + skip, durationMs: pb.durationMs - elapsed });
    if (sound.key !== key) await sound.mod.pause(); // verten stoppet mens klippet lastet
    sound.error = '';
  } catch (e) { sound.error = e.message || 'Spotify-feil.'; }
  drawSoundBar();
}

// ══════════════════════════════════ VERT ══════════════════════════════════

let overrides = {}; // `${createdAt}|${runde}|${lag}|${felt}` → true/false, vertens egne rettelser
let hostBusy = false;
let hostError = '';

function judge(g, song, teamUid) {
  const auto = quiz.scoreAnswer(song, answerOf(g, teamUid, g.currentRound || 0));
  const pick = f => { const o = overrides[ovKey(g, teamUid, f)]; return o === undefined ? !!auto[f] : o; };
  return { artistCorrect: pick('artistCorrect'), titleCorrect: pick('titleCorrect') };
}
const ovKey = (g, teamUid, field) => `${g.createdAt}|${g.currentRound || 0}|${teamUid}|${field}`;

function hostStep(g) {
  const round = g.currentRound || 0;
  if (g.phase === 'lobby') return ['start', 'Start quizen'];
  if (g.phase === 'music') {
    if (g.roundStatus === 'ready') return ['play', `▶ Spill sang ${round + 1}`];
    if (g.roundStatus === 'answering') return ['check', 'Sjekk svar'];
    if (g.roundStatus === 'scoring') return ['publish', 'Vis fasit'];
    return round < ROUNDS - 1 ? ['next', `▶ Spill sang ${round + 2}`] : ['timeline', 'Start tidslinjen'];
  }
  if (g.phase === 'timeline') return ['end', 'Avslutt og vis tidslinjen'];
  const step = g.podiumStep || 0;
  return step < 4 ? ['podium', ['Avslør 3. plass', 'Avslør 2. plass', 'Avslør 1. plass', 'Vis full liste'][step]] : ['new', 'Ny lobby'];
}

function drawHost() {
  const c = cur();
  if (!c || c.g.owner !== uid) {
    paint(shell(`<section class="card hero"><h1>${c ? 'En annen er vert' : 'Ingen lobby ennå'}</h1><p>${c ? 'Spillet styres fra en annen mobil.' : 'Start en ny lobby for å komme i gang.'}</p><div class="actions"><a class="btn primary btn-big" href="#/">Til forsiden</a></div></section>`, { tag: 'Vert' }));
    return;
  }
  const g = c.g, teams = teamList(g), round = g.currentRound || 0;
  const names = list => list.map(t => esc(t.name)).join(', ');
  let body = '', tag = 'Vert';
  if (g.phase === 'lobby') {
    body = `<section class="card"><h2>Lobbyen er åpen</h2><ol class="steps"><li>Velg «Skjerm» på PC-en og slå på lyden der.</li><li>Spillerne skanner QR-koden på skjermen.</li><li>Trykk «Start quizen» når alle er med.</li></ol></section><div class="spacer"></div><section class="card"><h2>Med så langt (${teams.length})</h2><div class="team-grid">${teams.map(t => `<div class="team">${iconImg(t.icon, 32)}<b>${esc(t.name)}</b></div>`).join('') || '<p class="small">Ingen ennå.</p>'}</div></section>`;
  } else if (g.phase === 'music') {
    tag = `Sang ${round + 1} / ${ROUNDS}`;
    const song = quiz.songForRound(round);
    if (g.roundStatus === 'ready') body = messageCard('Klar?', 'Sangen spilles av på PC-en.');
    else if (g.roundStatus === 'answering') {
      const missing = teams.filter(t => !hasAnswered(g, t.uid));
      body = `<section class="card hero"><h1>${teams.length - missing.length} / ${teams.length}</h1><p>har svart</p>${g.playback ? countdownHTML() : ''}<div class="actions"><button class="btn small" data-act="replay">↻ Spill på nytt</button><button class="btn small" data-act="pause" ${g.playback ? '' : 'disabled'}>⏸ Stopp musikken</button></div></section><div class="spacer"></div><section class="card">${missing.length ? `<p><b>Venter på:</b> ${names(missing)}</p>` : '<p><b>Alle har svart!</b></p>'}<p class="small">Virker ikke lyden på PC-en? <a target="_blank" rel="noopener" href="https://open.spotify.com/track/${song.spotifyTrackId}">Åpne sangen i Spotify her</a> (viser fasit).</p></section>`;
    } else if (g.roundStatus === 'scoring') {
      const chip = (t, field, label, text, ok) => `<button class="answer-chip ${ok ? 'ok' : 'bad'}" data-ov="${t.uid}|${field}"><span class="small">${label} ${ok ? '✓' : '✗'}</span><br>${text ? esc(text) : '<i>(tomt)</i>'}</button>`;
      body = `<section class="card"><div class="small">Fasit</div><h2 class="fasit">${esc(song.artist)}<br>${esc(song.title)}</h2><p class="small">Trykk på et svar for å bytte mellom riktig og feil. Bare du ser dette.</p>${teams.map(t => { const a = answerOf(g, t.uid, round), d = judge(g, song, t.uid); return `<div class="host-score"><div class="score-team">${iconImg(t.icon, 28)}<b>${esc(t.name)}</b></div><div class="host-chips">${chip(t, 'artistCorrect', 'Artist/film', a.artist, d.artistCorrect)}${chip(t, 'titleCorrect', 'Sang', a.title, d.titleCorrect)}</div></div>`; }).join('') || '<p class="small">Ingen er med ennå.</p>'}</section>`;
    } else {
      const r = (g.results && g.results[round]) || {};
      body = `<section class="card reveal"><div class="artist">${esc(r.artist || '')}</div><div class="title">${esc(r.title || '')}</div></section><div class="spacer"></div><section class="card"><h2>Toppliste</h2>${leaderboardHTML(g, false)}</section>`;
    }
  } else if (g.phase === 'timeline') {
    tag = 'Tidslinjen';
    const missing = teams.filter(t => !(g.finalSubmitted && g.finalSubmitted[t.uid]));
    body = `<section class="card hero"><div data-finale class="countdown-big"></div><p class="answer-status">${teams.length - missing.length} av ${teams.length} har levert</p>${missing.length ? `<p>Venter på: ${names(missing)}</p>` : ''}</section>`;
  } else {
    tag = 'Resultat';
    body = `<section class="card"><h2>Resultat</h2><p class="small">Bare du ser hele listen før den er avslørt på skjermen.</p>${leaderboardHTML(g, true)}</section>`;
  }
  const [act, label] = hostStep(g);
  const hint = act === 'start' && !teams.length ? '<p class="small center">Ingen spillere er med ennå, men du kan starte likevel.</p>' : '';
  paint(shell(`${hostError ? `<p class="notice">${esc(hostError)}</p>` : ''}<div class="host-bar"><button class="btn primary btn-big" data-act="${act}" ${hostBusy ? 'disabled' : ''}>${label}</button>${hint}</div>${body}<p class="center"><button class="btn danger small" data-act="stop">Stopp og start ny lobby</button></p>`, { tag, cls: 'host' }), () => {
    tick();
    $$('[data-act]').forEach(b => b.onclick = () => hostAction(b.dataset.act));
    $$('[data-ov]').forEach(b => b.onclick = () => {
      const now = cur();
      if (!now) return;
      const [teamUid, field] = b.dataset.ov.split('|');
      const d = judge(now.g, quiz.songForRound(now.g.currentRound || 0), teamUid);
      overrides[ovKey(now.g, teamUid, field)] = !d[field];
      draw();
    });
  });
}

async function hostAction(act) {
  const c = cur();
  if (hostBusy || !c || c.g.owner !== uid) return;
  // Et dobbelttrykk skal aldri hoppe over et steg.
  if (!['replay', 'pause', 'stop'].includes(act) && hostStep(c.g)[0] !== act) return;
  if (act === 'stop' && !confirm('Stoppe spillet og åpne en ny, tom lobby? Alle poeng blir slettet.')) return;
  hostBusy = true; hostError = '';
  if (act !== 'stop' && act !== 'new') draw();
  const g = c.g, round = g.currentRound || 0;
  const clip = r => ({ startedAt: FB.serverTimestamp(), durationMs: quiz.songForRound(r).durationMs });
  try {
    if (act === 'stop' || act === 'new') await newLobby();
    else if (act === 'start') await FB.update(curRef(), { phase: 'music', currentRound: 0, roundStatus: 'ready' });
    else if (act === 'play') await FB.update(curRef(), { roundStatus: 'answering', playback: clip(round) });
    else if (act === 'next') await FB.update(curRef(), { currentRound: round + 1, roundStatus: 'answering', playback: clip(round + 1) });
    else if (act === 'replay') await FB.update(curRef(), { playback: clip(round) });
    else if (act === 'pause') await FB.update(curRef(), { playback: null });
    else if (act === 'check') await FB.update(curRef(), { roundStatus: 'scoring', playback: null });
    else if (act === 'publish') {
      const song = quiz.songForRound(round), perTeam = {};
      for (const t of teamList(g)) {
        const d = judge(g, song, t.uid);
        perTeam[t.uid] = { ...d, points: (d.artistCorrect ? 1 : 0) + (d.titleCorrect ? 1 : 0) };
      }
      await FB.update(curRef(`results/${round}`), { songId: song.id, artist: song.artist, title: song.title, perTeam });
      await FB.update(curRef(), { roundStatus: 'revealed' });
    } else if (act === 'timeline') await FB.update(curRef(), { phase: 'timeline', finaleDeadline: serverNow() + FINALE_MS });
    else if (act === 'end') {
      const finalResults = {};
      for (const t of teamList(g)) {
        const placed = (g.finalAnswers && g.finalAnswers[t.uid]) || {};
        finalResults[t.uid] = { correct: Object.entries(placed).filter(([id, y]) => { const s = quiz.songById_(id); return s && s.year === Number(y); }).length };
      }
      await FB.set(curRef('finalResults'), finalResults);
      await FB.update(curRef(), { phase: 'finished', podiumStep: 0 });
    } else if (act === 'podium') await FB.update(curRef(), { podiumStep: Math.min(4, (g.podiumStep || 0) + 1) });
  } catch (e) {
    console.warn(e);
    hostError = 'Det gikk ikke. Sjekk nettet og prøv igjen.';
  }
  hostBusy = false;
  draw();
}

// ══════════════════════════════════ RUTER ══════════════════════════════════

const ROLES = { play: drawPlay, skjerm: drawScreen, vert: drawHost };
let role = '';
let ready = false;
function draw() {
  if (!role) { drawHome(); return; }
  if (ready) ROLES[role]();
}
async function route() {
  const r = location.hash.replace(/^#\/?/, '');
  role = ROLES[r] ? r : '';
  ready = false; lastHtml = null; hostError = '';
  if (role !== 'skjerm' && sound.armed) { sound.key = null; sound.mod.pause().catch(() => {}); }
  drawSoundBar();
  if (!role) { homeMode = 'choose'; draw(); connect().catch(() => {}); return; }
  const mine = role;
  paint(shell(messageCard('Kobler til…')));
  try {
    if (role !== 'play' && !quiz) quiz = await import('./quiz-data-host.js');
    if (role === 'skjerm' && !sound.mod) {
      try { sound.mod = await import('./spotify.js'); } catch (e) { console.warn('Spotify-modulen ble ikke lastet', e); }
    }
    await connect();
  } catch (e) {
    if (role !== mine) return;
    paint(shell('<section class="card hero"><h1>Ingen kontakt</h1><p>Sjekk nettet og prøv igjen.</p><div class="actions"><button class="btn primary btn-big" id="retry">Prøv igjen</button></div></section>'), () => { $('#retry').onclick = route; });
    return;
  }
  if (role !== mine) return;
  ready = true;
  draw();
  keepAwake();
}

async function boot() {
  mountAmbientButterflies();
  // Tilbake fra Spotify-innlogging: fullfør den og gå rett til skjermen.
  if (/[?&](code|error)=/.test(location.search)) {
    let back = '#/skjerm';
    try {
      back = sessionStorage.getItem('eliquiz_return') || back;
      sound.mod = await import('./spotify.js');
      if (!await sound.mod.handleRedirectCallback()) sound.error = 'Spotify-innloggingen ble ikke fullført.';
    } catch (e) { console.warn('Spotify-innlogging feilet', e); }
    history.replaceState({}, '', location.pathname + back);
  }
  window.addEventListener('hashchange', route);
  route();
  setInterval(tick, 200);
}
boot();
