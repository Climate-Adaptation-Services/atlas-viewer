#!/usr/bin/env python3
"""
Build the WorldPop population-density raster for one country, ready for GeoServer.

Data folder: build/worldpop in the repo by default; set --data-dir or the
WORLDPOP_DATA_DIR environment variable to use another one (e.g. a shared drive).

Input (<data folder>/raw/, see scripts/fetch_worldpop_futurepop.sh):
  <iso>_pop_2025_CN_1km_R2025A_UA_v1.tif        Global2 R2025A, people per cell
  <iso>_pop_<2050|2080>_ssp<1-5>_1km_R2026A.tif  FuturePop R2026A v1.0, people per cell

Output (<data folder>/out/<country>/):
  <country>_population_density_v<date>.tif   11-band Float32, people per km2,
                                             written as a Cloud Optimized GeoTIFF
      band 1      2025
      band 2-6    2050, SSP1..SSP5
      band 7-11   2080, SSP1..SSP5
    Inside the country, cells without mapped settlement are 0 ("No settlements
    detected"); outside the country they are nodata (-9999).
  <country>_population_density_2025.sld / _2050.sld / _2080.sld
    One style per time step; each picks its band and draws the five Degree of
    Urbanisation classes (0, <50, 50-300, 300-1500, >1500 people per km2).
  <country>_population_density_preview.png   quick visual check

People per cell is converted to people per km2 with the true cell area (30
arc-second cells are ~0.85 km2 in Ghana), which reproduces the hand-made 2025
class raster exactly.

Country mask ("inside the country" vs nodata)
  Ghana was published with the mask of the hand-made 2025 class raster, passed
  as --mask-tif. Without --mask-tif the mask is built from WorldPop's own 1 km
  country grid (the Degree of Urbanisation L1 raster, same R2025A release):
  reprojected to the population grid, plus every settled cell, with enclosed
  holes (inland lakes) filled. For Ghana that differs from the hand-made mask
  in ~0.5% of cells, all along the border. Lakes on a border (Turkana,
  Victoria, Kariba) are not enclosed, so they stay nodata and show the basemap.

  python scripts/build_worldpop_density.py ghana gha --mask-tif <2025 class tif>
  python scripts/build_worldpop_density.py kenya ken
  python scripts/build_worldpop_density.py zimbabwe zwe
"""

import argparse
import os
from datetime import date
from pathlib import Path

import numpy as np
import rasterio

# Data folder (raw/, mask/, out/). Default is build/worldpop in the repo (git-
# ignored); point it elsewhere with --data-dir or the WORLDPOP_DATA_DIR
# environment variable, e.g. a shared drive. Never hard-code a personal path here.
ROOT = Path(os.environ.get("WORLDPOP_DATA_DIR") or Path(__file__).resolve().parent.parent / "build" / "worldpop")
NODATA = -9999.0
YEARS = (2050, 2080)
SSPS = (1, 2, 3, 4, 5)
SETTLED_MIN = 1e-4  # people per km2; lowest value a settled cell can carry

# Class breaks (people per km2) and colours — same as the 2025 class map.
CLASSES = [
    (SETTLED_MIN / 2, "#F7F7F7", "No settlements detected"),
    (50, "#CBC9E2", "Fewer than 50"),
    (300, "#9E9AC8", "50 – 300"),
    (1500, "#756BB1", "300 – 1,500"),
    (1e6, "#54278F", "More than 1,500"),
]

# band index (1-based) drawn by each style
# style suffix -> band index (1-based); 2050/2080 draw the SSP2 band. The style
# is published as <country>_population_density_<suffix>, which is what the
# viewer requests (contextLayers.js, wmsStyleByTime).
STYLES = {"2025": 1, "2050": 3, "2080": 8}
DUG_URL = "https://data.worldpop.org/GIS/DUG/Global_2015_2030/R2025A/v1/2025/{ISO}/{ISO}_DUG_2025_GRID_L1_R2025A_v1.tif"


