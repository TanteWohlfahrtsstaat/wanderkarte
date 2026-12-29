# Wanderkarte

Eine Web-App zum Navigieren beim Wandern, gebaut für das iPhone (Safari, auf den Home-Bildschirm legbar).

Live: https://tantewohlfahrtsstaat.github.io/wanderkarte/

## Stand
- Meilenstein 1: Karte, eigener Standort, installierbare App
- Meilenstein 2: eigene Wanderkarte Dolomiten mit Wegen nach SAC-Skala (T1–T6), Klettersteigen,
  Wegspur-Sichtbarkeit, Höhenlinien, Schummerung, Hütten, Wasser, Liften und Haltestellen.
  Antippen zeigt Details. Zuschaltbar: Wegnummern der markierten Wanderrouten und 3D-Ansicht.
- Kartendesigns (Palette-Knopf): Expedition (Standard), Nachtwanderung, Höhenschichten.
  Alle nutzen dieselben Inhalte, nur das Aussehen unterscheidet sich. Direktlink: `?design=nacht` usw.

## Aufbau
- `index.html`, `app.js`, `style.css`: die App (kein Build-Schritt)
- `wanderstil.js`: Kartenstil der eigenen Wanderkarte
- `data/`: Kartendateien je Region im PMTiles-Format
- `data/touren/`: Touren mit Etappen, Ausweichhütten und Rundwegen (gebaut mit `tools/etappen.py`)
- `tools/`: Bau der Kartendateien (`build-region.sh`, Planetiler-Schemata, Höhenkacheln)
- `fonts/`: Schriften für Kartenbeschriftungen (eigene mit `tools/glyphs.py` aus TTF erzeugt)

## Lizenzen und Daten
- Kartendaten © OpenStreetMap-Mitwirkende (ODbL)
- Höhendaten: Copernicus DEM GLO-30 © DLR e.V. 2010–2014 und © Airbus Defence and Space GmbH 2014–2018, bereitgestellt im Rahmen des Copernicus-Programms
- MapLibre GL JS (BSD-3-Clause), PMTiles (BSD-3-Clause), Noto Sans, EB Garamond, Barlow Condensed (SIL Open Font License)
