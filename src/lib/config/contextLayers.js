/**
 * Context layer configuration
 * Defines all available context layers and their behavior
 */

/**
 * @typedef {Object} ContextLayerConfig
 * @property {string} name - Display name of the layer
 * @property {string} type - Type of layer ('point', 'polygon', 'wms', etc.)
 * @property {Function} getPopupContent - Function to generate popup content for this layer
 * @property {number} clickThreshold - Distance threshold for click detection (in meters)
 * @property {Object} popupOptions - Leaflet popup options for this layer
 * @property {string} [url] - Optional full URL for the layer data (overrides default filename logic)
 * @property {string} [wmsEndpoint] - WMS service endpoint (when type is 'wms')
 * @property {string} [wmsLayer] - WMS layer name (when type is 'wms')
 * @property {string} [wmsStyle] - WMS style name (when type is 'wms')
 * @property {Record<string, string>} [wmsStyleByTime] - WMS style per layer time ('Past' | '2050' | '2080'), for a multi-band coverage where each style draws a different band. Wins over wmsStyle; see getWmsStyle.
 * @property {string} [wmsPopup] - Name of a custom popup builder for the GetFeatureInfo result ('populationDensity'); default is the GRAY_INDEX label popup
 * @property {string} [wmsVersion] - WMS version, e.g. '1.3.0' (when type is 'wms')
 * @property {string|null} [legendUrl] - Full GetLegendGraphic URL (when type is 'wms')
 * @property {Array<{color: string, label: string}>} [legendItems] - Legend drawn by the viewer itself (colour swatch + label). Takes precedence over legendUrl; use it when the server's GetLegendGraphic does not match what the map actually draws.
 * @property {string} [attribution] - Map attribution string (when type is 'wms')
 * @property {{present?: string, absent?: string, none?: string}} [wmsValueLabels] - Popup labels for a binary GRAY_INDEX raster (1 = present, 0 = absent, no feature = none)
 * @property {number[]} [wmsNoDataValues] - Raster values to treat as "no data" in the popup (e.g. a 128 nodata fill)
 * @property {Record<string, string>} [wmsClassLabels] - Popup labels for a classified GRAY_INDEX raster, keyed by raster value (unlisted values fall back to "Class N")
 * @property {Record<string, Partial<ContextLayerConfig>>} [byCountry] - Per-country overrides (keyed by lowercase country code) merged over the base config by getContextLayerConfig. Lets one layer name point at a different WMS layer per country.
 */

/**
 * Get popup content for population layer
 * @param {Object} feature - GeoJSON feature
 * @param {string} time - Current time period ('Past' or '2050')
 * @param {string} scenario - Current scenario (not used for population)
 * @returns {string|null} HTML content for popup
 */
function getPopulationPopupContent(feature, time, scenario) {
  const props = feature.properties

  // Map time period to population property - only 2025 and 2050 available
  const is2050 = time === "2050"
  const popProperty = is2050 ? "Population_2050" : "Population_2025"
  const displayYear = is2050 ? "2050" : "2025"

  const population = props[popProperty]
  const name = props.Agglomeration_Name || "Unknown"

  if (population) {
    const formattedPop = population.toLocaleString()

    return `
      <div class="popup-content">
        <div class="value-text"><strong>${name}</strong></div>
        <div style="text-align: center; margin-top: 5px;">
          Population (${displayYear}): ${formattedPop}
        </div>
      </div>
    `
  }

  return null
}

/**
 * Get popup content for water stress layer
 * @param {Object} feature - GeoJSON feature
 * @param {string} time - Current time period
 * @param {string} scenario - Current scenario (low/high)
 * @returns {string|null} HTML content for popup
 */
function getWaterStressPopupContent(feature, time, scenario) {
  const props = feature.properties
  const basinName = props.name_1 || "Water Basin"

  let stressLabel, stressRaw
  const timeNormalized = time ? time.toLowerCase() : "past"

  if (timeNormalized === "past" || timeNormalized === "hist") {
    // Baseline uses bws_label and bws_raw
    stressLabel = props.bws_label || "No data"
    stressRaw = props.bws_raw
  } else {
    // Future data (2050/2080) uses scenario-specific fields
    const scenarioNormalized = scenario ? scenario.toLowerCase() : "high"
    const scenarioPrefix = scenarioNormalized === "low" ? "opt" : "pes"
    const year = timeNormalized === "2080" ? "80" : "50"
    const labelField = `${scenarioPrefix}${year}_ws_x_l`
    const rawField = `${scenarioPrefix}${year}_ws_x_r`

    stressLabel = props[labelField] || "No data"
    stressRaw = props[rawField]
  }

  return `
    <div class="popup-content">
      <div class="value-text"><strong>${basinName}</strong></div>
      <div style="text-align: center; margin-top: 5px;">
        Water Stress: ${stressLabel}
        ${stressRaw != null ? `<br><small>(${(stressRaw * 100).toFixed(1)}%)</small>` : ""}
      </div>
    </div>
  `
}

