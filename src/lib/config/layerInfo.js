/**
 * Layer information configuration
 * Contains metadata about each layer: description, source, baseline, resolution, etc.
 */

/**
 * @typedef {Object} LayerInfo
 * @property {string} description - Description shown for historical data
 * @property {string} [projectionDescription] - Description shown for projection data
 * @property {string} [historicalSource] - Data source for historical/observational data
 * @property {string} [historicalSourceUrl] - URL for the historical data source
 * @property {string} [projectionSource] - Data source for projection data
 * @property {string} [projectionSourceUrl] - URL for the projection data source
 * @property {string} [source] - Fallback source (used when same for both periods)
 * @property {string} [sourceUrl] - Fallback source URL
 * @property {string} [baseline] - Baseline period
 * @property {string} [historicalResolution] - Spatial resolution for historical data
 * @property {string} [projectionResolution] - Spatial resolution for projection data
 * @property {string} [resolution] - Fallback resolution (used when same for both periods)
 * @property {Partial<Record<'Past'|'2050'|'2080', string>>} [periods] - What each time step means for this layer, shown in the "Time period" info tooltip (e.g. Past: 'modelled estimate for 2025'). Layers without it get the default climate periods (1981–2010 / 2036–2065 / 2066–2095).
 * @property {string} [classification] - How the legend classes were chosen (shown as a "Classes" row in the info panel)
 * @property {string} [classificationUrl] - Link for the classification method
 * @property {string} [scenarioLabel] - Scenario shown in the info panel for 2050/2080 when the layer does not follow the Low/High climate scenario
 * @property {Record<string, Partial<LayerInfo>>} [byCountry] - Per-country overrides (lowercase country code), merged over the base entry by getLayerInfo
 */

/**
 * Information for all map layers
 * @type {Record<string, LayerInfo>}
 */
