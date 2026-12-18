#!/usr/bin/env bash
# Baut die Kartendateien einer Region für die Wanderkarte.
# Benötigt: osmium, pyosmium, GDAL (gdalwarp, gdal_contour), Java 25+, planetiler.jar, Python 3 mit numpy, pillow, pmtiles.
#
# Beispiel Dolomiten:
#   tools/build-region.sh dolomiten 10.7,46.1,12.7,46.9 \
#     "https://download.openstreetmap.fr/extracts/europe/italy/trentino_alto_adige-latest.osm.pbf https://download.openstreetmap.fr/extracts/europe/italy/veneto-latest.osm.pbf"
set -euo pipefail
NAME=$1; BBOX=$2; PBF_URLS=$3
W=/data/build/$NAME; OUT=$(cd "$(dirname "$0")/.." && pwd)/data
JAVA=${JAVA:-java}; PLANETILER=${PLANETILER:-/opt/tools/planetiler.jar}
IFS=, read -r MINLON MINLAT MAXLON MAXLAT <<< "$BBOX"
mkdir -p "$W" "$OUT"

# 1. OSM-Daten holen, zusammenführen, zuschneiden
i=0; for u in $PBF_URLS; do curl -sSL -o "$W/src$i.osm.pbf" "$u"; i=$((i+1)); done
osmium merge "$W"/src*.osm.pbf -o "$W/merged.osm.pbf" --overwrite
osmium time-filter "$W/merged.osm.pbf" -o "$W/snap.osm.pbf" --overwrite   # entfernt doppelte Objekte verschiedener Stände
osmium extract -b "$BBOX" -s smart "$W/snap.osm.pbf" -o "$W/region.osm.pbf" --overwrite

# 2. Höhenmodell (Copernicus GLO-30) holen
for lat in $(seq "${MINLAT%.*}" "${MAXLAT%.*}"); do for lon in $(seq "${MINLON%.*}" "${MAXLON%.*}"); do
  t=$(printf "N%02d_00_E%03d_00" "$lat" "$lon")
  [ -f "$W/$t.tif" ] || curl -sSf -o "$W/$t.tif" "https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_${t}_DEM/Copernicus_DSM_COG_10_${t}_DEM.tif" || true
done; done
gdalbuildvrt -q -overwrite "$W/dem.vrt" "$W"/N*.tif
gdalwarp -q -overwrite -te "$MINLON" "$MINLAT" "$MAXLON" "$MAXLAT" -r bilinear "$W/dem.vrt" "$W/dem.tif"

# 3. Höhenlinien (20 m)
rm -f "$W/contours.gpkg"; gdal_contour -q -a ele -i 20 -f GPKG "$W/dem.tif" "$W/contours.gpkg"

# 4. Terrarium-Höhenkacheln für die Schummerung (z6–z12)
read -r X0 Y0 NX NY E0 N0 E1 N1 < <(python3 - "$BBOX" <<'PY'
import math,sys
a,b,c,d=map(float,sys.argv[1].split(',')); z=12; W=20037508.342789244; res=2*W/2**z
tx=lambda lon:int((lon+180)/360*2**z)
ty=lambda lat:int((1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*2**z)
x0,x1,y0,y1=tx(a),tx(c),ty(d),ty(b)
print(x0,y0,x1-x0+1,y1-y0+1,-W+x0*res,W-(y1+1)*res,-W+(x1+1)*res,W-y0*res)
PY
)
gdalwarp -q -overwrite -t_srs EPSG:3857 -te "$E0" "$N0" "$E1" "$N1" -ts $((NX*256)) $((NY*256)) -r bilinear -ot Float32 -of ENVI "$W/dem.tif" "$W/merc.raw"
python3 "$(dirname "$0")/terrarium.py" "$W/merc.raw" "$X0" "$Y0" "$NX" "$NY" "$OUT/$NAME-dem.pmtiles"

# 5. Vektorkarten
$JAVA -Xmx8g -jar "$PLANETILER" "$(dirname "$0")/wanderkarte.yml" --osm_path="$W/region.osm.pbf" \
  --output="$OUT/$NAME.pmtiles" --force --minzoom=7 --maxzoom=14 --bounds="$BBOX" --tmpdir="$W/tmp"
$JAVA -Xmx8g -jar "$PLANETILER" "$(dirname "$0")/hoehenlinien.yml" --contours_path="$W/contours.gpkg" \
  --output="$OUT/$NAME-hoehenlinien.pmtiles" --force --minzoom=10 --maxzoom=14 --bounds="$BBOX" --tmpdir="$W/tmp"
# 6. Wegnummern der Wanderrouten (zuschaltbare Ebene)
python3 "$(dirname "$0")/wanderrouten.py" "$W/region.osm.pbf" "$W/routen.geojson"
$JAVA -Xmx8g -jar "$PLANETILER" "$(dirname "$0")/routen.yml" --routes_path="$W/routen.geojson" \
  --output="$OUT/$NAME-routen.pmtiles" --force --minzoom=11 --maxzoom=14 --bounds="$BBOX" --tmpdir="$W/tmp"
ls -la "$OUT"/"$NAME"*.pmtiles
