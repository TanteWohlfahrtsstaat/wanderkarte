// Wanderkarte – Karte, eigener Standort, eigene Wanderkarte mit SAC-Skala.
'use strict';

// Startansicht: die Tour im Norden der Alta Via 1 mit allen Varianten, siehe etappen.js
const START_BOUNDS = [[11.975, 46.53], [12.145, 46.703]];

// Regionen mit eigener Wanderkarte. Dateien liegen im Ordner data/ (gebaut mit tools/build-region.sh).
const REGIONS = [
  {
    id: 'dolomiten',
    name: 'Dolomiten',
    bounds: [10.7, 46.1, 12.7, 46.9],
    files: { osm: 'dolomiten.pmtiles', contours: 'dolomiten-hoehenlinien.pmtiles', dem: 'dolomiten-dem.pmtiles', routes: 'dolomiten-routen.pmtiles' }
  }
];

// PMTiles: Kartendateien, die der Browser stückweise per Range-Request liest.
const pmtilesProtocol = new pmtiles.Protocol();
maplibregl.addProtocol('pmtiles', pmtilesProtocol.tile);

// ---------- Hilfsfunktionen ----------
const $ = (id) => document.getElementById(id);
let statusTimer;
function showStatus(text, ms = 3000) {
  const el = $('status');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function loadSaved(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* egal */ }
}

// ---------- Karte ----------
// Ansicht aus der Adresse (#zoom/breite/länge), sonst zuletzt gesehen, sonst Start
function viewFromHash() {
  const m = location.hash.match(/^#([\d.]+)\/([\d.-]+)\/([\d.-]+)$/);
  return m ? { zoom: +m[1], center: [+m[3], +m[2]] } : null;
}
// Beim Start immer die Route zeigen (außer ein Link gibt eine Ansicht vor)
const lastView = viewFromHash();

// Kartendesign: aus der Adresse (?design=…), sonst zuletzt gewählt, sonst Standard
const designParam = new URLSearchParams(location.search).get('design');
let design = THEMES[designParam] ? designParam : loadSaved('design', DEFAULT_THEME);
if (!THEMES[design]) design = DEFAULT_THEME;

const map = new maplibregl.Map({
  container: 'map',
  style: wanderStil(REGIONS[0], design),
  ...(lastView ? { center: lastView.center, zoom: lastView.zoom }
    : { bounds: START_BOUNDS, fitBoundsOptions: { padding: { top: 70, bottom: 70, left: 30, right: 80 } } }),
  maxZoom: 18,
  maxPitch: 80,
  attributionControl: false
});
// Maßstab in eigenem Platz unten in der Mitte, wo nichts anderes liegt
$('scale').appendChild(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 140 }).onAdd(map));
// Quellenangabe klein links unten, aufklappbar über das i
const attribution = new maplibregl.AttributionControl({ compact: true });
map.addControl(attribution, 'bottom-left');
map.once('load', () => attribution._container?.classList.remove('maplibregl-compact-show'));
// Drehen mit zwei Fingern (auch in 2D) und mit der Maus (rechte Taste)
map.touchZoomRotate.enable();
map.touchZoomRotate.enableRotation();
map.dragRotate.enable();

// Mac-Trackpad in Safari: Drehen und Zoomen kommen dort als "gesture"-Ereignisse,
// die MapLibre nicht kennt. Auf dem iPhone (Finger auf dem Bildschirm) macht das MapLibre selbst.
{
  const el = map.getContainer();
  let touches = 0, active = false, start = null, sawCtrlWheel = false;
  el.addEventListener('touchstart', (e) => { touches = e.touches.length; }, { passive: true });
  el.addEventListener('touchend', (e) => { touches = e.touches.length; }, { passive: true });
  el.addEventListener('touchcancel', (e) => { touches = e.touches.length; }, { passive: true });
  el.addEventListener('wheel', (e) => { if (active && e.ctrlKey) sawCtrlWheel = true; }, { capture: true, passive: true });
  el.addEventListener('gesturestart', (e) => {
    e.preventDefault();
    if (touches > 0) return;
    active = true; sawCtrlWheel = false;
    start = { bearing: map.getBearing(), zoom: map.getZoom() };
  });
  el.addEventListener('gesturechange', (e) => {
    e.preventDefault();
    if (!active) return;
    const opts = { bearing: start.bearing - e.rotation };
    if (!sawCtrlWheel) opts.zoom = start.zoom + Math.log2(e.scale);
    map.jumpTo(opts);
  });
  el.addEventListener('gestureend', (e) => { e.preventDefault(); active = false; });
}