export const layerInfo = {
  // Climate layers - Temperature
  'Maximum temperature': {
    description: 'Yearly mean of daily maximum temperatures.',
    projectionDescription: 'Projected change in average maximum temperature compared to the baseline period (1981–2010).',
    historicalSource: 'ERA5',
    historicalSourceUrl: 'https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels',
    projectionSource: 'ISIMIP3b',
    projectionSourceUrl: 'https://www.isimip.org/',
    baseline: '1981–2010',
    historicalResolution: '0.25°',
    projectionResolution: '0.5°'
  },
  'Minimum temperature': {
    description: 'Yearly mean of daily minimum temperatures.',
    projectionDescription: 'Projected change in average minimum temperature compared to the baseline period (1981–2010).',
    historicalSource: 'ERA5',
    historicalSourceUrl: 'https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels',
    projectionSource: 'ISIMIP3b',
    projectionSourceUrl: 'https://www.isimip.org/',
    baseline: '1981–2010',
    historicalResolution: '0.25°',
    projectionResolution: '0.5°'
  },
  'Average temperature': {
    description: 'Yearly average temperature.',
    projectionDescription: 'Projected change in average temperature compared to the baseline period (1981–2010).',
    historicalSource: 'ERA5',
    historicalSourceUrl: 'https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels',
    projectionSource: 'ISIMIP3b',
    projectionSourceUrl: 'https://www.isimip.org/',
    baseline: '1981–2010',
    historicalResolution: '0.25°',
    projectionResolution: '0.5°'
  },

  // Climate layers - Precipitation
  'Total rainfall': {
    description: 'Yearly rainfall.',
    projectionDescription: 'Projected change in yearly rainfall compared to the baseline period (1981–2010).',
    historicalSource: 'CHIRPSv2',
    historicalSourceUrl: 'https://www.chc.ucsb.edu/data/chirps',
    projectionSource: 'ISIMIP3b',
    projectionSourceUrl: 'https://www.isimip.org/',
    baseline: '1981–2010',
    historicalResolution: '0.05°',
    projectionResolution: '0.5°'
  },
  'Days above 20 mm': {
    description: 'Number of days per year with more than 20mm rainfall (heavy rain days).',
    projectionDescription: 'Projected change in the number of days per year with more than 20mm rainfall compared to the baseline period (1981–2010).',
    historicalSource: 'CHIRPSv2',
    historicalSourceUrl: 'https://www.chc.ucsb.edu/data/chirps',
    projectionSource: 'ISIMIP3b',
    projectionSourceUrl: 'https://www.isimip.org/',
    baseline: '1981–2010',
    historicalResolution: '0.05°',
    projectionResolution: '0.5°'
  },
  'Dry spells': {
    description: 'Number of periods per year with 5 consecutive days without significant rainfall.',
    projectionDescription: 'Projected change in the number of periods per year with 5 consecutive days without significant rainfall compared to the baseline period (1981–2010).',
    historicalSource: 'CHIRPSv2',
    historicalSourceUrl: 'https://www.chc.ucsb.edu/data/chirps',
    projectionSource: 'ISIMIP3b',
    projectionSourceUrl: 'https://www.isimip.org/',
    baseline: '1981–2010',
    historicalResolution: '0.05°',
    projectionResolution: '0.5°'
  },

  // Climate layers - Threshold
  'Days above 35°C': {
    description: 'Number of days per year where the maximum temperature exceeds 35°C.',
    historicalSource: 'Critical Threshold Explorer',
    historicalSourceUrl: 'https://cte-zeta.vercel.app/?t1=35&years=2036-2065&scenario=ssp585&months=1-12',
    projectionSource: 'Critical Threshold Explorer',
    projectionSourceUrl: 'https://cte-zeta.vercel.app/?t1=35&years=2036-2065&scenario=ssp585&months=1-12',
    baseline: '1981–2010',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  },

  // GeoJSON layers
  'Water Stress': {
    description: 'Ratio of water withdrawals to available water supply per basin.',
    source: 'World Resources Institute, Aqueduct',
    sourceUrl: 'https://www.wri.org/aqueduct'
  },
  'River Flood': {
    description: 'Expected flood inundation depth during a 1-in-100 year flood event.',
    source: 'World Resources Institute, Aqueduct Floods',
    sourceUrl: 'https://www.wri.org/aqueduct'
  },
  // Method text follows the final report (static/desertification-risk-report.pdf,
  // condensed edition Nov 2026), which the Source link opens. The shared method
  // is DESERTIFICATION_METHOD; each country appends its own weighting and
  // validation status below the layerInfo object.
  'Desertification risk': {
    description: '',
    source: 'Multi-Criteria Desertification Risk Model: Ghana, Zimbabwe, Kenya. Final report by Mohammed Hamed Hassan Abubakr, Climate Adaptation Services / SAFE4ALL (2026)',
    sourceUrl: '/desertification-risk-report.pdf',
    resolution: '10 m grid (climate, population and livestock inputs are coarser)',
    byCountry: {}
  },
  // Impact theme — per-crop+season entries are added dynamically below the
  // layerInfo object via the for-loop. See cropLayerNames.

  // Context layers
  'Urban population': {
    description: 'Agglomerations with over 10,000 people.',
    source: 'Africapolis',
    sourceUrl: 'https://africapolis.org/',
    periods: { Past: 'population in 2025', '2050': 'projected population in 2050' }
  },
  'Population density': {
    description: 'Modelled estimate of the number of people per km² in 2025, on a 1 km grid. These are not census counts: WorldPop distributes census-based population figures across the grid using satellite and other geographic data. Classes follow the Degree of Urbanisation thresholds (50, 300 and 1,500 people per km²). Population is only mapped where satellite data detect built-up settlement; other areas show as "No settlements detected". This does not mean nobody lives there: small or scattered dwellings can be missed.',
    projectionDescription: 'Projected number of people per km² under the "middle of the road" socioeconomic scenario (SSP2). As in 2025, people are only mapped where settlement is detected or projected. The projections also concentrate people in and around larger settlements, so some sparsely populated rural areas that are populated in 2025 turn to "No settlements detected". This follows from how the model works and does not mean nobody will live there.',
    historicalSource: 'WorldPop Global2 R2025A v1 (constrained)',
    historicalSourceUrl: 'https://hub.worldpop.org/geodata/listing?id=136',
    projectionSource: 'WorldPop FuturePop SSP population projections, R2026A v1.0',
    projectionSourceUrl: 'https://data.worldpop.org/repo/prj/FuturePop/SSPs_1km_v1/R2026A/',
    baseline: '2025',
    resolution: '1 km',
    // Only the density thresholds are borrowed; the full method also uses the
    // population size of contiguous clusters, so this is not a DEGURBA map.
    classification: 'Density thresholds of the Degree of Urbanisation',
    classificationUrl: 'https://human-settlement.emergency.copernicus.eu/degurba.php',
    // The map always shows SSP2, whatever the Low/High climate toggle says.
    scenarioLabel: 'SSP2 (middle of the road)',
    periods: {
      Past: 'modelled estimate for 2025',
      '2050': 'projection for 2050 (SSP2)',
      '2080': 'projection for 2080 (SSP2)'
    }
  },
  'Agroclimatic zones': {
    description: 'Agro-ecological zones based on climate and soil conditions.',
    source: 'RCMRD',
    sourceUrl: 'https://opendata.rcmrd.org/datasets/kenya-agro-ecological-zones/about'
  },
  'Livestock density': {
    description: 'Total Livestock Units (TLU) per km² by county. Livestock numbers are expressed in Tropical Livestock Units (TLU), a standardised measure that allows different animal species to be compared and aggregated. Conversion factors follow Jahnke (1982), the standard reference for sub-Saharan Africa. The following species are included: cattle (dairy and beef), camels, donkeys, horses, goats (dairy and meat), sheep (hair and wool), pigs, rabbits, ostriches, and all poultry (chickens, turkeys, geese, ducks, guinea fowl, pigeons, doves, and quails). Beehives and crocodiles are excluded.',
    source: 'Ministry of Agriculture and Livestock Development, State Department for Livestock Development',
    sourceUrl: null,
    baseline: '2024',
    projectionResolution: 'County (GADM admin1)'
  },

  // Gridded indicator layers (0.5° impact data delivery)
  // Source confirmed 2026-08: ISIMIP3b, for the historical slice as well as the
  // projections, so a single `source` covers both periods.
  'Wind speed': {
    description: 'Average wind speed at 100 m above the ground — the hub height of a utility-scale turbine, so this reads as a wind-energy resource rather than as wind at the surface.',
    projectionDescription: 'Projected change in average wind speed at 100 m, as a percentage of the 1985-2014 baseline.',
    source: 'ISIMIP3b',
    sourceUrl: 'https://www.isimip.org/',
    baseline: '1985–2014',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  },
  'Heat stress': {
    description: 'Wet Bulb Globe Temperature (WBGT), a heat-stress index that combines temperature, humidity, wind and solar radiation into the heat load a working body actually experiences. Higher values mean less of the day can be worked safely.',
    projectionDescription: 'Projected change in Wet Bulb Globe Temperature (WBGT) compared to the baseline period (1985–2014). WBGT combines temperature, humidity, wind and solar radiation into the heat load a working body actually experiences.',
    source: 'ISIMIP3b',
    sourceUrl: 'https://www.isimip.org/',
    baseline: '1985–2014',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  },
  'Tropical nights': {
    description: 'Nights per year that stay warm — conventionally a night whose minimum temperature does not fall below 20 °C, giving the body no chance to cool down after a hot day. Southern Ghana already sits close to every night of the year, so the room to rise is mostly in the north.',
    projectionDescription: 'Projected change in the number of warm nights per year compared to the baseline period (1985–2014). Cells already near 365 nights cannot rise further, so the increase concentrates in the north.',
    source: 'ISIMIP3b',
    sourceUrl: 'https://www.isimip.org/',
    baseline: '1985–2014',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  },
  'Potential evapotranspiration': {
    description: 'How much water the atmosphere could draw from a well-watered surface — a measure of atmospheric demand for water, not of the evaporation that actually happens. Higher values mean soils and crops lose more water for the same rainfall.',
    projectionDescription: 'Projected change in potential evapotranspiration compared to the baseline period (1985–2014).',
    source: 'ISIMIP3b',
    sourceUrl: 'https://www.isimip.org/',
    baseline: '1985–2014',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  },
  'Soil moisture': {
    description: 'Water held in the soil and available to plants.',
    projectionDescription: 'Projected change in soil moisture compared to the baseline period (1985–2014).',
    source: 'ISIMIP3b',
    sourceUrl: 'https://www.isimip.org/',
    baseline: '1985–2014',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  },
  'Runoff': {
    description: 'The share of rainfall that flows off the land into streams and rivers instead of soaking into the soil or evaporating. Both flood peaks and dry-season river levels depend on it.',
    projectionDescription: 'Projected change in runoff compared to the baseline period (1985–2014), as a percentage of that baseline.',
    source: 'ISIMIP3b',
    sourceUrl: 'https://www.isimip.org/',
    baseline: '1985–2014',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  },
  'Tree cover': {
    description: 'Modelled share of the area covered by tree canopy.',
    projectionDescription: 'Projected change in tree cover compared to the baseline period (1985–2014), in percentage points.',
    source: 'ISIMIP3b',
    sourceUrl: 'https://www.isimip.org/',
    baseline: '1985–2014',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  },
  'Solar PV potential': {
    description: 'Electricity a photovoltaic installation yields per year per square metre of panel. It falls when it gets hotter, because panels lose efficiency, and when it gets cloudier.',
    projectionDescription: 'Projected change in photovoltaic yield compared to the baseline period (1985–2014), as a percentage of that baseline.',
    source: 'ISIMIP3b',
    sourceUrl: 'https://www.isimip.org/',
    baseline: '1985–2014',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  },

  // Solution layers (Justdiggit suitability rasters)
  'Bund suitability': {
    description: 'Areas suitable for constructing water-retention bunds — earthen structures that capture rainwater and reduce runoff to restore degraded land.',
    source: 'Justdiggit',
    sourceUrl: 'https://justdiggit.org/'
  },
  'Tree cover (FMNR) suitability': {
    description: 'Areas suitable for Farmer Managed Natural Regeneration (FMNR), a low-cost restoration technique that regrows trees and shrubs from existing rootstock and seeds.',
    source: 'Justdiggit',
    sourceUrl: 'https://justdiggit.org/'
  }
};

