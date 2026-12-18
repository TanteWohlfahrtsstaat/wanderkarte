// Kartenstil der eigenen Wanderkarte (MapLibre-Style), in mehreren Designs.
// Alle Designs nutzen dieselben Ebenen und Inhalte; sie unterscheiden sich nur in Farben,
// Schriften, Relief und Linienstärken. So bleibt jede Variante eine vollwertige Wanderkarte.
// Wege sind nach SAC-Skala eingefärbt, angelehnt an die Wegmarkierungen in den Alpen:
// T1 gelb, T2–T3 rot, T4–T6 blau, unbekannt grau.
'use strict';

const SAC_NAMES = {
  0: 'ohne Angabe',
  1: 'T1 Wandern',
  2: 'T2 Bergwandern',
  3: 'T3 anspruchsvolles Bergwandern',
  4: 'T4 Alpinwandern',
  5: 'T5 anspruchsvolles Alpinwandern',
  6: 'T6 schwieriges Alpinwandern'
};

const NOTO = { regular: ['Noto Sans Regular'], bold: ['Noto Sans Bold'], italic: ['Noto Sans Italic'] };

// ---------- Designs ----------
// sac: Farben für [ohne Angabe, T1, T2, T3, T4, T5, T6]
const THEMES = {
  standard: {
    name: 'Standard',
    short: 'Die bisherige Wanderkarte',
    group: 'bisher',
    desc: 'Die bisherige Wanderkarte.',
    swatch: ['#f3f0e6', '#c6ddb6', '#a57c52', '#e03131'],
    font: NOTO,
    bg: '#f3f0e6',
    land: { forest: '#c6ddb6', scrub: '#d7e5c2', grass: '#e5edd3', rock: '#e2ddd5', scree: '#ebe6dc', glacier: '#eaf4fb', wetland: '#d9eae6', residential: '#e7e1d8', quarry: '#ddd6cc' },
    glacierLine: '#7fb6dc',
    hillshade: { exag: [0.5, 0.3], shadow: '#5c574d', highlight: '#ffffff', accent: '#5a5248' },
    water: '#9fcbea', waterway: '#6faedb',
    contour: '#a57c52', contourOpacity: [0.45, 0.75], contourWidth: [0.6, 1.1], contourLabel: '#8a6640', contourLabelHalo: '#f3f0e6',
    building: '#c9bfb2', buildingLine: '#a99d8f',
    road: { casing: '#9a9187', motorway: '#f7c873', primary: '#fbe08a', minor: '#ffffff' }, rail: '#55504a',
    routeLine: '#ff8a3d', routeOpacity: 0.35,
    pathCasing: '#ffffff', pathCasingOpacity: 0.85, pathWidth: 1,
    sac: ['#6b6b6b', '#e8a400', '#e03131', '#a51d2d', '#1c7ed6', '#2b3fb0', '#111111'],
    viaFerrata: '#8b2fc9', track: '#8c6d46',
    text: { path: '#3d3a33', place: '#2e2b26', peak: '#4a3b2a', poi: '#1f4d3a', lift: '#222222', halo: '#ffffff', placeHalo: 'rgba(255,255,255,0.85)' },
    aerialway: '#222222',
    shield: { border: '#b3261e', fill: '#ffffff', text: '#b3261e' },
    icons: { ring: '#ffffff', hut: '#c0392b', bivouac: '#7a5230', water: '#1c7ed6', spring: '#4dabf7', transit: '#2f9e44', lift: '#222222', peak: '#4a3b2a', mark: '#ffffff' },
    sky: { 'sky-color': '#a9cbe8', 'horizon-color': '#e8eef2', 'fog-color': '#f3f0e6', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85 }
  },

  // ---- Entwurf 1 (klassisch): kräftiges Schräglicht-Relief wie auf Landeskarten ----
  relief: {
    name: 'Relief',
    short: 'Landeskarte mit plastischem Schräglicht-Relief',
    group: 'klassisch',
    desc: 'Klassische Landeskarte: kräftiges, blaugraues Schräglicht-Relief mit warmen Lichtseiten. Berge wirken plastisch, Wege bleiben klar.',
    swatch: ['#f7f4ea', '#4a5a70', '#cfe3b5', '#e03131'],
    font: NOTO,
    bg: '#f7f4ea',
    land: { forest: '#cfe3b5', scrub: '#dce8c4', grass: '#eef1da', rock: '#ebe7df', scree: '#f0ede6', glacier: '#f2f8fc', wetland: '#d8ebe8', residential: '#ebe3d6', quarry: '#e4ddd2' },
    glacierLine: '#5d9fd0',
    hillshade: { exag: [0.5, 0.32], shadow: '#41536b', highlight: '#fffbe8', accent: '#56627a' },
    relief: { stops: [[600, '#dfe9cf'], [1400, '#eef0d8'], [2200, '#f5efdf'], [2800, '#f8f5ef']], opacity: 0.5 },
    water: '#a9d3f0', waterway: '#4b97cc', waterOutline: '#5aa0d2',
    contour: '#a2784a', contourOpacity: [0.4, 0.75], contourWidth: [0.55, 1.05], contourLabel: '#8a6640', contourLabelHalo: '#f7f4ea',
    building: '#a89e94', buildingLine: '#7b736b',
    road: { casing: '#857e76', motorway: '#f2b06e', primary: '#f7d88a', minor: '#ffffff' }, rail: '#3f3b37',
    routeLine: '#ff8a3d', routeOpacity: 0.3,
    pathCasing: '#ffffff', pathCasingOpacity: 0.9, pathWidth: 1,
    sac: ['#6b6b6b', '#e6a100', '#e03131', '#a51d2d', '#1c7ed6', '#2b3fb0', '#111111'],
    viaFerrata: '#8b2fc9', track: '#7d6142',
    text: { path: '#3d3a33', place: '#1f1d1a', peak: '#3a2f22', poi: '#1f4d3a', lift: '#222222', halo: '#ffffff', placeHalo: 'rgba(255,255,255,0.9)' },
    aerialway: '#1b1b1b',
    shield: { border: '#b3261e', fill: '#ffffff', text: '#b3261e' },
    icons: { ring: '#ffffff', hut: '#c0392b', bivouac: '#7a5230', water: '#1c7ed6', spring: '#4dabf7', transit: '#2f9e44', lift: '#222222', peak: '#3a2f22', mark: '#ffffff' },
    sky: { 'sky-color': '#9cc3e6', 'horizon-color': '#eef2f2', 'fog-color': '#f7f4ea', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85 }
  },

  // ---- Entwurf 2 (klassisch): Alpenvereins-Optik mit dichten Höhenlinien und Felszeichnung ----
  topo: {
    name: 'Höhenlinien',
    short: 'Wie eine gedruckte Alpenvereinskarte',
    group: 'klassisch',
    desc: 'Wie eine gedruckte Alpenvereinskarte: helles Papier, kräftige braune Höhenlinien, Fels grau schraffiert, Gletscher mit blauen Linien. Gelände liest man an den Linien ab.',
    swatch: ['#fffdf7', '#8f5a2a', '#b5d696', '#e03131'],
    font: NOTO,
    bg: '#fffdf7',
    land: { forest: '#b9d99a', scrub: '#d4e6b8', grass: '#f4f7e8', rock: '#e9e6e2', scree: '#f1efeb', glacier: '#e4f2fb', wetland: '#d3ebe6', residential: '#f0e6da', quarry: '#e4ddd2' },
    landPattern: { rock: 'pat-rock', scree: 'pat-scree' },
    glacierLine: '#2f7fc1', glacierSolid: true,
    hillshade: { exag: [0.3, 0.18], shadow: '#6b6358', highlight: '#ffffff', accent: '#6b6358' },
    water: '#a5d1f2', waterway: '#2f7fc1', waterOutline: '#2f7fc1',
    contour: '#8f5a2a', contourOpacity: [0.65, 0.95], contourWidth: [0.6, 1.4], contourLabel: '#7a4b20', contourLabelHalo: '#fffdf7', contourLabelZoom: 12.5,
    building: '#5e5751', buildingLine: '#3b3632',
    road: { casing: '#4a4540', motorway: '#e8793a', primary: '#f2c14e', minor: '#ffffff' }, rail: '#2b2825',
    routeLine: '#ff8a3d', routeOpacity: 0.3,
    pathCasing: '#ffffff', pathCasingOpacity: 0.95, pathWidth: 1.1,
    sac: ['#6b6b6b', '#e8a400', '#e03131', '#a51d2d', '#1c7ed6', '#2b3fb0', '#111111'],
    viaFerrata: '#8b2fc9', track: '#6b4f30',
    text: { path: '#2b2925', place: '#111111', peak: '#4a2e14', poi: '#1f4d3a', lift: '#111111', halo: '#ffffff', placeHalo: 'rgba(255,255,255,0.9)', water: '#1f5f99' },
    aerialway: '#111111',
    shield: { border: '#b3261e', fill: '#ffffff', text: '#b3261e' },
    icons: { ring: '#ffffff', hut: '#c0392b', bivouac: '#7a5230', water: '#1c7ed6', spring: '#4dabf7', transit: '#2f9e44', lift: '#111111', peak: '#4a2e14', mark: '#ffffff' },
    sky: { 'sky-color': '#a9cbe8', 'horizon-color': '#f4f6f6', 'fog-color': '#fffdf7', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85 }
  },

  // ---- Entwurf 3 (originell): Nachtkarte mit leuchtenden Wegen ----
  nacht: {
    name: 'Nachtwanderung',
    short: 'Dunkel, Wege leuchten in SAC-Farben',
    group: 'originell',
    desc: 'Dunkle Karte für Dämmerung, Hüttenabend und Akku-Sparen: Gelände als feines Leuchtrelief, Wege glühen in ihren SAC-Farben. T6 erscheint hier weiß statt schwarz.',
    swatch: ['#0e1316', '#2f8f83', '#ffd43b', '#ff5c5c'],
    font: NOTO,
    bg: '#0e1316',
    land: { forest: '#13241c', scrub: '#172a20', grass: '#141d18', rock: '#1b1d20', scree: '#1d2023', glacier: '#1b2b38', wetland: '#122626', residential: '#1d1b19', quarry: '#201e1c' },
    glacierLine: '#5fb7ff',
    hillshade: { exag: [0.7, 0.5], shadow: '#000000', highlight: '#5d7380', accent: '#000000', method: 'multidirectional', directions: [315, 45, 270], highlights: ['#4f6672', '#33444d', '#2a383f'], shadows: ['#000000', '#05080a', '#020304'] },
    water: '#0d3550', waterway: '#2f86c7', waterOutline: '#2f86c7',
    contour: '#3fc1ae', contourOpacity: [0.18, 0.38], contourWidth: [0.5, 0.9], contourLabel: '#5fd4c1', contourLabelHalo: '#0e1316',
    building: '#3a3631', buildingLine: '#57514a',
    road: { casing: '#0b0e10', motorway: '#7a6a4a', primary: '#5d5545', minor: '#4a5156' }, rail: '#8a8f94',
    routeLine: '#ffa94d', routeOpacity: 0.22,
    pathCasing: '#0b0f12', pathCasingOpacity: 0.9, pathWidth: 1.15, glow: true,
    sac: ['#9aa3a8', '#ffd43b', '#ff6b6b', '#ff2f6d', '#4dabf7', '#8c9bff', '#f1f3f5'],
    viaFerrata: '#e599f7', track: '#b08d5e',
    text: { path: '#d9e2e6', place: '#f1f3f5', peak: '#ffe8b0', poi: '#a5f0d8', lift: '#d0d6da', halo: '#0b0f12', placeHalo: 'rgba(11,15,18,0.9)', water: '#74c0fc' },
    aerialway: '#e9ecef',
    shield: { border: '#ff6b6b', fill: '#1b1215', text: '#ffb3b3' },
    icons: { ring: '#0b0f12', hut: '#ff6b5b', bivouac: '#c08552', water: '#339af0', spring: '#74c0fc', transit: '#40c057', lift: '#ced4da', peak: '#ffe8b0', mark: '#0b0f12' },
    sky: { 'sky-color': '#05080c', 'horizon-color': '#1c2a3a', 'fog-color': '#0e1316', 'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.5, 'fog-ground-blend': 0.8 }
  },

  // ---- Entwurf 4 (originell): Höhenschichten wie gestapelter Karton ----
  schichten: {
    name: 'Höhenschichten',
    short: 'Jede 250-m-Stufe eine eigene Farbe',
    group: 'originell',
    desc: 'Plakativ wie ein Schichtmodell aus Karton: jede 250-Meter-Stufe hat eine eigene flächige Farbe, von Talgrün über Salbei und Stein bis Fliederweiß. Man sieht sofort, wie hoch man ist.',
    swatch: ['#7fa38b', '#c9cfb6', '#dcd4e2', '#e03131'],
    font: { regular: ['Barlow Condensed Medium'], bold: ['Barlow Condensed SemiBold'], italic: ['Barlow Condensed Medium'] },
    upperPlaces: true, letterSpacing: 0.12,
    bg: '#c9cfb6',
    land: { forest: '#2f5a3c', scrub: '#3f6a46', grass: '#e9efd9', rock: '#ffffff', scree: '#ffffff', glacier: '#ffffff', wetland: '#7fb7b0', residential: '#e7d9c4', quarry: '#e0d6c8' },
    landOpacity: { forest: 0.0, scrub: 0.0, grass: 0, rock: 0.0, scree: 0.0, glacier: 0.85, wetland: 0.5, residential: 0.6, quarry: 0.5 },
    landPattern: { forest: 'pat-dots', scrub: 'pat-dots-sparse', rock: 'pat-hatch', scree: 'pat-stipple' },
    glacierLine: '#3b82c4',
    relief: {
      stepped: true, opacity: 1,
      stops: [[0, '#4f7d5c'], [1000, '#6a9468'], [1250, '#86a873'], [1500, '#a6ba82'], [1750, '#c3c995'], [2000, '#d9d2a6'],
        [2250, '#dfcdb3'], [2500, '#d9c5c3'], [2750, '#d1c5da'], [3000, '#e4def0'], [3250, '#f8f6fb']]
    },
    hillshade: { exag: [0.35, 0.25], shadow: '#3a3550', highlight: '#fffdf5', accent: '#3a3550' },
    water: '#5aa7c9', waterway: '#3d8fb8', waterOutline: '#2f7da6',
    contour: '#40463e', contourOpacity: [0.16, 0.5], contourWidth: [0.4, 1.0], contourLabel: '#2f342d', contourLabelHalo: 'rgba(255,255,255,0.6)',
    building: '#3f3a36', buildingLine: '#2a2724',
    road: { casing: '#3a3632', motorway: '#f2efe8', primary: '#f2efe8', minor: '#f7f5f0' }, rail: '#2a2724',
    routeLine: '#ff8a3d', routeOpacity: 0.35,
    pathCasing: '#fbfaf6', pathCasingOpacity: 1, pathWidth: 1.25,
    sac: ['#5c5c5c', '#f0a800', '#e03131', '#a51d2d', '#1c6fd6', '#2b3fb0', '#111111'],
    viaFerrata: '#8b2fc9', track: '#5b4330',
    text: { path: '#1d1f1c', place: '#121412', peak: '#1d1f1c', poi: '#1f3d30', lift: '#121412', halo: 'rgba(255,255,255,0.85)', placeHalo: 'rgba(255,255,255,0.85)' },
    aerialway: '#121412',
    shield: { border: '#121412', fill: '#ffffff', text: '#121412' },
    icons: { ring: '#ffffff', hut: '#d9480f', bivouac: '#6b4a2b', water: '#1c7ed6', spring: '#4dabf7', transit: '#2b8a3e', lift: '#121412', peak: '#121412', mark: '#ffffff' },
    sky: { 'sky-color': '#f2d3a5', 'horizon-color': '#f7efe2', 'fog-color': '#e7e2ec', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85 }
  },

  // ---- Entwurf 5 (originell): alte Expeditionskarte, Kupferstich auf Papier ----
  expedition: {
    name: 'Expedition',
    short: 'Alte Karte auf Papier, Sepia und Tinte',
    group: 'originell',
    desc: 'Wie eine Karte aus dem Expeditionsarchiv: Papierstruktur, Sepia-Relief, Tinte statt Druckfarbe, Garamond-Schrift. Die SAC-Farben bleiben erhalten, nur als Tintentöne.',
    swatch: ['#efe3c6', '#6b4a2b', '#9fb3a0', '#c2381f'],
    font: { regular: ['EB Garamond Regular'], bold: ['EB Garamond SemiBold'], italic: ['EB Garamond Italic'] },
    upperPlaces: true, letterSpacing: 0.18, textScale: 1.15,
    bg: '#efe3c6', bgPattern: 'pat-paper',
    land: { forest: '#c4c79a', scrub: '#d3d1a8', grass: '#e7dcbc', rock: '#e5d6b8', scree: '#e9dcc0', glacier: '#e6ece4', wetland: '#c9d4bf', residential: '#e2cfae', quarry: '#dccaa8' },
    landOpacity: { forest: 0.75, scrub: 0.6, grass: 0.5, rock: 0.5, scree: 0.4, glacier: 0.9, wetland: 0.6, residential: 0.7, quarry: 0.6 },
    landPattern: { forest: 'pat-trees', rock: 'pat-hatch-ink', scree: 'pat-stipple-ink' },
    glacierLine: '#4e7f8c', glacierSolid: false,
    hillshade: { exag: [0.45, 0.32], shadow: '#4a2f17', highlight: '#fff6dc', accent: '#3d2814', method: 'igor' },
    water: '#a9c2b4', waterway: '#4f7f7a', waterOutline: '#4f7f7a',
    contour: '#7a4e25', contourOpacity: [0.35, 0.6], contourWidth: [0.5, 1.0], contourLabel: '#6b4220', contourLabelHalo: '#efe3c6',
    building: '#6b4a2b', buildingLine: '#3d2814',
    road: { casing: '#4a3220', motorway: '#e8c38a', primary: '#f0dcb0', minor: '#f5ead2' }, rail: '#2e1f12',
    routeLine: '#b5651d', routeOpacity: 0.3,
    pathCasing: '#f6edd6', pathCasingOpacity: 0.85, pathWidth: 1.05,
    sac: ['#7d6e5c', '#c98a0b', '#c2381f', '#7e1a1a', '#2a5d8f', '#23306b', '#1a1410'],
    viaFerrata: '#6d2c7a', track: '#6b4a2b',
    text: { path: '#3d2814', place: '#2a1a0d', peak: '#3d2814', poi: '#2f3d24', lift: '#2a1a0d', halo: '#f3e9d0', placeHalo: 'rgba(243,233,208,0.9)', water: '#3f6f6a' },
    aerialway: '#2a1a0d',
    shield: { border: '#7e1a1a', fill: '#f6edd6', text: '#7e1a1a' },
    icons: { ring: '#f6edd6', hut: '#9c2a17', bivouac: '#6b4a2b', water: '#2a5d8f', spring: '#4f7f9a', transit: '#3e5f2a', lift: '#2a1a0d', peak: '#3d2814', mark: '#f6edd6' },
    sky: { 'sky-color': '#d9c9a3', 'horizon-color': '#efe3c6', 'fog-color': '#efe3c6', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85 }
  }
};

const DEFAULT_THEME = 'standard';

// Aktuelles Design (für Legende und Infofenster)
let currentTheme = THEMES[DEFAULT_THEME];
const SAC = {};
function setSacFromTheme(t) {
  for (let k = 0; k <= 6; k++) SAC[k] = { name: SAC_NAMES[k], color: t.sac[k] };
}
setSacFromTheme(currentTheme);
let VIA_FERRATA_COLOR = currentTheme.viaFerrata;

function sacColor(t) {
  return ['match', ['get', 'sac'],
    1, t.sac[1], 2, t.sac[2], 3, t.sac[3],
    4, t.sac[4], 5, t.sac[5], 6, t.sac[6],
    t.sac[0]];
}

const LAND_CLASSES = ['forest', 'scrub', 'grass', 'rock', 'scree', 'glacier', 'wetland', 'residential', 'quarry'];

function wanderStil(region, themeId = DEFAULT_THEME) {
  const t = THEMES[themeId] || THEMES[DEFAULT_THEME];
  currentTheme = t;
  setSacFromTheme(t);
  VIA_FERRATA_COLOR = t.viaFerrata;

  const base = new URL('data/', location.href).href;
  const src = (file) => 'pmtiles://' + base + file;
  const F = t.font;
  const ts = t.textScale || 1;
  const pw = t.pathWidth || 1;
  const ls = t.letterSpacing || 0;
  const placeText = t.upperPlaces ? ['upcase', ['get', 'name']] : ['get', 'name'];
  const match = (obj, fallback) => ['match', ['get', 'class'], ...LAND_CLASSES.flatMap((k) => [k, obj[k] ?? fallback]), fallback];

  const layers = [];
  const add = (l) => layers.push(l);

  if (t.bgPattern) add({ id: 'background', type: 'background', paint: { 'background-pattern': t.bgPattern } });
  else add({ id: 'background', type: 'background', paint: { 'background-color': t.bg } });

  // Höhenfarben (nur in einigen Designs)
  if (t.relief) {
    const stops = [];
    t.relief.stops.forEach(([e, c], i) => {
      if (t.relief.stepped && i > 0) stops.push(e - 1, t.relief.stops[i - 1][1]);
      stops.push(e, c);
    });
    add({ id: 'relief', type: 'color-relief', source: 'dem',
      paint: { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], ...stops], 'color-relief-opacity': t.relief.opacity } });
  }

  // Flächen
  add({ id: 'landcover', type: 'fill', source: 'osm', 'source-layer': 'landcover',
    paint: { 'fill-color': match(t.land, t.bg), 'fill-opacity': t.landOpacity ? match(t.landOpacity, 1) : 1 } });
  if (t.landPattern) {
    for (const [cls, pat] of Object.entries(t.landPattern)) {
      add({ id: 'landcover-pattern-' + cls, type: 'fill', source: 'osm', 'source-layer': 'landcover', minzoom: 10,
        filter: ['==', ['get', 'class'], cls], paint: { 'fill-pattern': pat, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0.4, 13, 1] } });
    }
  }
  add({ id: 'glacier-line', type: 'line', source: 'osm', 'source-layer': 'landcover',
    filter: ['==', ['get', 'class'], 'glacier'],
    paint: { 'line-color': t.glacierLine, 'line-width': 1, ...(t.glacierSolid ? {} : { 'line-dasharray': [3, 2] }) } });

  // Schummerung
  const h = t.hillshade;
  const hs = { 'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 9, h.exag[0], 14, h.exag[1]],
    'hillshade-shadow-color': h.shadows || h.shadow, 'hillshade-highlight-color': h.highlights || h.highlight, 'hillshade-accent-color': h.accent };
  if (h.method) hs['hillshade-method'] = h.method;
  if (h.directions) { hs['hillshade-illumination-direction'] = h.directions; hs['hillshade-illumination-altitude'] = h.directions.map(() => 45); }
  add({ id: 'hillshade', type: 'hillshade', source: 'dem', paint: hs });

  // Wasser
  add({ id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'],
    paint: { 'fill-color': t.water } });
  if (t.waterOutline) add({ id: 'water-outline', type: 'line', source: 'osm', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'],
    minzoom: 11, paint: { 'line-color': t.waterOutline, 'line-width': 0.8, 'line-opacity': 0.8 } });
  add({ id: 'waterway', type: 'line', source: 'osm', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'LineString'],
    paint: { 'line-color': t.waterway,
      'line-width': ['interpolate', ['linear'], ['zoom'], 10, ['match', ['get', 'class'], 'river', 1.2, 0.4], 15, ['match', ['get', 'class'], 'river', 4, 1.4]],
      'line-dasharray': ['case', ['has', 'intermittent'], ['literal', [3, 2]], ['literal', [1, 0]]] } });

  // Höhenlinien
  add({ id: 'contour', type: 'line', source: 'contours', 'source-layer': 'contours',
    paint: { 'line-color': t.contour, 'line-opacity': ['case', ['get', 'index'], t.contourOpacity[1], t.contourOpacity[0]],
      'line-width': ['case', ['get', 'index'], t.contourWidth[1], t.contourWidth[0]] } });
  add({ id: 'contour-label', type: 'symbol', source: 'contours', 'source-layer': 'contours',
    minzoom: t.contourLabelZoom || 13.5, filter: ['get', 'index'],
    layout: { 'symbol-placement': 'line', 'text-field': ['to-string', ['get', 'ele']], 'text-font': F.regular,
      'text-size': 10 * ts, 'symbol-spacing': 400 },
    paint: { 'text-color': t.contourLabel, 'text-halo-color': t.contourLabelHalo, 'text-halo-width': 1.5 } });

  add({ id: 'buildings', type: 'fill', source: 'osm', 'source-layer': 'buildings',
    paint: { 'fill-color': t.building, 'fill-outline-color': t.buildingLine } });

  // Straßen
  add({ id: 'road-casing', type: 'line', source: 'osm', 'source-layer': 'roads', filter: ['!=', ['get', 'class'], 'rail'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': t.road.casing,
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.5, 14, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 7, ['secondary', 'tertiary'], 6, 4]] } });
  add({ id: 'road', type: 'line', source: 'osm', 'source-layer': 'roads', filter: ['!=', ['get', 'class'], 'rail'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], t.road.motorway, 'primary', t.road.primary, t.road.minor],
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.8, 14, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 5, ['secondary', 'tertiary'], 4, 2.5]] } });
  add({ id: 'rail', type: 'line', source: 'osm', 'source-layer': 'roads', filter: ['==', ['get', 'class'], 'rail'],
    paint: { 'line-color': t.rail, 'line-width': 1.5, 'line-dasharray': [4, 2] } });

  // Wanderrouten (zuschaltbar): dezente Hervorhebung unter den Wegen
  add({ id: 'route-line', type: 'line', source: 'routes', 'source-layer': 'routes',
    layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': t.routeLine, 'line-opacity': t.routeOpacity,
      'line-width': ['interpolate', ['linear'], ['zoom'], 11, 4, 16, 10] } });

  // Wanderwege: Rand, Farbe nach SAC, gestrichelt wenn Spur schlecht sichtbar
  const notTrackNotVf = ['all', ['!=', ['get', 'class'], 'track'], ['!', ['has', 'via_ferrata']], ['!=', ['get', 'class'], 'via_ferrata']];
  if (t.glow) {
    add({ id: 'path-glow', type: 'line', source: 'osm', 'source-layer': 'paths', filter: ['!=', ['get', 'class'], 'track'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['case', ['any', ['has', 'via_ferrata'], ['==', ['get', 'class'], 'via_ferrata']], t.viaFerrata, sacColor(t)],
        'line-opacity': 0.35, 'line-blur': ['interpolate', ['linear'], ['zoom'], 11, 3, 16, 7],
        'line-width': ['interpolate', ['linear'], ['zoom'], 11, 5, 16, 16] } });
  }
  add({ id: 'path-casing', type: 'line', source: 'osm', 'source-layer': 'paths',
    filter: ['!=', ['get', 'class'], 'track'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': t.pathCasing, 'line-opacity': t.pathCasingOpacity,
      'line-width': ['interpolate', ['linear'], ['zoom'], 12, 2.5 * pw, 16, 6 * pw] } });
  add({ id: 'track', type: 'line', source: 'osm', 'source-layer': 'paths',
    filter: ['==', ['get', 'class'], 'track'],
    paint: { 'line-color': ['case', ['>', ['get', 'sac'], 0], sacColor(t), t.track],
      'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1, 16, 3 * pw], 'line-dasharray': [4, 1.5] } });
  add({ id: 'path', type: 'line', source: 'osm', 'source-layer': 'paths',
    filter: notTrackNotVf,
    layout: { 'line-join': 'round' },
    paint: { 'line-color': sacColor(t),
      'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.2 * pw, 16, 3.5 * pw],
      'line-dasharray': ['match', ['get', 'visibility'],
        ['bad', 'horrible', 'no'], ['literal', [1, 2.2]],
        'intermediate', ['literal', [3, 1.5]],
        ['literal', [1, 0]]] } });
  add({ id: 'via-ferrata', type: 'line', source: 'osm', 'source-layer': 'paths',
    filter: ['any', ['has', 'via_ferrata'], ['==', ['get', 'class'], 'via_ferrata']],
    paint: { 'line-color': t.viaFerrata,
      'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.5 * pw, 16, 4 * pw], 'line-dasharray': [1.2, 0.8] } });
  add({ id: 'path-label', type: 'symbol', source: 'osm', 'source-layer': 'paths', minzoom: 14,
    filter: ['any', ['has', 'ref'], ['has', 'name']],
    layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'ref'], ['get', 'name']],
      'text-font': F.regular, 'text-size': 11 * ts, 'symbol-spacing': 300 },
    paint: { 'text-color': t.text.path, 'text-halo-color': t.text.halo, 'text-halo-width': 1.5 } });

  // Wegnummern der Wanderrouten (zuschaltbar), als Schilder
  add({ id: 'route-ref', type: 'symbol', source: 'routes', 'source-layer': 'routes', minzoom: 11.5,
    layout: { visibility: 'none', 'symbol-placement': 'line', 'symbol-spacing': ['interpolate', ['linear'], ['zoom'], 12, 180, 16, 320],
      'text-field': ['get', 'refs'], 'text-font': F.bold, 'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10 * ts, 16, 12 * ts],
      'text-rotation-alignment': 'viewport', 'text-keep-upright': true,
      'icon-image': 'ic-shield', 'icon-text-fit': 'both', 'icon-text-fit-padding': [2, 4, 2, 4],
      'icon-rotation-alignment': 'viewport', 'symbol-sort-key': ['-', 10, ['get', 'rank']] },
    paint: { 'text-color': t.shield.text } });

  // Seilbahnen und Lifte
  add({ id: 'aerialway', type: 'line', source: 'osm', 'source-layer': 'aerialways',
    paint: { 'line-color': t.aerialway, 'line-width': 1.4 } });
  add({ id: 'aerialway-label', type: 'symbol', source: 'osm', 'source-layer': 'aerialways', minzoom: 13,
    layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': F.italic, 'text-size': 11 * ts },
    paint: { 'text-color': t.text.lift, 'text-halo-color': t.text.halo, 'text-halo-width': 1.5 } });

  // Orte
  add({ id: 'places', type: 'symbol', source: 'osm', 'source-layer': 'places',
    layout: { 'text-field': placeText, 'text-font': F.bold, 'text-letter-spacing': ls,
      'text-size': ['match', ['get', 'class'], 'town', 15 * ts, 'village', 13 * ts, 11 * ts] },
    paint: { 'text-color': t.text.place, 'text-halo-color': t.text.placeHalo, 'text-halo-width': 1.6 } });

  // Gipfel und Pässe
  add({ id: 'peaks', type: 'symbol', source: 'osm', 'source-layer': 'peaks',
    layout: { 'icon-image': ['match', ['get', 'class'], 'saddle', 'ic-saddle', 'ic-peak'], 'icon-size': 0.5,
      'text-field': ['case', ['has', 'ele'], ['format', ['coalesce', ['get', 'name'], ''], {}, '\n', {}, ['to-string', ['get', 'ele']], { 'font-scale': 0.85 }], ['coalesce', ['get', 'name'], '']],
      'text-font': F.italic, 'text-size': 11 * ts, 'text-offset': [0, 0.6], 'text-anchor': 'top', 'text-optional': true },
    paint: { 'text-color': t.text.peak, 'text-halo-color': t.text.halo, 'text-halo-width': 1.4 } });

  // Hütten, Wasser, Haltestellen, Liftstationen
  add({ id: 'pois', type: 'symbol', source: 'osm', 'source-layer': 'pois',
    layout: { 'icon-image': ['concat', 'ic-', ['get', 'class']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.32, 14, 0.5], 'icon-allow-overlap': ['step', ['zoom'], false, 14, true],
      'text-field': ['step', ['zoom'], ['match', ['get', 'class'], ['hut', 'bivouac'], ['coalesce', ['get', 'name'], ''], ''], 14, ['coalesce', ['get', 'name'], '']],
      'text-font': F.regular, 'text-size': 11 * ts, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true,
      'symbol-sort-key': ['match', ['get', 'class'], 'hut', 0, 'bivouac', 1, 'water', 2, 'spring', 3, 4] },
    paint: { 'text-color': t.text.poi, 'text-halo-color': t.text.halo, 'text-halo-width': 1.5 } });

  return {
    version: 8,
    name: 'Wanderkarte – ' + t.name,
    glyphs: new URL('fonts/', location.href).href + '{fontstack}/{range}.pbf',
    sources: {
      osm: { type: 'vector', url: src(region.files.osm), attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende' },
      contours: { type: 'vector', url: src(region.files.contours) },
      routes: { type: 'vector', url: src(region.files.routes) },
      dem: { type: 'raster-dem', url: src(region.files.dem), encoding: 'terrarium', tileSize: 256, attribution: 'Höhen © Copernicus DEM' },
      // eigene Quelle für das 3D-Gelände (empfohlen von MapLibre, getrennt von der Schummerung)
      terrain: { type: 'raster-dem', url: src(region.files.dem), encoding: 'terrarium', tileSize: 256 }
    },
    sky: t.sky,
    layers
  };
}

// Kleine Symbole und Muster, direkt im Browser gezeichnet (keine Bilddateien nötig).
// Farben kommen aus dem aktuellen Design.
function addWanderIcons(map) {
  const t = currentTheme;
  const C = t.icons;
  const S = 64;
  const draw = (name, fn, size = S, opts = { pixelRatio: 1 }) => {
    if (map.hasImage(name)) return;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    fn(g, size);
    map.addImage(name, g.getImageData(0, 0, size, size), opts);
  };
  const badge = (g, fill) => {
    g.fillStyle = C.ring;
    g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
    g.fillStyle = fill;
    g.beginPath(); g.arc(32, 32, 25, 0, 7); g.fill();
  };
  // Schild für Wegnummern, dehnbar für längere Nummern
  if (!map.hasImage('ic-shield')) {
    const c = document.createElement('canvas'); c.width = 32; c.height = 24;
    const g = c.getContext('2d');
    g.fillStyle = t.shield.border; g.beginPath(); g.roundRect(0, 0, 32, 24, 5); g.fill();
    g.fillStyle = t.shield.fill; g.beginPath(); g.roundRect(2.5, 2.5, 27, 19, 3); g.fill();
    map.addImage('ic-shield', g.getImageData(0, 0, 32, 24), { pixelRatio: 2, stretchX: [[8, 24]], stretchY: [[8, 16]], content: [4, 4, 28, 20] });
  }
  draw('ic-peak', (g) => { g.fillStyle = C.peak; g.strokeStyle = C.ring; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 10); g.lineTo(56, 52); g.lineTo(8, 52); g.closePath(); g.stroke(); g.fill(); });
  draw('ic-saddle', (g) => { g.strokeStyle = C.peak; g.lineWidth = 8; g.beginPath(); g.moveTo(10, 20); g.quadraticCurveTo(32, 50, 54, 20); g.stroke(); });
  const hut = (fill) => (g) => { badge(g, fill); g.fillStyle = C.mark; g.beginPath(); g.moveTo(32, 14); g.lineTo(50, 32); g.lineTo(45, 32); g.lineTo(45, 48); g.lineTo(19, 48); g.lineTo(19, 32); g.lineTo(14, 32); g.closePath(); g.fill(); };
  draw('ic-hut', hut(C.hut));
  draw('ic-bivouac', hut(C.bivouac));
  draw('ic-shelter', (g) => { badge(g, C.bivouac); g.strokeStyle = C.mark; g.lineWidth = 6; g.beginPath(); g.moveTo(14, 40); g.lineTo(32, 18); g.lineTo(50, 40); g.stroke(); });
  const drop = (fill) => (g) => { badge(g, fill); g.fillStyle = C.mark; g.beginPath(); g.moveTo(32, 13); g.bezierCurveTo(44, 30, 46, 36, 46, 40); g.arc(32, 40, 14, 0, Math.PI); g.bezierCurveTo(18, 36, 20, 30, 32, 13); g.fill(); };
  draw('ic-water', drop(C.water));
  draw('ic-spring', drop(C.spring));
  draw('ic-bus', (g) => { badge(g, C.transit); g.fillStyle = C.mark; g.fillRect(19, 17, 26, 26); g.fillRect(21, 43, 6, 5); g.fillRect(37, 43, 6, 5); g.fillStyle = C.transit; g.fillRect(22, 21, 20, 10); });
  draw('ic-train', (g) => { badge(g, C.transit); g.fillStyle = C.mark; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('S', 32, 34); });
  draw('ic-lift_station', (g) => { badge(g, C.lift); g.strokeStyle = C.mark; g.lineWidth = 4; g.beginPath(); g.moveTo(10, 22); g.lineTo(54, 14); g.stroke(); g.fillStyle = C.mark; g.fillRect(22, 28, 20, 16); g.fillRect(31, 18, 3, 10); });

  // Flächenmuster (nur von einigen Designs benutzt). Zufall mit festem Startwert, damit Kacheln gleich aussehen.
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pat = { pixelRatio: 2 };
  draw('pat-paper', (g, n) => {
    g.fillStyle = t.bg; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 2600; i++) {
      const v = rnd();
      g.fillStyle = v < 0.5 ? `rgba(90,60,20,${0.05 + rnd() * 0.06})` : `rgba(255,250,235,${0.08 + rnd() * 0.1})`;
      g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
    for (let i = 0; i < 18; i++) {
      g.strokeStyle = `rgba(110,80,40,${0.04 + rnd() * 0.05})`; g.lineWidth = 0.6;
      const x = rnd() * n, y = rnd() * n, a = rnd() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke();
    }
  }, 128, pat);
  const dots = (name, color, count, r) => draw(name, (g, n) => {
    g.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const x = ((i % 4) + 0.5 + ((i >> 2) % 2) * 0.5) * n / 4, y = ((i >> 2) + 0.5) * n / Math.ceil(count / 4);
      g.beginPath(); g.arc(x % n, y, r, 0, 7); g.fill();
    }
  }, 32, pat);
  dots('pat-dots', 'rgba(31,70,45,0.55)', 16, 2.2);
  dots('pat-dots-sparse', 'rgba(31,70,45,0.4)', 8, 1.8);
  const hatch = (name, color, w) => draw(name, (g, n) => {
    g.strokeStyle = color; g.lineWidth = w;
    for (let k = -n; k < 2 * n; k += 8) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + n, n); g.stroke(); }
  }, 32, pat);
  hatch('pat-hatch', 'rgba(40,40,50,0.22)', 1.2);
  hatch('pat-hatch-ink', 'rgba(74,47,23,0.22)', 1);
  hatch('pat-rock', 'rgba(70,70,70,0.18)', 1);
  const stipple = (name, color, count) => draw(name, (g, n) => {
    g.fillStyle = color;
    for (let i = 0; i < count; i++) { g.beginPath(); g.arc(rnd() * n, rnd() * n, 0.5 + rnd() * 0.9, 0, 7); g.fill(); }
  }, 32, pat);
  stipple('pat-stipple', 'rgba(60,60,60,0.35)', 14);
  stipple('pat-stipple-ink', 'rgba(74,47,23,0.35)', 14);
  stipple('pat-scree', 'rgba(90,90,90,0.35)', 12);
  draw('pat-trees', (g, n) => {
    g.strokeStyle = 'rgba(62,80,36,0.55)'; g.fillStyle = 'rgba(62,80,36,0.18)'; g.lineWidth = 1;
    for (const [x, y] of [[8, 10], [24, 26], [26, 6], [10, 28]]) {
      g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x, y + 3.2); g.lineTo(x, y + 5.5); g.stroke();
    }
  }, 32, pat);
}
