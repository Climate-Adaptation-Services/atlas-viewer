#!/bin/bash
# Stream the WorldPop FuturePop SSP 1 km projections (R2026A v1.0) and keep only
# country clips for the viewer.
#
# WorldPop publishes these as one global zip per SSP (~2 GB) and the server does
# not honour HTTP range requests, so each zip is piped through bsdtar, only the
# wanted years are extracted, clipped to each country's 2025 grid and the global
# raster is deleted again. Nothing global stays on disk.
#
#   scripts/fetch_worldpop_futurepop.sh            # all five SSPs
#   scripts/fetch_worldpop_futurepop.sh 2 3        # only SSP2 and SSP3
#
#   WORLDPOP_DATA_DIR=/path/to/data scripts/fetch_worldpop_futurepop.sh
#
# Needs: curl, bsdtar, GDAL. The 2025 country rasters (Global2 R2025A, 1 km
# constrained) must already be in <data folder>/raw/ — their extent defines
# the clip window so every year lands on the same grid.
set -euo pipefail

BASE="https://data.worldpop.org/repo/prj/FuturePop/SSPs_1km_v1/R2026A/population"
YEARS="2050 2080"
COUNTRIES="gha ken zwe"
# Data folder: build/worldpop in the repo by default, or $WORLDPOP_DATA_DIR.
ROOT="${WORLDPOP_DATA_DIR:-$(cd "$(dirname "$0")/.." && pwd)/build/worldpop}"
RAW="$ROOT/raw"
# The global rasters are unpacked in the system temp folder, not in the data
# folder, so a synced drive never has to upload them.
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$RAW"

SSPS="${*:-1 2 3 4 5}"

for s in $SSPS; do
  name="FuturePop_SSP${s}_1km_R2026A_v1_0"
  includes=()
  missing=0
  for y in $YEARS; do
    includes+=(--include "*SSP${s}_${y}_*")
    for c in $COUNTRIES; do
      [ -f "$RAW/${c}_pop_${y}_ssp${s}_1km_R2026A.tif" ] || missing=1
    done
  done
  if [ "$missing" = 0 ]; then echo "SSP$s: already done"; continue; fi

  echo "SSP$s: streaming $(date +%H:%M:%S)"
  rm -rf "$TMP/$name"
  curl -sS --fail --retry 3 "$BASE/$name.zip" | bsdtar -xf - -C "$TMP" "${includes[@]}"

  for y in $YEARS; do
    g="$TMP/$name/FuturePop_SSP${s}_${y}_1km_R2026A_v1_0.tif"
    [ -f "$g" ] || { echo "missing $g" >&2; exit 1; }
    for c in $COUNTRIES; do
      ref="$RAW/${c}_pop_2025_CN_1km_R2025A_UA_v1.tif"
      # ulx uly lrx lry of the 2025 country raster
      win=$(gdalinfo -json "$ref" | python3 -c "
import json,sys
c=json.load(sys.stdin)['cornerCoordinates']
print(c['upperLeft'][0],c['upperLeft'][1],c['lowerRight'][0],c['lowerRight'][1])")
      gdal_translate -q -projwin $win -co COMPRESS=DEFLATE -co PREDICTOR=2 \
        "$g" "$RAW/${c}_pop_${y}_ssp${s}_1km_R2026A.tif"
    done
    rm -f "$g"
  done
  rm -rf "$TMP/$name"
  echo "SSP$s: done $(date +%H:%M:%S)"
done
echo "ALL DONE"