// Populate Impact theme crop metadata. Baseline and source come from the
// embedded metadata of the per-country admin2 deltas file (kenya_/ghana_).
// Crops with two entries (long rains / short rains) reflect Kenya's bimodal
// rainfall regime — two distinct growing seasons per year, modelled separately.
// Ghana crops are single-season (no suffix) and get no season clause.
const SEASON_INFO = {
  'long rains': 'long rains growing season',
  'short rains': 'short rains growing season'
};
// Shared model/methodology tail, identical for every crop+season.
const CROP_MODEL_NOTE = 'Future window (2036–2065 or 2066–2095) vs. 1981–2010 reference, CMIP6 multi-model ensemble median (10 GCMs), LPJmL crop model. Projected gains may be overstated because LPJmL includes CO2 fertilization and assumes unlimited nitrogen, while real-world nutrient limitations may constrain these benefits.';
const cropLayerNames = [
  // Kenya (bimodal)
  'Maize (long rains)',
  'Maize (short rains)',
  'Beans (long rains)',
  'Beans (short rains)',
  'Sorghum (long rains)',
  'Sorghum (short rains)',
  'Millet',
  'Pigeon peas',
  'Potatoes',
  // Ghana (single season); 'Millet' already defined above (shared cropKey)
  'Maize',
  'Rice',
  'Sorghum',
  'Beans',
  'Pulses',
  'Groundnuts',
  'Soybean',
  'Cassava',
  'Taro',
  'Yams'
];
for (const name of cropLayerNames) {
  const cropLabel = name.replace(/\s*\(.*\)/i, '').toLowerCase();
  const seasonMatch = name.match(/\((long rains|short rains)\)/);
  const seasonClause = seasonMatch ? ` for the ${SEASON_INFO[seasonMatch[1]]}` : '';
  const fullText = `Projected change in ${cropLabel} yield${seasonClause}. ${CROP_MODEL_NOTE}`;
  layerInfo[name] = {
    description: fullText,
    projectionDescription: fullText,
    projectionSource: 'Ignacio Saldivia Gonzatti; LPJmL crop model',
    projectionSourceUrl: null,
    baseline: '1981–2010',
    projectionResolution: 'GADM admin2'
  };
}

