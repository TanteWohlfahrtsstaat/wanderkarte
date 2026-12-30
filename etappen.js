// Etappen einer Mehrtagestour (Alta Via 1, nördlicher Teil) mit Varianten: Tour, Hütte je Nacht und Rundweg sind wählbar.
// Jede Etappe lässt sich ein- und ausblenden. Wer eine Etappe wählt (in der Liste oder auf der Karte),
// sieht unten ihr Höhenprofil; Finger oder Maus auf dem Profil zeigt die Stelle auf der Karte.
// Daten: data/touren/*.geojson, gebaut mit tools/etappen.py (Wege aus OSM, Höhen aus Copernicus DEM).
'use strict';

const TOUR = { file: 'data/touren/av1.geojson', title: 'Alta Via 1' };
const STAGE_COLORS = ['#e8590c', '#0ca678', '#ae3ec9', '#d6336c', '#1098ad', '#f59f00'];
const stageColor = (nr) => STAGE_COLORS[(nr - 1) % STAGE_COLORS.length];

let tourData = null;                              // Datei: alle Touren, Wege und Orte
let tour = null;                                  // gewählte Tour als FeatureCollection für die Karte
let choice = loadSaved('tourChoice', {});         // { tour, huts: { [Tour]: [Index je Ort] }, loop: Stufe }
const LOOPS = ['leicht', 'mittel', 'fordernd'];
let stages = [];                                  // Etappen-Features
let hiddenStages = new Set(loadSaved('hiddenStages', []));
let showStages = loadSaved('showStages', true);   // Tour überhaupt auf der Karte
let selected = null;                              // Nummer der gewählten Etappe