/**
 * @type {Record<string, ContextLayerConfig>}
 */
export const contextLayerConfigs = {
  "Urban population": {
    name: "Urban population",
    type: "point",
    getPopupContent: getPopulationPopupContent,
    // Distance threshold for click detection (in meters)
    clickThreshold: 20000,
    // Popup display options
    popupOptions: {
      maxWidth: 350,
      minWidth: 200,
      className: "compact-popup", // CSS class for styling
    },
  },
  "Agroclimatic zones": {
    name: "Agroclimatic zones",
    type: "polygon",
    // No `url`: the loader resolves the file per active country from its
    // `agroZonesFilename` + `geojsonBaseUrl` (Kenya: kenya_dissolved.geojson on
    // AEZ_Name; Ghana: ghana_agro.geojson on Name). See getContextLayerFilename.
    getPopupContent: () => null, // No popup for this layer
    clickThreshold: 0,
    popupOptions: {},
  },
  "Livestock density": {
    name: "Livestock density",
    type: "polygon",
    // No `url`: the loader builds the filename (kenya_livestock_tlu.geojson) and
    // tries the local static/ copy first, then falls back to the Hetzner bucket
    // once the file is uploaded there for production.
    getPopupContent: () => null, // Polygon popups are not yet supported (see MapPopup.svelte)
    clickThreshold: 0,
    popupOptions: {},
  },
  "Bund suitability": {
    name: "Bund suitability",
    type: "wms",
    wmsEndpoint:
      "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_kenya/wms",
    wmsLayer: "kenya_bunds_justdiggit_v20260603",
    wmsStyle: "kenya_bunds_burgundy_binary_raster",
    wmsVersion: "1.3.0",
    legendUrl:
      "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_kenya/ows?service=WMS&version=1.3.0&request=GetLegendGraphic&format=image%2Fpng&width=20&height=20&layer=kenya_bunds_justdiggit_v20260603",
    attribution: "Justdiggit",
    // Binary suitability raster: GRAY_INDEX 1 = suitable, 0 = not suitable.
    wmsValueLabels: {
      present: "Suitable for bunds",
      absent: "Not suitable",
      none: "No data at this location",
    },
    getPopupContent: () => null,
    clickThreshold: 0,
    popupOptions: { maxWidth: 300, minWidth: 200, className: "compact-popup" },
  },
  "Tree cover (FMNR) suitability": {
    name: "Tree cover (FMNR) suitability",
    type: "wms",
    wmsEndpoint:
      "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_kenya/wms",
    wmsLayer: "kenya_treecover_fmnr_justdiggit_v20260603",
    wmsStyle: "kenya_treecover_fmnr_purple_binary_raster",
    wmsVersion: "1.3.0",
    legendUrl:
      "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_kenya/ows?service=WMS&version=1.3.0&request=GetLegendGraphic&format=image%2Fpng&width=20&height=20&layer=kenya_treecover_fmnr_justdiggit_v20260603",
    attribution: "Justdiggit",
    // Binary suitability raster: GRAY_INDEX 1 = suitable, 0 = not suitable.
    wmsValueLabels: {
      present: "Suitable for tree cover (FMNR)",
      absent: "Not suitable",
      none: "No data at this location",
    },
    getPopupContent: () => null,
    clickThreshold: 0,
    popupOptions: { maxWidth: 300, minWidth: 200, className: "compact-popup" },
  },
  "Desertification risk": {
    name: "Desertification risk",
    type: "wms",
    // Base config = Kenya. Ghana and Zimbabwe override the endpoint/layer below
    // (byCountry); all three show three classes (High / Moderate / Low).
    wmsEndpoint:
      "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_kenya/wms",
    wmsLayer: "kenya_desertification_risk_v20260805",
    wmsStyle: "kenya_desertification_risk_raster",
    wmsVersion: "1.3.0",
    legendUrl:
      "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_kenya/ows?service=WMS&version=1.3.0&request=GetLegendGraphic&format=image%2Fpng&width=20&height=20&layer=kenya_desertification_risk_v20260805",
    // Classified raster: GRAY_INDEX 2 (high) → 4 (low), matching the Kenya SLD's
    // three ColorMap entries; 128 is the nodata fill (per WCS DescribeCoverage).
    wmsNoDataValues: [128],
    byCountry: {
      ghana: {
        wmsEndpoint:
          "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_ghana/wms",
        wmsLayer: "ghana_desertification_risk_v20260928",
        wmsStyle: "ghana_desertification_risk_raster",
        // The Ghana raster only holds values 1–3 (verified by sampling a full
        // GetMap render: #C0392B, #FFAA01, #A3FF74 — the SLD's 4th colour never
        // appears). The server SLD labels those 1 = "Very high" … 4 = "Low", so
        // its GetLegendGraphic is off by one. Draw the legend ourselves instead
        // and label the three classes High / Moderate / Low (colours as drawn).
        legendUrl: null,
        legendItems: [
          { color: "#C0392B", label: "High desertification risk" },
          { color: "#FFAA01", label: "Moderate desertification risk" },
          { color: "#A3FF74", label: "Low desertification risk" },
        ],
        wmsClassLabels: {
          "1": "High desertification risk",
          "2": "Moderate desertification risk",
          "3": "Low desertification risk",
        },
        // Ghana raster (EPSG:32631, ~10 m) uses 0 as its nodata fill, not 128
        // (per WCS DescribeCoverage nilValue).
        wmsNoDataValues: [0],
      },
      zimbabwe: {
        wmsEndpoint:
          "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_zimbabwe/wms",
        wmsLayer: "zimbabwe_desertification_risk_v20261022",
        // No named style: the layer's default style is the Kenya SLD (2 = high,
        // 3 = moderate, 4 = low), but requesting it by name in this workspace
        // returns StyleNotDefined.
        wmsStyle: "",
        legendUrl:
          "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_zimbabwe/ows?service=WMS&version=1.3.0&request=GetLegendGraphic&format=image%2Fpng&width=20&height=20&layer=zimbabwe_desertification_risk_v20261022",
        // Same value scheme and 128 nodata fill as Kenya (sampled on a grid
        // across the country: only 2, 3, 4 and 128 occur). The report groups
        // overlay values 1–2 as High, so 1 is labelled too in case it occurs.
        wmsClassLabels: {
          "1": "High desertification risk",
          "2": "High desertification risk",
          "3": "Moderate desertification risk",
          "4": "Low desertification risk",
        },
      },
    },
    wmsClassLabels: {
      "2": "High desertification risk",
      "3": "Moderate desertification risk",
      "4": "Low desertification risk",
    },
    wmsValueLabels: {
      none: "No data at this location",
    },
    getPopupContent: () => null,
    clickThreshold: 0,
    popupOptions: { maxWidth: 300, minWidth: 200, className: "compact-popup" },
  },
  "Population density": {
    name: "Population density",
    type: "wms",
    // One 11-band coverage per country (people per km², 1 km): band 1 = 2025,
    // bands 2–6 = 2050 SSP1–5, bands 7–11 = 2080 SSP1–5. Built by
    // build_worldpop_density.py, kept with the data on the project drive
    // (Climate atlas/Data/worldpop/scripts), not in this repo. Each style draws one band in the same
    // five Degree of Urbanisation classes; the popup reads all 11 bands from a
    // single GetFeatureInfo (see utils/populationPopup.js).
    // No base endpoint: the layer only exists for countries listed in byCountry
    // (and in that country's layerAvailability).
    attribution: "WorldPop",
    wmsVersion: "1.3.0",
    wmsPopup: "populationDensity",
    legendUrl: null,
    // Drawn by the viewer so the legend is identical for every time step —
    // colours and breaks mirror the SLDs.
    legendItems: [
      { color: "#54278F", label: "More than 1,500" },
      { color: "#756BB1", label: "300 – 1,500" },
      { color: "#9E9AC8", label: "50 – 300" },
      { color: "#CBC9E2", label: "Fewer than 50" },
      { color: "#F7F7F7", label: "No settlements detected" },
    ],
    byCountry: {
      ghana: {
        wmsEndpoint:
          "https://climate-adaptation-services.geospatialhosting.com/geoserver/cia_ghana/wms",
        wmsLayer: "ghana_population_density_v20261123",
        wmsStyleByTime: {
          Past: "ghana_population_density_2025",
          "2050": "ghana_population_density_2050",
          "2080": "ghana_population_density_2080",
        },
      },
      kenya: {
        // Kenya deliberately reuses Ghana's styles on GeoServer (same classes
        // and colours). Those live in workspace cia_ghana, so this goes
        // through the global /wms endpoint with a workspace-prefixed layer name;
        // via cia_kenya/wms the styles are not found.
        wmsEndpoint:
          "https://climate-adaptation-services.geospatialhosting.com/geoserver/wms",
        wmsLayer: "cia_kenya:kenya_population_density_v20261223",
        wmsStyleByTime: {
          Past: "ghana_population_density_2025",
          "2050": "ghana_population_density_2050",
          "2080": "ghana_population_density_2080",
        },
      },
      zimbabwe: {
        // Reuses Ghana's styles, like Kenya (see above).
        wmsEndpoint:
          "https://climate-adaptation-services.geospatialhosting.com/geoserver/wms",
        wmsLayer: "cia_zimbabwe:zimbabwe_population_density_v20261223",
        wmsStyleByTime: {
          Past: "ghana_population_density_2025",
          "2050": "ghana_population_density_2050",
          "2080": "ghana_population_density_2080",
        },
      },
    },
    getPopupContent: () => null,
    clickThreshold: 0,
    popupOptions: { maxWidth: 360, minWidth: 300, className: "compact-popup" },
  },
}