def cell_area_km2(transform, height):
    """True area of each row's cells on the sphere, as a column vector."""
    res = abs(transform.e)
    lat = transform.f + transform.e * (np.arange(height) + 0.5)
    r = 6371.0088
    band = np.sin(np.radians(lat + res / 2)) - np.sin(np.radians(lat - res / 2))
    return (r * r * np.radians(abs(transform.a)) * band)[:, None]


def country_mask(iso, base):
    """Inside-the-country mask on the population grid, from WorldPop's DUG grid."""
    import urllib.request

    from rasterio.warp import Resampling, reproject
    from scipy import ndimage

    src_path = ROOT / "mask" / f"{iso.upper()}_DUG_2025_GRID_L1_R2025A_v1.tif"
    src_path.parent.mkdir(parents=True, exist_ok=True)
    if not src_path.exists():
        urllib.request.urlretrieve(DUG_URL.format(ISO=iso.upper()), src_path)
    with rasterio.open(base) as pop, rasterio.open(src_path) as dug:
        grid = np.zeros(pop.shape, np.uint8)
        reproject(rasterio.band(dug, 1), grid, dst_transform=pop.transform, dst_crs=pop.crs,
                  dst_nodata=0, resampling=Resampling.nearest)
        settled = pop.read(1) != pop.nodata
    return ndimage.binary_fill_holes((grid > 0) | settled)


def density(path, area, inside):
    with rasterio.open(path) as src:
        v = src.read(1).astype("float64")
        valid = v != src.nodata
    # Settled cells keep their density, floored at SETTLED_MIN: WorldPop holds
    # settled cells with a near-zero count (1e-11 people) and they must stay
    # "Fewer than 50" rather than fall into the "No settlements" class.
    # Unsettled cells inside the country (nodata or exactly 0 people) -> 0.
    out = np.where(valid & (v > 0), np.maximum(v / area, SETTLED_MIN), 0.0)
    return np.where(inside, out, NODATA).astype("float32")


def write_cog(src, dst):
    """Publish-ready Cloud Optimized GeoTIFF.

    Same settings as the team's process_geodata script (COG driver, 512 px
    blocks, nearest-neighbour overviews, nodata carried over) with DEFLATE,
    so the output of this script can go to GeoServer without a separate
    optimisation run. Pixel values are not changed.
    """
    from rasterio.shutil import copy

    copy(src, dst, driver="COG", COMPRESS="DEFLATE", BLOCKSIZE=512,
         OVERVIEW_RESAMPLING="NEAREST", BIGTIFF="IF_SAFER")
    with rasterio.open(src) as a, rasterio.open(dst) as b:
        if not (np.array_equal(a.read(), b.read()) and a.descriptions == b.descriptions and a.nodata == b.nodata):
            raise SystemExit("COG export changed the data — not publishing this file")


def sld(name, band):
    entries = ['<ColorMapEntry color="#000000" quantity="0" opacity="0"/>']
    entries += [f'<ColorMapEntry color="{c}" quantity="{format(q, 'f').rstrip('0').rstrip('.')}" label="{l}"/>' for q, c, l in CLASSES]
    body = "\n              ".join(entries)
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.opengis.net/sld http://schemas.opengis.net/sld/1.0.0/StyledLayerDescriptor.xsd">
  <NamedLayer>
    <Name>{name}</Name>
    <UserStyle>
      <Title>{name} (people per km2, band {band})</Title>
      <FeatureTypeStyle>
        <Rule>
          <RasterSymbolizer>
            <ChannelSelection>
              <GrayChannel><SourceChannelName>{band}</SourceChannelName></GrayChannel>
            </ChannelSelection>
            <ColorMap type="intervals">
              {body}
            </ColorMap>
          </RasterSymbolizer>
        </Rule>
      </FeatureTypeStyle>
    </UserStyle>
  </NamedLayer>
