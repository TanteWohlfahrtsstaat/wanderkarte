// Kartenstil der eigenen Wanderkarte (MapLibre-Style).
// Wege sind nach SAC-Skala eingefärbt, angelehnt an die Wegmarkierungen in den Alpen:
// T1 gelb, T2–T3 rot, T4–T6 blau, unbekannt grau.
'use strict';

const SAC = {
  0: { name: 'ohne Angabe', color: '#6b6b6b' },
  1: { name: 'T1 Wandern', color: '#e8a400' },
  2: { name: 'T2 Bergwandern', color: '#e03131' },
  3: { name: 'T3 anspruchsvolles Bergwandern', color: '#a51d2d' },
  4: { name: 'T4 Alpinwandern', color: '#1c7ed6' },
  5: { name: 'T5 anspruchsvolles Alpinwandern', color: '#2b3fb0' },
  6: { name: 'T6 schwieriges Alpinwandern', color: '#111111' }
};
const VIA_FERRATA_COLOR = '#8b2fc9';

function sacColor() {
  return ['match', ['get', 'sac'],
    1, SAC[1].color, 2, SAC[2].color, 3, SAC[3].color,
    4, SAC[4].color, 5, SAC[5].color, 6, SAC[6].color,
    SAC[0].color];
}

function wanderStil(region) {
  const base = new URL('data/', location.href).href;
  const src = (file) => 'pmtiles://' + base + file;
  const FONT = ['Noto Sans Regular'];
  const FONT_B = ['Noto Sans Bold'];
  const FONT_I = ['Noto Sans Italic'];

  return {
    version: 8,
    name: 'Wanderkarte',
    glyphs: new URL('fonts/', location.href).href + '{fontstack}/{range}.pbf',
    sources: {
      osm: { type: 'vector', url: src(region.files.osm), attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende' },
      contours: { type: 'vector', url: src(region.files.contours) },
      routes: { type: 'vector', url: src(region.files.routes) },
      dem: { type: 'raster-dem', url: src(region.files.dem), encoding: 'terrarium', tileSize: 256, attribution: 'Höhen © Copernicus DEM' },
      // eigene Quelle für das 3D-Gelände (empfohlen von MapLibre, getrennt von der Schummerung)
      terrain: { type: 'raster-dem', url: src(region.files.dem), encoding: 'terrarium', tileSize: 256 }
    },
    sky: { 'sky-color': '#a9cbe8', 'horizon-color': '#e8eef2', 'fog-color': '#f3f0e6', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85 },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#f3f0e6' } },

      // Flächen
      { id: 'landcover', type: 'fill', source: 'osm', 'source-layer': 'landcover',
        paint: { 'fill-color': ['match', ['get', 'class'],
          'forest', '#c6ddb6', 'scrub', '#d7e5c2', 'grass', '#e5edd3',
          'rock', '#e2ddd5', 'scree', '#ebe6dc', 'glacier', '#eaf4fb',
          'wetland', '#d9eae6', 'residential', '#e7e1d8', 'quarry', '#ddd6cc', '#f3f0e6'] } },
      { id: 'glacier-line', type: 'line', source: 'osm', 'source-layer': 'landcover',
        filter: ['==', ['get', 'class'], 'glacier'],
        paint: { 'line-color': '#7fb6dc', 'line-width': 1, 'line-dasharray': [3, 2] } },

      // Schummerung
      { id: 'hillshade', type: 'hillshade', source: 'dem',
        paint: { 'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 9, 0.5, 14, 0.3], 'hillshade-shadow-color': '#5c574d',
          'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#5a5248' } },

      // Wasser
      { id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'],
        paint: { 'fill-color': '#9fcbea' } },
      { id: 'waterway', type: 'line', source: 'osm', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'LineString'],
        paint: { 'line-color': '#6faedb',
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, ['match', ['get', 'class'], 'river', 1.2, 0.4], 15, ['match', ['get', 'class'], 'river', 4, 1.4]],
          'line-dasharray': ['case', ['has', 'intermittent'], ['literal', [3, 2]], ['literal', [1, 0]]] } },

      // Höhenlinien
      { id: 'contour', type: 'line', source: 'contours', 'source-layer': 'contours',
        paint: { 'line-color': '#a57c52', 'line-opacity': ['case', ['get', 'index'], 0.75, 0.45],
          'line-width': ['case', ['get', 'index'], 1.1, 0.6] } },
      { id: 'contour-label', type: 'symbol', source: 'contours', 'source-layer': 'contours',
        minzoom: 13.5, filter: ['get', 'index'],
        layout: { 'symbol-placement': 'line', 'text-field': ['to-string', ['get', 'ele']], 'text-font': FONT,
          'text-size': 10, 'symbol-spacing': 400 },
        paint: { 'text-color': '#8a6640', 'text-halo-color': '#f3f0e6', 'text-halo-width': 1.5 } },

      { id: 'buildings', type: 'fill', source: 'osm', 'source-layer': 'buildings',
        paint: { 'fill-color': '#c9bfb2', 'fill-outline-color': '#a99d8f' } },

      // Straßen
      { id: 'road-casing', type: 'line', source: 'osm', 'source-layer': 'roads', filter: ['!=', ['get', 'class'], 'rail'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#9a9187',
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.5, 14, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 7, ['secondary', 'tertiary'], 6, 4]] } },
      { id: 'road', type: 'line', source: 'osm', 'source-layer': 'roads', filter: ['!=', ['get', 'class'], 'rail'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], '#f7c873', 'primary', '#fbe08a', '#ffffff'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.8, 14, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 5, ['secondary', 'tertiary'], 4, 2.5]] } },
      { id: 'rail', type: 'line', source: 'osm', 'source-layer': 'roads', filter: ['==', ['get', 'class'], 'rail'],
        paint: { 'line-color': '#55504a', 'line-width': 1.5, 'line-dasharray': [4, 2] } },

      // Wanderrouten (zuschaltbar): dezente Hervorhebung unter den Wegen
      { id: 'route-line', type: 'line', source: 'routes', 'source-layer': 'routes',
        layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#ff8a3d', 'line-opacity': 0.35,
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 4, 16, 10] } },

      // Wanderwege: weißer Rand, Farbe nach SAC, gestrichelt wenn Spur schlecht sichtbar
      { id: 'path-casing', type: 'line', source: 'osm', 'source-layer': 'paths',
        filter: ['!=', ['get', 'class'], 'track'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffffff', 'line-opacity': 0.85,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 2.5, 16, 6] } },
      { id: 'track', type: 'line', source: 'osm', 'source-layer': 'paths',
        filter: ['==', ['get', 'class'], 'track'],
        paint: { 'line-color': ['case', ['>', ['get', 'sac'], 0], sacColor(), '#8c6d46'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1, 16, 3], 'line-dasharray': [4, 1.5] } },
      { id: 'path', type: 'line', source: 'osm', 'source-layer': 'paths',
        filter: ['all', ['!=', ['get', 'class'], 'track'], ['!', ['has', 'via_ferrata']], ['!=', ['get', 'class'], 'via_ferrata']],
        layout: { 'line-join': 'round' },
        paint: { 'line-color': sacColor(),
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.2, 16, 3.5],
          'line-dasharray': ['match', ['get', 'visibility'],
            ['bad', 'horrible', 'no'], ['literal', [1, 2.2]],
            'intermediate', ['literal', [3, 1.5]],
            ['literal', [1, 0]]] } },
      { id: 'via-ferrata', type: 'line', source: 'osm', 'source-layer': 'paths',
        filter: ['any', ['has', 'via_ferrata'], ['==', ['get', 'class'], 'via_ferrata']],
        paint: { 'line-color': VIA_FERRATA_COLOR,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.5, 16, 4], 'line-dasharray': [1.2, 0.8] } },
      { id: 'path-label', type: 'symbol', source: 'osm', 'source-layer': 'paths', minzoom: 14,
        filter: ['any', ['has', 'ref'], ['has', 'name']],
        layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'ref'], ['get', 'name']],
          'text-font': FONT, 'text-size': 11, 'symbol-spacing': 300 },
        paint: { 'text-color': '#3d3a33', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 } },

      // Wegnummern der Wanderrouten (zuschaltbar), als rot-weiße Schilder
      { id: 'route-ref', type: 'symbol', source: 'routes', 'source-layer': 'routes', minzoom: 11.5,
        layout: { visibility: 'none', 'symbol-placement': 'line', 'symbol-spacing': ['interpolate', ['linear'], ['zoom'], 12, 180, 16, 320],
          'text-field': ['get', 'refs'], 'text-font': FONT_B, 'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10, 16, 12],
          'text-rotation-alignment': 'viewport', 'text-keep-upright': true,
          'icon-image': 'ic-shield', 'icon-text-fit': 'both', 'icon-text-fit-padding': [2, 4, 2, 4],
          'icon-rotation-alignment': 'viewport', 'symbol-sort-key': ['-', 10, ['get', 'rank']] },
        paint: { 'text-color': '#b3261e' } },

      // Seilbahnen und Lifte
      { id: 'aerialway', type: 'line', source: 'osm', 'source-layer': 'aerialways',
        paint: { 'line-color': '#222222', 'line-width': 1.4 } },
      { id: 'aerialway-label', type: 'symbol', source: 'osm', 'source-layer': 'aerialways', minzoom: 13,
        layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': FONT_I, 'text-size': 11 },
        paint: { 'text-color': '#222222', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 } },

      // Orte
      { id: 'places', type: 'symbol', source: 'osm', 'source-layer': 'places',
        layout: { 'text-field': ['get', 'name'], 'text-font': FONT_B,
          'text-size': ['match', ['get', 'class'], 'town', 15, 'village', 13, 11] },
        paint: { 'text-color': '#2e2b26', 'text-halo-color': 'rgba(255,255,255,0.85)', 'text-halo-width': 1.6 } },

      // Gipfel und Pässe
      { id: 'peaks', type: 'symbol', source: 'osm', 'source-layer': 'peaks',
        layout: { 'icon-image': ['match', ['get', 'class'], 'saddle', 'ic-saddle', 'ic-peak'], 'icon-size': 0.5,
          'text-field': ['case', ['has', 'ele'], ['format', ['coalesce', ['get', 'name'], ''], {}, '\n', {}, ['to-string', ['get', 'ele']], { 'font-scale': 0.85 }], ['coalesce', ['get', 'name'], '']],
          'text-font': FONT_I, 'text-size': 11, 'text-offset': [0, 0.6], 'text-anchor': 'top', 'text-optional': true },
        paint: { 'text-color': '#4a3b2a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.4 } },

      // Hütten, Wasser, Haltestellen, Liftstationen
      { id: 'pois', type: 'symbol', source: 'osm', 'source-layer': 'pois',
        layout: { 'icon-image': ['concat', 'ic-', ['get', 'class']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.32, 14, 0.5], 'icon-allow-overlap': ['step', ['zoom'], false, 14, true],
          'text-field': ['step', ['zoom'], ['match', ['get', 'class'], ['hut', 'bivouac'], ['coalesce', ['get', 'name'], ''], ''], 14, ['coalesce', ['get', 'name'], '']],
          'text-font': FONT, 'text-size': 11, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true,
          'symbol-sort-key': ['match', ['get', 'class'], 'hut', 0, 'bivouac', 1, 'water', 2, 'spring', 3, 4] },
        paint: { 'text-color': '#1f4d3a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 } }
    ]
  };
}

// Kleine Symbole, direkt im Browser gezeichnet (keine Bilddateien nötig).
function addWanderIcons(map) {
  const S = 64;
  const draw = (name, fn) => {
    if (map.hasImage(name)) return;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    fn(g);
    map.addImage(name, g.getImageData(0, 0, S, S), { pixelRatio: 1 });
  };
  const badge = (g, fill) => {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
    g.fillStyle = fill;
    g.beginPath(); g.arc(32, 32, 25, 0, 7); g.fill();
  };
  // Schild für Wegnummern: weiß mit rotem Rand, dehnbar für längere Nummern
  if (!map.hasImage('ic-shield')) {
    const c = document.createElement('canvas'); c.width = 32; c.height = 24;
    const g = c.getContext('2d');
    g.fillStyle = '#b3261e'; g.beginPath(); g.roundRect(0, 0, 32, 24, 5); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(2.5, 2.5, 27, 19, 3); g.fill();
    map.addImage('ic-shield', g.getImageData(0, 0, 32, 24), { pixelRatio: 2, stretchX: [[8, 24]], stretchY: [[8, 16]], content: [4, 4, 28, 20] });
  }
  draw('ic-peak', (g) => { g.fillStyle = '#4a3b2a'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 10); g.lineTo(56, 52); g.lineTo(8, 52); g.closePath(); g.stroke(); g.fill(); });
  draw('ic-saddle', (g) => { g.strokeStyle = '#4a3b2a'; g.lineWidth = 8; g.beginPath(); g.moveTo(10, 20); g.quadraticCurveTo(32, 50, 54, 20); g.stroke(); });
  const hut = (fill) => (g) => { badge(g, fill); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 14); g.lineTo(50, 32); g.lineTo(45, 32); g.lineTo(45, 48); g.lineTo(19, 48); g.lineTo(19, 32); g.lineTo(14, 32); g.closePath(); g.fill(); };
  draw('ic-hut', hut('#c0392b'));
  draw('ic-bivouac', hut('#7a5230'));
  draw('ic-shelter', (g) => { badge(g, '#7a5230'); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(14, 40); g.lineTo(32, 18); g.lineTo(50, 40); g.stroke(); });
  const drop = (fill) => (g) => { badge(g, fill); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 13); g.bezierCurveTo(44, 30, 46, 36, 46, 40); g.arc(32, 40, 14, 0, Math.PI); g.bezierCurveTo(18, 36, 20, 30, 32, 13); g.fill(); };
  draw('ic-water', drop('#1c7ed6'));
  draw('ic-spring', drop('#4dabf7'));
  draw('ic-bus', (g) => { badge(g, '#2f9e44'); g.fillStyle = '#fff'; g.fillRect(19, 17, 26, 26); g.fillRect(21, 43, 6, 5); g.fillRect(37, 43, 6, 5); g.fillStyle = '#2f9e44'; g.fillRect(22, 21, 20, 10); });
  draw('ic-train', (g) => { badge(g, '#2f9e44'); g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('S', 32, 34); });
  draw('ic-lift_station', (g) => { badge(g, '#222'); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(10, 22); g.lineTo(54, 14); g.stroke(); g.fillStyle = '#fff'; g.fillRect(22, 28, 20, 16); g.fillRect(31, 18, 3, 10); });
}