const fmtKm = (m) => (m / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtM = (m) => Math.round(m).toLocaleString('de-DE');
function fmtTime(h) {
  const t = Math.round(h * 4) / 4;  // auf Viertelstunden
  const hh = Math.floor(t), mm = Math.round((t - hh) * 60);
  return `${hh}:${String(mm).padStart(2, '0')} h`;
}

const sacText = (p) => p.sac ? p.sac + (p.t3 ? ` (${fmtKm(Math.max(p.t3, 100))} km ab T3)` : '') : '';
const stageTitle = (p) => p.rund ? `Tagestour ${p.via[0]} ab ${p.start}` : `${p.start} → ${p.ziel}`;

// ---------- Auswahl: Tour, Hütten, Rundweg ----------
const tourDef = () => tourData.touren.find((t) => t.id === choice.tour) || tourData.touren[0];
const hutIndex = (def, i) => (def.orte[i][choice.huts?.[def.id]?.[i]] ? choice.huts[def.id][i] : 0);
const loopLevel = () => (LOOPS.includes(choice.loop) ? choice.loop : 'leicht');
function buildTour() {
  const def = tourDef();
  const places = def.orte.map((o, i) => o[hutIndex(def, i)]);
  const ways = tourData.features.filter((f) => f.geometry.type === 'LineString' && !!f.properties.alt === !!def.alt);
  stages = def.folge.slice(1).map((to, k) => {
    const from = def.folge[k];
    const f = ways.find(({ properties: p }) => p.start === places[from] && p.ziel === places[to] && (from !== to || p.rund === loopLevel()));
    return f && { ...f, properties: { ...f.properties, nr: k + 1 } };
  }).filter(Boolean);
  const names = new Set([...places, ...stages.flatMap((f) => f.properties.via)]);
  const points = tourData.features.filter((f) => f.geometry.type === 'Point')
    .filter((f) => names.has(f.properties.name) || def.orte.flat().includes(f.properties.name))
    .map((f) => ({ ...f, properties: { ...f.properties, alternativ: !names.has(f.properties.name) } }));
  tour = { type: 'FeatureCollection', features: [...stages, ...points] };
}
function changeChoice(patch, fit) {
  choice = { ...choice, ...patch };
  save('tourChoice', choice);
  buildTour();
  map.getSource('stages')?.setData(tour);
  if (!showStages) { showStages = true; save('showStages', true); }
  const sel = stages.find((f) => f.properties.nr === selected);
  if (sel && !fit) { applyStages(); buildStageList(); drawProfile(sel); } else closeProfile();
  if (fit) fitTour();
}

// ---------- Kartenebenen ----------
function visibleFilter() {
  const shown = stages.map((f) => f.properties.nr).filter((n) => showStages && !hiddenStages.has(n));
  return ['in', ['get', 'nr'], ['literal', shown]];
}
function addStageLayers(fromStyleLoad) {
  if (!tour || map.getSource('stages')) return;
  if (fromStyleLoad !== true && !map.isStyleLoaded()) { map.once('idle', () => addStageLayers(true)); return; }
  map.addSource('stages', { type: 'geojson', data: tour });
  const lines = ['==', ['geometry-type'], 'LineString'];
  const color = ['match', ['get', 'nr'], ...STAGE_COLORS.slice(0, 4).flatMap((c, i) => [i + 1, c]), '#555'];
  // Rundwege leicht versetzt, damit sie auf gemeinsamen Wegen neben der nächsten Etappe sichtbar bleiben
  const offset = ['interpolate', ['linear'], ['zoom'], 9, ['case', ['has', 'rund'], 3, 0], 14, ['case', ['has', 'rund'], 6, 0]];
  // Weißer Rand, damit die Etappe auf jedem Kartendesign gut zu sehen ist
  map.addLayer({ id: 'stage-casing', type: 'line', source: 'stages', filter: ['all', lines, visibleFilter()],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#ffffff', 'line-opacity': 0.9,
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 5, 14, 10], 'line-offset': offset } });
  map.addLayer({ id: 'stage-line', type: 'line', source: 'stages', filter: ['all', lines, visibleFilter()],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': color, 'line-opacity': 0.9,
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 3, 14, 6], 'line-offset': offset } });
  map.addLayer({ id: 'stage-sel', type: 'line', source: 'stages', filter: ['all', lines, ['==', ['get', 'nr'], -1]],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': color, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 5, 14, 9] } });
  // Unsichtbare breite Linie zum leichteren Antippen
  map.addLayer({ id: 'stage-hit', type: 'line', source: 'stages', filter: ['all', lines, visibleFilter()],
    paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 24 } });
  map.addLayer({ id: 'stage-num', type: 'symbol', source: 'stages', filter: ['all', lines, visibleFilter()],
    layout: { 'symbol-placement': 'line-center', 'text-field': ['to-string', ['get', 'nr']],
      'text-font': currentTheme.font?.bold || ['Noto Sans Bold'], 'text-size': 14, 'text-allow-overlap': true },
    paint: { 'text-color': '#ffffff', 'text-halo-color': color, 'text-halo-width': 3 } });
  map.addLayer({ id: 'stage-pt', type: 'circle', source: 'stages', filter: ['==', ['geometry-type'], 'Point'],
    layout: { visibility: showStages ? 'visible' : 'none' },
    paint: { 'circle-radius': 5, 'circle-color': ['case', ['get', 'alternativ'], '#d0d0d0', '#ffffff'],
      'circle-stroke-color': ['case', ['get', 'alternativ'], '#777', '#222'], 'circle-stroke-width': 2 } });
  map.addLayer({ id: 'stage-pt-label', type: 'symbol', source: 'stages', filter: ['==', ['geometry-type'], 'Point'], minzoom: 11,
    layout: { visibility: showStages ? 'visible' : 'none', 'text-field': ['case', ['get', 'alternativ'], ['concat', ['get', 'name'], ' (Alternative)'], ['get', 'name']],
      'text-font': currentTheme.font?.bold || ['Noto Sans Bold'], 'text-size': 13,
      'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true },
    paint: { 'text-color': '#222', 'text-halo-color': '#fff', 'text-halo-width': 2 } });
  map.addSource('stage-cursor', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'stage-cursor', type: 'circle', source: 'stage-cursor',
    paint: { 'circle-radius': 8, 'circle-color': '#ffffff', 'circle-stroke-color': '#111', 'circle-stroke-width': 3 } });
  applyStages();
}
function applyStages() {
  const f = visibleFilter();
  const lines = ['==', ['geometry-type'], 'LineString'];
  for (const id of ['stage-casing', 'stage-line', 'stage-hit', 'stage-num']) {
    if (map.getLayer(id)) map.setFilter(id, ['all', lines, f]);
  }
  if (map.getLayer('stage-sel')) {
    const on = selected && showStages && !hiddenStages.has(selected);
    map.setFilter('stage-sel', ['all', lines, ['==', ['get', 'nr'], on ? selected : -1]]);
  }
  for (const id of ['stage-pt', 'stage-pt-label']) {
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', showStages ? 'visible' : 'none');
  }
  $('btn-stages').classList.toggle('active', showStages);
  $('btn-stages').setAttribute('aria-pressed', String(showStages));
}
// Nach jedem Stil-Laden (auch nach einem Designwechsel) die Ebenen wieder anlegen
map.on('style.load', () => { addStageLayers(true); });
map.on('load', addStageLayers);

