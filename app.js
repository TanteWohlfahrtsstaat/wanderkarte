// Wanderkarte – Meilenstein 1: Karte, eigener Standort, Home-Bildschirm.
'use strict';

// Startansicht: Dolomiten (Sella / Gröden)
const START = { center: [11.80, 46.53], zoom: 11 };

const TOPO_ATTR = 'Karte: © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA), Daten: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende, SRTM';
const TRAILS_ATTR = 'Wanderwege: © <a href="https://hiking.waymarkedtrails.org">Waymarked Trails</a> (CC-BY-SA)';

// Kartenstile, die man mit dem Ebenen-Knopf durchschaltet.
// Ab Meilenstein 2 kommt hier unsere eigene Wanderkarte mit SAC-Farben dazu.
const STYLES = [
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
const lastView = loadSaved('view', START);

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