// Kompass: zeigt nach Norden, Antippen dreht die Karte zurück
const needle = $('compass-needle');
function updateCompass() {
  const b = map.getBearing();
  needle.style.transform = `rotate(${-b}deg)`;
  $('btn-compass').classList.toggle('rotated', Math.abs(b) > 0.5);
}
map.on('rotate', updateCompass);
map.on('load', updateCompass);
$('btn-compass').addEventListener('click', () => map.easeTo({ bearing: 0, duration: 500 }));

// Symbole (Hütten, Wasser, ...) werden bei Bedarf gezeichnet, auch nach einem Stilwechsel.
map.on('styleimagemissing', (e) => {
  if (e.id.startsWith('ic-') || e.id.startsWith('pat-')) addWanderIcons(map);
});


// ---------- 3D-Ansicht (zuschaltbar) ----------
let show3d = loadSaved('show3d', false);
function applyTerrain() {
  map.setTerrain(show3d ? { source: 'terrain', exaggeration: 1.3 } : null);
}
function apply3d(animate) {
  applyTerrain();
  if (show3d) {
    map.setMaxZoom(15.5);
    map.easeTo({ pitch: 55, zoom: Math.min(map.getZoom(), 14), duration: animate ? 800 : 0 });
  } else {
    map.setMaxZoom(18);
    map.easeTo({ pitch: 0, bearing: 0, duration: animate ? 800 : 0 });
  }
  $('btn-3d').classList.toggle('active', show3d);
  $('btn-3d').setAttribute('aria-pressed', String(show3d));
}

// Kamera nie in oder unter das Gelände: prüft die Sichtlinie von der Kamera zur Kartenmitte.
// Liegt Gelände darüber, wird die Karte flacher gestellt, notfalls etwas herausgezoomt.
const CLEARANCE_M = 300;  // Mindestabstand der Kamera über Gelände und Kartenmitte
function cameraHitsTerrain() {
  const t = map.transform;
  if (!map.getTerrain() || !t.getCameraAltitude || !t.getCameraLngLat) return false;
  const camAlt = t.getCameraAltitude();
  const cam = t.getCameraLngLat();
  const ctr = map.getCenter();
  const ctrAlt = map.queryTerrainElevation(ctr) ?? t.elevation ?? 0;
  if (camAlt - ctrAlt < CLEARANCE_M) return true;
  for (let i = 0; i <= 8; i++) {
    const f = i / 10;
    const ll = [cam.lng + (ctr.lng - cam.lng) * f, cam.lat + (ctr.lat - cam.lat) * f];
    const ground = map.queryTerrainElevation(ll);
    if (ground == null) continue;
    const sight = camAlt + (ctrAlt - camAlt) * f;
    if (ground + CLEARANCE_M * (1 - f) > sight) return true;
  }
  return false;
}
let fixing = false;
function keepCameraAboveTerrain() {
  if (fixing || !show3d) return;
  fixing = true;
  try {
    for (let n = 0; n < 25 && cameraHitsTerrain(); n++) {
      if (map.getPitch() > 25) map.jumpTo({ pitch: map.getPitch() - 3 });
      else map.jumpTo({ zoom: map.getZoom() - 0.15 });
    }
  } catch { /* interne Kamera-Funktionen nicht verfügbar: nichts tun */ }
  fixing = false;
}
map.on('move', keepCameraAboveTerrain);
map.on('idle', keepCameraAboveTerrain);

$('btn-3d').addEventListener('click', () => {
  show3d = !show3d;
  save('show3d', show3d);
  apply3d(true);
  if (show3d) showStatus('3D: mit zwei Fingern schieben zum Neigen, drehen zum Drehen', 4000);
});
map.once('load', () => apply3d(false));
// Nach einem Designwechsel: Gelände, Ebenen und Standortkreis wieder herstellen
let restyling = false;
map.on('style.load', () => { if (restyling) { restyling = false; applyTerrain(); applyRoutes(); drawAccuracy(); } });