</StyledLayerDescriptor>
"""


def classify(d):
    c = np.zeros(d.shape, np.uint8)
    for i, (q, _, _) in enumerate(CLASSES, start=1):
        c[(d != NODATA) & (c == 0) & (d < q)] = i
    return c


def preview(bands, path, country):
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.colors import ListedColormap
    from matplotlib.patches import Patch

    cmap = ListedColormap(["#FFFFFF"] + [c for _, c, _ in CLASSES])
    titles = {1: "2025", 3: "2050 (SSP2)", 8: "2080 (SSP2)"}
    fig, axes = plt.subplots(1, 3, figsize=(15, 8))
    for ax, (b, t) in zip(axes, titles.items()):
        ax.imshow(classify(bands[b - 1]), cmap=cmap, vmin=0, vmax=5, interpolation="nearest")
        ax.set_title(t)
        ax.axis("off")
    fig.legend(handles=[Patch(facecolor=c, edgecolor="#888", label=l) for _, c, l in CLASSES],
               loc="lower center", ncol=5, frameon=False, title="People per km²")
    fig.suptitle(f"Population density, {country.title()} — WorldPop")
    fig.savefig(path, dpi=110, bbox_inches="tight")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("country")  # e.g. ghana
    ap.add_argument("iso")  # e.g. gha
    ap.add_argument("--mask-tif", help="raster on the same grid; cells > 0 are inside the country "
                    "(default: built from WorldPop's own country grid)")
    ap.add_argument("--version", default=date.today().strftime("%Y%m%d"))
    ap.add_argument("--data-dir", help="data folder with raw/ (default: $WORLDPOP_DATA_DIR or build/worldpop)")
    args = ap.parse_args()

    global ROOT
    if args.data_dir:
        ROOT = Path(args.data_dir)
    # Everything for one country lands in out/<country>/: the tif and the three
    # .sld files are what goes to GeoServer, the preview is only a visual check.
    raw, out = ROOT / "raw", ROOT / "out" / args.country
    out.mkdir(parents=True, exist_ok=True)

    base = raw / f"{args.iso}_pop_2025_CN_1km_R2025A_UA_v1.tif"
    with rasterio.open(base) as src:
        profile, transform, shape = src.profile, src.transform, src.shape
    if args.mask_tif:
        with rasterio.open(args.mask_tif) as m:
            if m.shape != shape or not np.allclose(tuple(m.transform), tuple(transform), atol=1e-9):
                raise SystemExit("mask raster is not on the same grid as the 2025 raster")
            inside = m.read(1) > 0
    else:
        inside = country_mask(args.iso, base)
    area = cell_area_km2(transform, shape[0])

    bands, names = [density(base, area, inside)], ["2025"]
    for y in YEARS:
        for s in SSPS:
            p = raw / f"{args.iso}_pop_{y}_ssp{s}_1km_R2026A.tif"
            with rasterio.open(p) as src:
                if src.shape != shape:
                    raise SystemExit(f"{p.name} is not on the 2025 grid")
            bands.append(density(p, area, inside))
            names.append(f"{y}_ssp{s}")

    tif = out / f"{args.country}_population_density_v{args.version}.tif"
    profile.update(count=len(bands), dtype="float32", nodata=NODATA, compress="deflate", predictor=3,
                   tiled=True, blockxsize=256, blockysize=256)
    plain = tif.with_suffix(".plain.tif")
    with rasterio.open(plain, "w", **profile) as dst:
        for i, (b, n) in enumerate(zip(bands, names), start=1):
            dst.write(b, i)
            dst.set_band_description(i, n)
    write_cog(plain, tif)
    plain.unlink()

    for suffix, band in STYLES.items():
        name = f"{args.country}_population_density_{suffix}"
        (out / f"{name}.sld").write_text(sld(name, band), encoding="utf-8")
    preview(bands, out / f"{args.country}_population_density_preview.png", args.country)

    cells = np.broadcast_to(area, shape)
    print(f"wrote {tif}  ({tif.stat().st_size / 1e6:.1f} MB, {len(bands)} bands)")
    print(f"{'band':<12}{'people (M)':>11}   share of country area per class (1..5, %)")
    for b, n in zip(bands, names):
        ok = b != NODATA
        share = np.bincount(classify(b)[ok], minlength=6)[1:] / ok.sum() * 100
        print(f"{n:<12}{(b[ok] * cells[ok]).sum() / 1e6:>11.1f}   " + "  ".join(f"{x:5.1f}" for x in share))


if __name__ == "__main__":
    main()