/**
 * Agro-ecological zone palettes per country — single source of truth for both
 * the map fill (BackgroundMap) and the legend (LegendCard), so they never drift.
 * Ordered as they should appear in the legend. Zone names MUST match the source
 * GeoJSON's category value exactly (Kenya reads property `AEZ_Name`, Ghana `Name`).
 * @type {Record<string, Array<{name: string, color: string}>>}
 */
export const aezZonesByCountry = {
  kenya: [
    { name: "Coastal Lowland", color: "#2E86AB" },
    { name: "Inner Lowland", color: "#F6AE2D" },
    { name: "Lower Highland", color: "#4A7C59" },
    { name: "Lower Midland", color: "#86BA90" },
    { name: "Nairobi City", color: "#E84855" },
    { name: "Tropical Alpine", color: "#9B5DE5" },
    { name: "Upper Highland", color: "#1B4332" },
    { name: "Upper Midland", color: "#95D5B2" },
    { name: "Waterbody", color: "#48CAE4" },
  ],
  // Ghana ecological zones, wet (south) → dry (north). "Decidous forest" is
  // spelled as in the source data — do not correct it or the join breaks.
  ghana: [
    { name: "Wet evergreen", color: "#1B5E20" },
    { name: "Moist evergreen", color: "#2E7D32" },
    { name: "Decidous forest", color: "#66BB6A" },
    { name: "Transitional zone", color: "#C5E1A5" },
    { name: "Coastal savanna", color: "#F4A259" },
    { name: "Guinea savanna", color: "#E9C46A" },
    { name: "Sudan savanna", color: "#CE9B51" },
    { name: "Waterbody - Volta lake", color: "#48CAE4" },
  ],
}