// ---------- Wegnummern der Wanderrouten (zuschaltbar) ----------
let showRoutes = loadSaved('showRoutes', false);
function applyRoutes() {
  for (const id of ['route-line', 'route-ref']) {
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', showRoutes ? 'visible' : 'none');
  }
  $('btn-routes').classList.toggle('active', showRoutes);
  $('btn-routes').setAttribute('aria-pressed', String(showRoutes));
}
$('btn-routes').addEventListener('click', () => {
  showRoutes = !showRoutes;
  save('showRoutes', showRoutes);
  applyRoutes();
  showStatus(showRoutes ? 'Wegnummern eingeblendet' : 'Wegnummern ausgeblendet');
  if (showRoutes && map.getZoom() < 11.5) showStatus('Wegnummern eingeblendet – zum Sehen etwas hineinzoomen', 4000);
});
map.once('load', applyRoutes);


// ---------- Kartendesign wählen ----------
function buildDesigns() {
  let html = '<h2>Kartendesign</h2><ul>';
  for (const [id, t] of Object.entries(THEMES)) {
    const sw = t.swatch.map((c) => `<i style="background:${c}"></i>`).join('');
    html += `<li><button class="design${id === design ? ' active' : ''}" data-design="${id}" aria-pressed="${id === design}" title="${t.desc}">
      <span class="chips">${sw}</span><span class="dtext"><strong>${t.name}</strong><small>${t.short}</small></span></button></li>`;
  }
  html += '</ul>';
  $('designs-body').innerHTML = html;
}
// Oberfläche (Knöpfe, Schrift, Legende, Infofenster) folgt dem Kartendesign, siehe style.css
function applyUiTheme() {
  document.documentElement.dataset.design = design;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = THEMES[design].uiColor || '#1f4d3a';
}
applyUiTheme();

function setDesign(id) {
  if (!THEMES[id] || id === design) return;
  design = id;
  save('design', id);
  restyling = true;
  map.setStyle(wanderStil(REGIONS[0], id), { diff: false });
  applyUiTheme();
  buildDesigns();
  buildLegend();
  showStatus('Kartendesign: ' + THEMES[id].name);
}
$('designs-body').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-design]');
  if (b) setDesign(b.dataset.design);
});
$('btn-design').addEventListener('click', () => { $('designs').hidden = !$('designs').hidden; $('legend').hidden = true; $('stages').hidden = true; });
$('designs-close').addEventListener('click', () => { $('designs').hidden = true; });
buildDesigns();

// ---------- Legende ----------
function buildLegend() {
  const rows = [1, 2, 3, 4, 5, 6, 0].map((k) =>
    `<li><span class="sw" style="background:${SAC[k].color}"></span>${SAC[k].name}</li>`).join('');
  $('legend-body').innerHTML = `
    <h2>Wege nach SAC-Skala</h2>
    <ul>${rows}
      <li><span class="sw" style="background:${VIA_FERRATA_COLOR}"></span>Klettersteig</li>
      <li><span class="sw" style="background:repeating-linear-gradient(90deg, ${SAC[2].color} 0 4px, transparent 4px 9px)"></span>gestrichelt: Spur schlecht sichtbar</li>
      <li><span class="sw" style="background:repeating-linear-gradient(90deg, ${currentTheme.track} 0 8px, transparent 8px 11px)"></span>Fahrweg / Forstweg</li>
    </ul>
    <p class="hint">Tippe auf einen Weg, eine Hütte oder einen Gipfel für Details.</p>`;
}
buildLegend();
$('btn-legend').addEventListener('click', () => { $('legend').hidden = !$('legend').hidden; $('designs').hidden = true; $('stages').hidden = true; });
$('legend-close').addEventListener('click', () => { $('legend').hidden = true; });

// ---------- Details beim Antippen ----------
const POI_NAMES = { hut: 'Hütte', bivouac: 'Biwak / Selbstversorgerhütte', shelter: 'Unterstand', water: 'Trinkwasser',
  spring: 'Quelle', lift_station: 'Liftstation', train: 'Bahnhof', bus: 'Haltestelle' };
const PATH_NAMES = { path: 'Pfad', footway: 'Fußweg', track: 'Fahrweg', steps: 'Treppe', bridleway: 'Reitweg',
  pedestrian: 'Fußgängerzone', via_ferrata: 'Klettersteig' };
