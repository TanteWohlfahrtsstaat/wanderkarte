// Wanderkarte – Karte, eigener Standort, eigene Wanderkarte mit SAC-Skala.
'use strict';

// Startansicht: Dolomiten (Sella / Gröden)
const START = { center: [11.80, 46.53], zoom: 11 };

const TOPO_ATTR = 'Karte: © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA), Daten: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende, SRTM';
const TRAILS_ATTR = 'Wanderwege: © <a href="https://hiking.waymarkedtrails.org">Waymarked Trails</a> (CC-BY-SA)';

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

// Kartenstile, die man mit dem Ebenen-Knopf durchschaltet.
const STYLES = [
  { name: 'Wanderkarte Dolomiten (SAC-Skala)', style: wanderStil(REGIONS[0]), own: true },
  {
    name: 'Topokarte mit Wanderrouten',
    style: rasterStyle([
      { id: 'topo', tiles: ['https://a.tile.opentopomap.org/{z}/{x}/{y}.png', 'https://b.tile.opentopomap.org/{z}/{x}/{y}.png', 'https://c.tile.opentopomap.org/{z}/{x}/{y}.png'], maxzoom: 17, attribution: TOPO_ATTR },
      { id: 'trails', tiles: ['https://tile.waymarkedtrails.org/hiking/{z}/{x}/{y}.png'], maxzoom: 18, attribution: TRAILS_ATTR }
    ])
  },
  {
    name: 'Topokarte',
    style: rasterStyle([
      { id: 'topo', tiles: ['https://a.tile.opentopomap.org/{z}/{x}/{y}.png', 'https://b.tile.opentopomap.org/{z}/{x}/{y}.png', 'https://c.tile.opentopomap.org/{z}/{x}/{y}.png'], maxzoom: 17, attribution: TOPO_ATTR }
    ])
  }
];

function rasterStyle(layers) {
  const style = { version: 8, sources: {}, layers: [] };
  for (const l of layers) {
    style.sources[l.id] = { type: 'raster', tiles: l.tiles, tileSize: 256, maxzoom: l.maxzoom, attribution: l.attribution };
    style.layers.push({ id: l.id, type: 'raster', source: l.id });
  }
  return style;
}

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
let styleIndex = loadSaved('styleIndex', 0) % STYLES.length;
// Ansicht aus der Adresse (#zoom/breite/länge), sonst zuletzt gesehen, sonst Start
function viewFromHash() {
  const m = location.hash.match(/^#([\d.]+)\/([\d.-]+)\/([\d.-]+)$/);
  return m ? { zoom: +m[1], center: [+m[3], +m[2]] } : null;
}
const lastView = viewFromHash() || loadSaved('view', START);

const map = new maplibregl.Map({
  container: 'map',
  style: STYLES[styleIndex].style,
  center: lastView.center,
  zoom: lastView.zoom,
  maxZoom: 18,
  attributionControl: { compact: true }
});
map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
map.addControl(new maplibregl.NavigationControl({ showZoom: false, visualizePitch: true }), 'top-left');

// Symbole (Hütten, Wasser, ...) werden bei Bedarf gezeichnet, auch nach einem Stilwechsel.
map.on('styleimagemissing', (e) => {
  if (e.id.startsWith('ic-')) addWanderIcons(map);
});

map.on('moveend', () => {
  const c = map.getCenter();
  save('view', { center: [c.lng, c.lat], zoom: map.getZoom() });
});

$('btn-layer').addEventListener('click', () => {
  styleIndex = (styleIndex + 1) % STYLES.length;
  save('styleIndex', styleIndex);
  map.setStyle(STYLES[styleIndex].style);
  map.once('styledata', drawAccuracy);
  showStatus(STYLES[styleIndex].name);
  updateOwnButtons();
  map.once('styledata', applyRoutes);
});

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
map.on('load', applyRoutes);

function updateOwnButtons() {
  $('btn-legend').hidden = !STYLES[styleIndex].own;
  $('btn-routes').hidden = !STYLES[styleIndex].own;
}
updateOwnButtons();

// ---------- Legende ----------
function buildLegend() {
  const rows = [1, 2, 3, 4, 5, 6, 0].map((k) =>
    `<li><span class="sw" style="background:${SAC[k].color}"></span>${SAC[k].name}</li>`).join('');
  $('legend-body').innerHTML = `
    <h2>Wege nach SAC-Skala</h2>
    <ul>${rows}
      <li><span class="sw" style="background:${VIA_FERRATA_COLOR}"></span>Klettersteig</li>
      <li><span class="sw dash"></span>gestrichelt: Spur schlecht sichtbar</li>
      <li><span class="sw track"></span>Fahrweg / Forstweg</li>
    </ul>
    <p class="hint">Tippe auf einen Weg, eine Hütte oder einen Gipfel für Details.</p>`;
}
buildLegend();
$('btn-legend').addEventListener('click', () => { $('legend').hidden = !$('legend').hidden; });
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
    rows.push(PATH_NAMES[p.class] || '');
  }
  return `<strong>${esc(title)}</strong>` + rows.filter(Boolean).map((r) => `<div>${r}</div>`).join('');
}

map.on('click', (e) => {
  if (!STYLES[styleIndex].own) return;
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
  if (first) {
    $('status').classList.remove('show');
    map.flyTo({ center: [longitude, latitude], zoom: Math.max(map.getZoom(), 14) });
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
  if (position) {
    follow = !follow;
    $('btn-locate').classList.toggle('active', follow);
    if (follow) map.flyTo({ center: [position.lng, position.lat], zoom: Math.max(map.getZoom(), 15) });
  }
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