// ---------- Liste der Etappen ----------
function buildStageList() {
  const eye = (on) => on
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="none" stroke="currentColor" stroke-width="2" opacity=".45"/><path d="M3 21 21 3" stroke="currentColor" stroke-width="2.2"/></svg>';
  const def = tourDef();
  let html = `<h2>${esc(TOUR.title)}</h2>
    <label class="tour-pick"><span>Tour</span><select id="tour-select">${tourData.touren.map((t) =>
      `<option value="${t.id}"${t === def ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
    <label class="tour-toggle"><input type="checkbox" id="stages-all" ${showStages ? 'checked' : ''}> Tour auf der Karte zeigen</label><ul>`;
  for (const f of stages) {
    const p = f.properties;
    const on = !hiddenStages.has(p.nr);
    html += `<li class="stage${selected === p.nr ? ' active' : ''}${on ? '' : ' off'}">
      <button class="eye" data-eye="${p.nr}" aria-pressed="${on}" aria-label="Etappe ${p.nr} ${on ? 'ausblenden' : 'einblenden'}" title="${on ? 'ausblenden' : 'einblenden'}">${eye(on)}</button>
      <button class="pick" data-stage="${p.nr}" aria-label="Etappe ${p.nr} zeigen, mit Höhenprofil">
        <span class="nr" style="background:${stageColor(p.nr)}">${p.nr}</span>
        <span class="dtext"><strong>${esc(stageTitle(p))}</strong>
        <small>${fmtKm(p.km * 1000)} km · ↑ ${fmtM(p.up)} m · ↓ ${fmtM(p.down)} m · ${fmtTime(p.time)}${p.sac ? ' · ' + sacText(p) : ''}</small>
        ${p.hinweis ? `<small class="warn">⚠ ${esc(p.hinweis)}</small>` : ''}</span>
      </button></li>`;
    if (p.rund) {
      html += `<li class="night"><label><span>Tagestour</span><select id="loop-select">${LOOPS.map((l) => {
        const w = tourData.features.find((q) => q.properties.rund === l && q.properties.start === p.start).properties;
        return `<option value="${l}"${l === p.rund ? ' selected' : ''}>${l}: ${esc(w.via[0])}, ${fmtTime(w.time)}</option>`;
      }).join('')}</select></label></li>`;
    }
    // Nach der Ankunft die Hütte wählen (bei zwei Nächten nur einmal, nach der Anreise)
    const k = def.folge[p.nr];
    if (def.titel[k] && def.folge[p.nr - 1] !== k) {
      const night = def.titel[k] !== 'Ziel';
      html += `<li class="night"><label><span>${esc(def.titel[k])}</span><select data-hut="${k}">${def.orte[k].map((o, i) =>
        `<option value="${i}"${i === hutIndex(def, k) ? ' selected' : ''}>${esc(o)}${night && i ? ' (Alternative)' : ''}</option>`).join('')}</select></label></li>`;
    }
  }
  html += '</ul><p class="hint">Tippe eine Etappe an für ihr Höhenprofil. Gehzeit nach DAV-Formel, ohne Pausen.</p>';
  $('stages-body').innerHTML = html;
}
$('stages-body').addEventListener('click', (e) => {
  const eyeBtn = e.target.closest('[data-eye]');
  const pick = e.target.closest('[data-stage]');
  if (eyeBtn) {
    const nr = +eyeBtn.dataset.eye;
    if (hiddenStages.has(nr)) hiddenStages.delete(nr); else hiddenStages.add(nr);
    save('hiddenStages', [...hiddenStages]);
    if (hiddenStages.has(nr) && selected === nr) closeProfile();
    if (!hiddenStages.has(nr) && !showStages) { showStages = true; save('showStages', true); }
    applyStages(); buildStageList();
  } else if (pick) {
    selectStage(+pick.dataset.stage, true);
  }
});
$('stages-body').addEventListener('change', (e) => {
  if (e.target.id === 'tour-select') {
    hiddenStages.clear(); save('hiddenStages', []);
    changeChoice({ tour: e.target.value }, true);
    return;
  }
  if (e.target.id === 'loop-select') { changeChoice({ loop: e.target.value }); return; }
  if (e.target.dataset.hut) {
    const def = tourDef();
    const huts = def.orte.map((_, i) => hutIndex(def, i));
    huts[+e.target.dataset.hut] = +e.target.value;
    changeChoice({ huts: { ...choice.huts, [def.id]: huts } });
    return;
  }
  if (e.target.id !== 'stages-all') return;
  showStages = e.target.checked;
  save('showStages', showStages);
  if (!showStages) closeProfile();
  applyStages(); buildStageList();
});
$('btn-stages').addEventListener('click', () => {
  const open = $('stages').hidden;
  $('stages').hidden = !open; $('legend').hidden = true; $('designs').hidden = true;
  // Beim ersten Öffnen die Tour gleich zeigen und ins Bild holen
  if (open && !showStages) {
    showStages = true; save('showStages', true);
    applyStages(); buildStageList(); fitTour();
  }
});
$('stages-close').addEventListener('click', () => { $('stages').hidden = true; });

function bbox(coords) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of coords) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return [[b[0], b[1]], [b[2], b[3]]];
}
function mapPadding() {
  const narrow = innerWidth < 700;
  const listOpen = !$('stages').hidden;
  const bottom = !$('profile').hidden ? $('profile').offsetHeight + 110 : 70;
  // Verdeckt die Liste am iPhone fast alles, die Karte darunter so ausrichten, als wäre sie schon geschlossen
  const top = narrow && listOpen && $('stages').offsetHeight < innerHeight * 0.5 ? $('stages').offsetHeight + 40 : 60;
  const left = !narrow && listOpen ? $('stages').offsetWidth + 40 : 40;
  // Bei kleinem Rest-Platz nicht mehr Rand verlangen, als die Karte hat
  const k = Math.min(1, (innerHeight - 80) / (top + bottom));
  return { top: top * k, right: 80, bottom: bottom * k, left };
}
function fitTour() {
  const all = stages.flatMap((f) => f.geometry.coordinates);
  if (all.length) map.fitBounds(bbox(all), { padding: mapPadding(), maxZoom: 13, duration: 800 });
}

// ---------- Etappe wählen + Höhenprofil ----------
function selectStage(nr, fit) {
  const f = stages.find((s) => s.properties.nr === nr);
  if (!f) return;
  selected = nr;
  if (!showStages) { showStages = true; save('showStages', true); }
  if (hiddenStages.has(nr)) { hiddenStages.delete(nr); save('hiddenStages', [...hiddenStages]); }
  applyStages(); buildStageList();
  // Auf schmalen Bildschirmen die Liste schließen, damit Karte und Profil Platz haben
  if (innerWidth < 700) $('stages').hidden = true;
  drawProfile(f);
  if (fit) map.fitBounds(bbox(f.geometry.coordinates), { padding: mapPadding(), maxZoom: 14, duration: 800 });
}
function closeProfile() {
  selected = null;
  $('profile').hidden = true;
  setCursor(null);
  applyStages(); buildStageList();
}
$('profile-close').addEventListener('click', closeProfile);

window.handleStageClick = (e) => {
  if (!map.getLayer('stage-hit')) return false;
  const pad = 6;
  const hits = map.queryRenderedFeatures([[e.point.x - pad, e.point.y - pad], [e.point.x + pad, e.point.y + pad]], { layers: ['stage-hit'] });
  if (!hits.length) return false;
  const nr = hits[0].properties.nr;
  if (nr === selected) return false;  // gewählte Etappe: normales Antippen (Wegdetails) zulassen
  selectStage(nr, false);
  return true;
};

function setCursor(lngLat) {
  const src = map.getSource('stage-cursor');
  if (src) src.setData({ type: 'FeatureCollection', features: lngLat ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: lngLat }, properties: {} }] : [] });
}

function niceStep(range, n) {
  const raw = range / n, p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw);
}

function drawProfile(f) {
  const p = f.properties;
  const prof = p.profil;                  // [[Meter ab Start, Höhe], …], gleich viele Punkte wie die Linie
  const coords = f.geometry.coordinates;
  const color = stageColor(p.nr);
  const via = p.via?.length && !(p.rund && p.via.length < 2) ? ` <span class="via">über ${p.via.map(esc).join(', ')}</span>` : '';
  $('profile-head').innerHTML = `<span class="nr" style="background:${color}">${p.nr}</span>
    <div><strong>${esc(stageTitle(p))}</strong>${via}
    <small>${fmtKm(p.km * 1000)} km · ↑ ${fmtM(p.up)} m · ↓ ${fmtM(p.down)} m · ${fmtTime(p.time)}${p.sac ? ' · bis ' + sacText(p) : ''}${p.hinweis ? ' · ⚠ ' + esc(p.hinweis) : ''}</small></div>
    <output id="profile-read"></output>`;
  $('profile').hidden = false;

  // In echten Bildschirmpunkten zeichnen, damit Schrift und Linien nicht verzerrt werden
  const W = Math.max(260, $('profile-chart').clientWidth), H = Math.round(Math.min(190, Math.max(110, innerHeight * 0.22)));
  const L = 46, R = 10, T = 12, B = 22;
  const maxD = prof[prof.length - 1][0];
  let lo = Math.min(...prof.map((q) => q[1])), hi = Math.max(...prof.map((q) => q[1]));
  const yStep = niceStep(Math.max(hi - lo, 200), 4);
  lo = Math.floor(lo / yStep) * yStep; hi = Math.ceil(hi / yStep) * yStep;
  const x = (d) => L + (d / maxD) * (W - L - R);
  const y = (e) => T + (1 - (e - lo) / (hi - lo)) * (H - T - B);
  const line = prof.map(([d, e], i) => `${i ? 'L' : 'M'}${x(d).toFixed(1)},${y(e).toFixed(1)}`).join('');
  const area = `${line}L${x(maxD).toFixed(1)},${H - B}L${L},${H - B}Z`;
  let grid = '';
  for (let e = lo; e <= hi + 0.1; e += yStep) {
    grid += `<line x1="${L}" x2="${W - R}" y1="${y(e)}" y2="${y(e)}" class="g"/><text x="${L - 6}" y="${y(e) + 4}" text-anchor="end">${fmtM(e)}</text>`;
  }
  const xStep = niceStep(maxD / 1000, 6) * 1000;
  for (let d = 0; d <= maxD + 1; d += xStep) {
    grid += `<line x1="${x(d)}" x2="${x(d)}" y1="${T}" y2="${H - B}" class="g"/><text x="${x(d)}" y="${H - 6}" text-anchor="middle">${(d / 1000).toLocaleString('de-DE')} km</text>`;
  }
  // Zwischenziele (Hütten) als senkrechte Marken
  let marks = '';
  for (const name of p.via || []) {
    const pt = tour.features.find((q) => q.geometry.type === 'Point' && q.properties.name === name);
    if (!pt) continue;
    let best = 0, bd = Infinity;
    coords.forEach(([cx, cy], i) => { const dd = (cx - pt.geometry.coordinates[0]) ** 2 + (cy - pt.geometry.coordinates[1]) ** 2; if (dd < bd) { bd = dd; best = i; } });
    const [d, e] = prof[best];
    marks += `<line x1="${x(d)}" x2="${x(d)}" y1="${y(e)}" y2="${H - B}" class="m"/><text x="${x(d)}" y="${Math.max(y(e) - 6, 22)}" text-anchor="middle" class="ml">${esc(name)}</text>`;
  }
  $('profile-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Höhenprofil Etappe ${p.nr}">
    <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}" stop-opacity=".08"/></linearGradient></defs>
    ${grid}<path d="${area}" fill="url(#pg)"/><path d="${line}" fill="none" stroke="${color}" stroke-width="2.5"/>
    ${marks}<g id="pc" visibility="hidden"><line id="pcur" class="cur" y1="${T}" y2="${H - B}" x1="0" x2="0"/><circle id="pdot" r="5" cx="0" cy="0" fill="${color}" stroke="#fff" stroke-width="2"/></g></svg>`;

  // Finger oder Maus auf dem Profil: Stelle auf der Karte zeigen
  const svg = $('profile-chart').querySelector('svg');
  const read = $('profile-read');
  const move = (ev) => {
    const r = svg.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * W;
    const d = Math.max(0, Math.min(maxD, ((px - L) / (W - L - R)) * maxD));
    let i = prof.findIndex((q) => q[0] >= d); if (i < 0) i = prof.length - 1;
    const [dd, e] = prof[i];
    svg.querySelector('#pc').setAttribute('visibility', 'visible');
    svg.querySelector('#pcur').setAttribute('x1', x(dd)); svg.querySelector('#pcur').setAttribute('x2', x(dd));
    svg.querySelector('#pdot').setAttribute('cx', x(dd)); svg.querySelector('#pdot').setAttribute('cy', y(e));
    read.textContent = `${fmtKm(dd)} km · ${fmtM(e)} m`;
    setCursor(coords[i]);
  };
  const leave = () => {
    svg.querySelector('#pc').setAttribute('visibility', 'hidden');
    read.textContent = '';
    setCursor(null);
  };
  svg.addEventListener('pointerdown', (ev) => { svg.setPointerCapture(ev.pointerId); move(ev); });
  svg.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' || svg.hasPointerCapture(ev.pointerId)) move(ev); });
  svg.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') leave(); });
}

// Bei Größenänderung (iPhone drehen) Profil neu zeichnen
let resizeTimer;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (selected && !$('profile').hidden) drawProfile(stages.find((s) => s.properties.nr === selected)); }, 150);
});

// ---------- Laden ----------
fetch(TOUR.file).then((r) => r.json()).then((data) => {
  tourData = data;
  buildTour();
  buildStageList();
  addStageLayers();
}).catch(() => showStatus('Etappen konnten nicht geladen werden.', 4000));