const VIS_NAMES = { excellent: 'sehr gut', good: 'gut', intermediate: 'mittel', bad: 'schlecht', horrible: 'sehr schlecht', no: 'keine Spur' };
const LIFT_NAMES = { cable_car: 'Seilbahn', gondola: 'Gondelbahn', mixed_lift: 'Kombibahn', chair_lift: 'Sessellift',
  drag_lift: 'Schlepplift', 't-bar': 'Schlepplift', 'j-bar': 'Schlepplift', platter: 'Tellerlift' };

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const popup = new maplibregl.Popup({ closeButton: true, maxWidth: '280px', offset: 10 });

function describe(f) {
  const p = f.properties;
  const layer = f.sourceLayer;
  const rows = [];
  let title = '';
  if (layer === 'pois') {
    title = p.name || POI_NAMES[p.class] || 'Ort';
    rows.push(POI_NAMES[p.class] || '');
    if (p.ele) rows.push(`${p.ele} m`);
    if (p.opening_hours) rows.push(`Geöffnet: ${esc(p.opening_hours)}`);
    if (p.drinkable === 'no') rows.push('Kein Trinkwasser');
    if (p.phone) rows.push(`Tel. ${esc(p.phone)}`);
    if (p.website && /^https?:\/\//.test(p.website)) rows.push(`<a href="${esc(p.website)}" target="_blank" rel="noopener">Webseite</a>`);
  } else if (layer === 'peaks') {
    title = p.name || (p.class === 'saddle' ? 'Pass / Sattel' : 'Gipfel');
    if (p.ele) rows.push(`${p.ele} m`);
  } else if (layer === 'aerialways') {
    title = p.name || LIFT_NAMES[p.class] || 'Lift';
    rows.push(LIFT_NAMES[p.class] || '');
  } else if (layer === 'paths') {
    title = p.name || p.ref || PATH_NAMES[p.class] || 'Weg';
    if (p.ref && p.name) rows.push(`Nr. ${esc(p.ref)}`);
    rows.push(`<span class="sw" style="background:${p.via_ferrata || p.class === 'via_ferrata' ? VIA_FERRATA_COLOR : SAC[p.sac || 0].color}"></span>` +
      (p.via_ferrata || p.class === 'via_ferrata' ? `Klettersteig${p.vf_scale ? ' Grad ' + esc(p.vf_scale) : ''}` : (p.sac ? SAC[p.sac].name : 'Schwierigkeit nicht erfasst')));
    if (p.visibility) rows.push(`Wegspur: ${VIS_NAMES[p.visibility] || esc(p.visibility)}`);
    if (title !== PATH_NAMES[p.class]) rows.push(PATH_NAMES[p.class] || '');
  }
  return `<strong>${esc(title)}</strong>` + rows.filter(Boolean).map((r) => `<div>${r}</div>`).join('');
}

// Maus über Wegen (Mac/PC): Kurzinfo wie in der Legende. Auf dem iPhone gibt es kein Hover, dort gilt Antippen.
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: 'hover-tip', offset: 14, maxWidth: '260px' });
  const hoverLayers = ['via-ferrata', 'path', 'track', 'route-ref', 'pois', 'peaks', 'aerialway'];
  let last = '';
  map.on('mousemove', (e) => {
    const pad = 6;
    const box = [[e.point.x - pad, e.point.y - pad], [e.point.x + pad, e.point.y + pad]];
    const hits = map.queryRenderedFeatures(box, { layers: hoverLayers.filter((l) => map.getLayer(l)) });
    if (!hits.length) {
      map.getCanvas().style.cursor = '';
      if (last) { tip.remove(); last = ''; }
      return;
    }
    hits.sort((a, b) => hoverLayers.indexOf(a.layer.id) - hoverLayers.indexOf(b.layer.id));
    // Wegnummer-Schild: zeigt die Nummern, sonst den Weg selbst beschreiben
    const f = hits[0];
    const html = f.layer.id === 'route-ref'
      ? `<strong>Wanderroute ${esc(f.properties.refs)}</strong>`
      : describe(f);
    map.getCanvas().style.cursor = 'pointer';
    tip.setLngLat(e.lngLat);
    if (html !== last) { tip.setHTML(html); last = html; }
    if (!tip.isOpen()) tip.addTo(map);
  });
  map.getCanvas().addEventListener('mouseleave', () => { tip.remove(); last = ''; });
}