// Labour productivity: one layer per work intensity, identical wording apart
// from the intensity itself. Same 0.5° delivery as the other gridded indicators.
/** @type {Record<string, string>} */
const WORK_INTENSITIES = {
  'Labour productivity (light work)': 'light',
  'Labour productivity (moderate work)': 'moderate',
  'Labour productivity (heavy work)': 'heavy',
  'Labour productivity (very heavy work)': 'very heavy'
};
for (const [name, intensity] of Object.entries(WORK_INTENSITIES)) {
  layerInfo[name] = {
    description: `The share of the working day that can still be worked at ${intensity} physical intensity before heat forces rest. It follows from heat stress: as Wet Bulb Globe Temperature rises, more of the day has to be spent recovering. Each intensity is drawn on its own colour scale, so shades are not comparable between the four layers.`,
    projectionDescription: `Projected change in the share of the working day that can be worked at ${intensity} physical intensity, in percentage points compared to the baseline period (1985–2014).`,
    source: 'ISIMIP3b',
    sourceUrl: 'https://www.isimip.org/',
    baseline: '1985–2014',
    historicalResolution: '0.5°',
    projectionResolution: '0.5°'
  };
}

// Gridded ISIMIP indicators (every entry on the 1985–2014 baseline): the past is
// modelled, not observed, and on a different reference period than the climate
// layers; the future windows follow scripts/build_ghana_grid_indicators.py.
for (const info of Object.values(layerInfo)) {
  if (info.baseline === '1985–2014' && !info.periods) {
    info.periods = {
      Past: 'modelled data for 1985–2014',
      '2050': 'projected change for 2036–2065',
      '2080': 'projected change for 2066–2095'
    };
  }
}