/**
 * Fill color for an agro-ecological zone, by country + zone name.
 * @param {string} countryCode
 * @param {string} zoneName
 * @returns {string} Hex color (gray fallback for unknown zones)
 */
export function getAezColor(countryCode, zoneName) {
  const zones = aezZonesByCountry[(countryCode || "").toLowerCase()] || []
  return zones.find((z) => z.name === zoneName)?.color || "#888888"
}

/**
 * Get list of all context layer names
 * @returns {string[]}
 */
export function getContextLayerNames() {
  return Object.keys(contextLayerConfigs)
}

/**
 * Check if a layer is a context layer
 * @param {string} layerName - Name of the layer
 * @returns {boolean}
 */
export function isContextLayer(layerName) {
  return layerName in contextLayerConfigs
}

/**
 * Get configuration for a context layer. When a country code is given and the
 * layer defines a `byCountry` entry for it, that override is merged over the
 * base config (so e.g. Kenya and Ghana can share one "Desertification risk"
 * layer name but point at different WMS layers).
 * @param {string} layerName - Name of the layer
 * @param {string} [countryCode] - Active country code (case-insensitive)
 * @returns {ContextLayerConfig|null}
 */
export function getContextLayerConfig(layerName, countryCode) {
  const base = contextLayerConfigs[layerName]
  if (!base) return null
  const override = countryCode ? base.byCountry?.[countryCode.toLowerCase()] : null
  return override ? { ...base, ...override } : base
}

/**
 * WMS style to request for a context layer at a given layer time. Layers with
 * `wmsStyleByTime` switch style (= band) per time step; anything that is not
 * 2050/2080 counts as 'Past'. Falls back to the fixed `wmsStyle`.
 * @param {ContextLayerConfig|null} config
 * @param {string} [time]
 * @returns {string}
 */
export function getWmsStyle(config, time) {
  const byTime = config?.wmsStyleByTime
  if (byTime) {
    const key = time === "2050" || time === "2080" ? time : "Past"
    return byTime[key] || byTime.Past || ""
  }
  return config?.wmsStyle || ""
}