map.on('click', (e) => {
  // Antippen einer Etappe öffnet ihr Höhenprofil (etappen.js)
  if (window.handleStageClick && window.handleStageClick(e)) { popup.remove(); return; }
  const pad = 12;
  const box = [[e.point.x - pad, e.point.y - pad], [e.point.x + pad, e.point.y + pad]];
  const order = ['pois', 'peaks', 'aerialway', 'via-ferrata', 'path', 'track'];
  const hits = map.queryRenderedFeatures(box, { layers: order.filter((l) => map.getLayer(l)) });
  if (!hits.length) { popup.remove(); return; }
  hits.sort((a, b) => order.indexOf(a.layer.id) - order.indexOf(b.layer.id));
  popup.setLngLat(e.lngLat).setHTML(describe(hits[0])).addTo(map);
});

// ---------- Standort ----------
let position = null;     // letzte bekannte Position
let follow = false;      // Karte folgt dem Standort
let watchId = null;
const dot = document.createElement('div');
dot.className = 'me-dot';
const meMarker = new maplibregl.Marker({ element: dot });

function startWatch() {
  if (!('geolocation' in navigator)) {
    showStatus('Dieses Gerät kann keinen Standort liefern.', 5000);
    return;
  }
  if (watchId !== null) return;
  showStatus('Suche Standort …', 0);
  watchId = navigator.geolocation.watchPosition(onPosition, onPositionError, {
    enableHighAccuracy: true,
    maximumAge: 5000,
    timeout: 30000
  });
}

function onPosition(pos) {
  const first = position === null;
  const { longitude, latitude, accuracy } = pos.coords;
  position = { lng: longitude, lat: latitude, accuracy };
  meMarker.setLngLat([longitude, latitude]).addTo(map);
  drawAccuracy();
  if (first) $('status').classList.remove('show');
  // Zum Standort springen nur, wenn er über den Standort-Knopf angefordert wurde
  if (first && follow) {
    map.flyTo({ center: [longitude, latitude], zoom: Math.max(map.getZoom(), 15) });
  } else if (follow) {
    map.easeTo({ center: [longitude, latitude], duration: 500 });
  }
}

function onPositionError(err) {
  const texts = {
    1: 'Standort nicht erlaubt. In Safari: aA-Symbol → Website-Einstellungen → Standort erlauben.',
    2: 'Standort gerade nicht verfügbar.',
    3: 'Standortsuche dauert zu lange, versuche es weiter …'
  };
  showStatus(texts[err.code] || 'Standortfehler.', 6000);
  if (err.code === 1) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }
}

// Genauigkeitskreis als Kartenebene
function drawAccuracy() {
  if (!position || !map.isStyleLoaded()) return;
  const data = circle([position.lng, position.lat], position.accuracy);
  const src = map.getSource('accuracy');
  if (src) { src.setData(data); return; }
  map.addSource('accuracy', { type: 'geojson', data });
  map.addLayer({ id: 'accuracy-fill', type: 'fill', source: 'accuracy', paint: { 'fill-color': '#1c6ef2', 'fill-opacity': 0.12 } });
  map.addLayer({ id: 'accuracy-line', type: 'line', source: 'accuracy', paint: { 'line-color': '#1c6ef2', 'line-opacity': 0.4, 'line-width': 1 } });
}

function circle([lng, lat], radiusM, steps = 48) {
  const coords = [];
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos(lat * Math.PI / 180));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    coords.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [coords] }, properties: {} };
}

$('btn-locate').addEventListener('click', () => {
  startWatch();
  follow = !follow;
  $('btn-locate').classList.toggle('active', follow);
  // Ist der Standort schon bekannt, sofort hinfliegen, sonst sobald er da ist
  if (follow && position) map.flyTo({ center: [position.lng, position.lat], zoom: Math.max(map.getZoom(), 15) });
});

// Wer die Karte selbst verschiebt, beendet das Mitfolgen.
map.on('dragstart', () => {
  if (follow) {
    follow = false;
    $('btn-locate').classList.remove('active');
  }
});

// Safari fragt nach dem Standort erst nach einer Berührung zuverlässig,
// deshalb starten wir beim ersten Antippen der Karte.
map.once('click', startWatch);
startWatch();

// ---------- Offline-Grundlage ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