// Desertification risk: one shared method, plus a per-country note on how the
// weights were set and how far the map has been validated (report §3–§6).
// Kept short on purpose: the info popup is 280px wide. The full method is in
// the report behind the Source link.
const DESERTIFICATION_METHOD = 'Relative desertification risk from a multi-criteria model based on the MEDALUS framework. It combines 11 indicators of climate (aridity, soil moisture, temperature), vegetation health (NDVI), soil and slope, land cover and human pressure (livestock, population, distance to settlements and roads). Each indicator is scored 1–5 and the scores are combined with country-specific weights. High risk marks conditions associated with degradation; it does not prove that land is degrading there and is not a forecast. Maps are comparable within a country, not between countries.';
/** @type {Record<string, string>} */
const DESERTIFICATION_COUNTRY_NOTES = {
  kenya: 'Kenya: expert-based weights, with aridity (25%) and NDVI (18%) weighted most. Checked visually against satellite imagery; quantitative validation is pending, so treat the map as provisional.',
  ghana: 'Ghana: weights from an Analytic Hierarchy Process, with NDVI (25%) and aridity (22%) weighted most. The map agrees broadly with UNCCD land-degradation data and with expert field knowledge of the Tamale area; it has not been validated in the field.',
  zimbabwe: 'Zimbabwe: weights from an Analytic Hierarchy Process, with NDVI (25%) and aridity (22%) weighted most. Checked visually against satellite imagery; quantitative validation is pending, so treat the map as provisional.'
};
{
  const entry = layerInfo['Desertification risk'];
  entry.description = DESERTIFICATION_METHOD;
  entry.byCountry = {};
  for (const [code, note] of Object.entries(DESERTIFICATION_COUNTRY_NOTES)) {
    entry.byCountry[code] = { description: `${DESERTIFICATION_METHOD} ${note}` };
  }
}

/**
 * Get information for a specific layer. When a country code is given and the
 * entry has a `byCountry` override for it, that override is merged over the base.
 * @param {string} layerName - Name of the layer
 * @param {string} [countryCode] - Active country code (case-insensitive)
 * @returns {LayerInfo|null}
 */
export function getLayerInfo(layerName, countryCode) {
  const base = layerInfo[layerName];
  if (!base) return null;
  const override = countryCode ? base.byCountry?.[countryCode.toLowerCase()] : null;
  return override ? { ...base, ...override } : base;
}
