<script>
  import { browser } from "$app/environment"
  import { page } from "$app/stores"
  import { getLegendItems } from "$lib/utils/geojsonStyles.js"
  import { isGeojsonLayer, getGeojsonLayerLegend } from "$lib/config/geojsonLayers.js"
  import { isGridIndicatorLayer, getGridIndicatorSubhead } from "$lib/config/gridIndicatorLayers.js"
  import { aezZonesByCountry } from "$lib/config/contextLayers.js"
  import { getLayerInfo } from "$lib/config/layerInfo.js"

  // Active country (from the ?country= URL param), for per-country legends.
  $: countryCode = ($page.url.searchParams.get("country") || "zimbabwe").toLowerCase()

  // Props — one card describes one layer
  /** @type {string} */
  export let layerName = ""
  /** @type {string} */
  export let dataType = "geojson"
  /** @type {string|null} */
  export let legendLayerId = null
  /** @type {string|null} */
  export let wmsEndpoint = null
  /** @type {string|null} */
  export let legendUrl = null
  /** Viewer-drawn legend rows for WMS context layers; wins over legendUrl. @type {Array<{color: string, label: string}>|null} */
  export let legendItems = null
  /** This layer's own time period. @type {string} */
  export let time = "Past"
  /** This layer's own emissions scenario. @type {string} */
  export let scenario = "High"

  // State for info panel
  let showInfo = false
  /** Legend card root + computed popup position. The info popup uses
   *  position: fixed so it escapes the legend stack's overflow clipping
   *  (.legend-stack has overflow-y:auto, which also clips horizontally). */
  /** @type {HTMLElement | undefined} */
  let cardEl
  let infoPopupStyle = ""
  /** Legend body hidden, header only (toggle shown on phones/tablets). */
  let collapsed = false

  function toggleInfo() {
    showInfo = !showInfo
    if (showInfo && browser && cardEl) {
      const r = cardEl.getBoundingClientRect()
      // Mirror the old absolute anchoring (left of the card, bottom-aligned),
      // but in viewport coordinates so overflow can't clip it.
      const right = Math.round(window.innerWidth - r.left + 12)
      const bottom = Math.round(window.innerHeight - r.bottom)
      // Cap the height at the space above the anchor so a long description
      // scrolls instead of running off the top of the screen.
      const maxHeight = Math.max(160, Math.round(r.bottom - 12))
      if (r.left - 12 < 300) {
        // No room left of the card (phones, or a wide legend on a narrow
        // screen): show the popup as a sheet across the bottom of the screen
        // instead of letting it run off the left edge.
        infoPopupStyle = `left:12px; right:12px; bottom:12px; min-width:0; max-width:none; max-height:70vh; overflow-y:auto; box-sizing:border-box;`
      } else {
        infoPopupStyle = `right:${right}px; bottom:${bottom}px; max-height:${maxHeight}px; overflow-y:auto; box-sizing:border-box;`
      }
    }
  }

  // Hover hint on the "i". Like the info popup, it uses position: fixed with
  // viewport coordinates so the legend stack's overflow can't clip it — and we
  // anchor its right edge to the icon so it extends leftward over the card
  // instead of spilling past the card's right edge.
  let showTip = false
  let tipStyle = ""
  /** @param {MouseEvent} event */
  function showTooltip(event) {
    if (!browser) return
    const r = /** @type {HTMLElement} */ (event.currentTarget).getBoundingClientRect()
    const right = Math.round(window.innerWidth - r.right)
    const bottom = Math.round(window.innerHeight - r.top + 8)
    tipStyle = `right:${right}px; bottom:${bottom}px;`
    showTip = true
  }
  function hideTooltip() {
    showTip = false
  }

  /**
   * Abbreviate temperature layer names for the legend header display only.
   * @param {string} name
   * @returns {string}
   */
  const abbreviateLayerName = (name) => {
    if (!name) return name
    return name
      .replace(/Maximum/gi, "Max")
      .replace(/Minimum/gi, "Min")
      .replace(/Average/gi, "Avg")
      .replace(/temperature/gi, "temp")
  }

  // Derived state
  $: isShowingChange = time === "2050" || time === "2080"
  $: displayedLayerName = abbreviateLayerName(layerName)
  $: layerInfoData = getLayerInfo(layerName, countryCode)

  // Get scenario label for display
  $: scenarioLabel = scenario === "Low" ? "SSP1-2.6" : "SSP5-8.5"

  // Determine displayed resolution and source based on time period
  $: displayedResolution = layerInfoData
    ? isShowingChange
      ? layerInfoData.projectionResolution || layerInfoData.resolution || null
      : layerInfoData.historicalResolution || layerInfoData.resolution || null
    : null
  $: displayedSource = layerInfoData
    ? isShowingChange
      ? layerInfoData.projectionSource || layerInfoData.source || null
      : layerInfoData.historicalSource || layerInfoData.source || null
    : null
  $: displayedSourceUrl = layerInfoData
    ? isShowingChange
      ? layerInfoData.projectionSourceUrl || layerInfoData.sourceUrl || null
      : layerInfoData.historicalSourceUrl || layerInfoData.sourceUrl || null
    : null

  /** @type {string[]} */
  const climateLayerNames = ["Maximum temperature", "Minimum temperature", "Average temperature", "Total rainfall", "Days above 20 mm", "Dry spells"]

  /**
   * Check if a layer is one of the climate layers that show change for projections
   * @param {string} layer
   * @returns {boolean}
   */
  const isClimateLayer = (layer) => {
    if (!layer) return false
    return climateLayerNames.some((cl) => layer.toLowerCase().includes(cl.toLowerCase()))
  }

  const formatLegendTitle = (title) => {
    const titleMap = {
      "Maximum temperature": "Max temp.",
      "Minimum temperature": "Min temp.",
      "Average temperature": "Avg temp.",
      "Total rainfall": "Total rainfall",
      "Days above 20 mm": "Days above 20mm",
      "Dry spells": "Dry spells",
      "Days above 35°C": "Days above 35°C",
    }

    for (const [key, value] of Object.entries(titleMap)) {
      if (title.toLowerCase().includes(key.toLowerCase())) {
        return value
      }
    }

    return title.charAt(0).toUpperCase() + title.slice(1)
  }

  /**
   * Get the legend title for projection mode (Change in ...)
   * @param {string} title - The data layer title
   * @returns {string} - The formatted change title with unit
   */
  const getChangeLegendTitle = (title) => {
    const changeUnitMap = {
      "Maximum temperature": "°C",
      "Minimum temperature": "°C",
      "Average temperature": "°C",
      "Total rainfall": "mm",
      "Days above 20 mm": "Days",
      "Dry spells": "dry spells",
    }

    for (const [key, unit] of Object.entries(changeUnitMap)) {
      if (title && title.toLowerCase().includes(key.toLowerCase())) {
        return `Change (${unit})`
      }
    }
    return "Change"
  }

  /**
   * Get the unit for the legend based on data layer
   * @param {string} dataLayer - The data layer
   * @returns {string} - The unit
   */
  const getLegendUnit = (dataLayer) => {
    const unitMap = {
      "Maximum temperature": "°C",
      "Minimum temperature": "°C",
      "Average temperature": "°C",
      "Total rainfall": "mm",
      "Days above 20 mm": "Days",
      "Days above 35°C": "Days",
      "Dry spells": "Dry spells",
      "Urban population": "People",
      "Population density": "People per km²",
      "River Flood": "Inundation depth",
      "Livestock density": "TLU/km²",
    }

    for (const [key, value] of Object.entries(unitMap)) {
      if (dataLayer && dataLayer.toLowerCase().includes(key.toLowerCase())) {
        return value
      }
    }

    return ""
  }

  /**
   * Get population legend items
   * @returns {Array<{color: string, label: string, range: string}>}
   */
  const getPopulationLegendItems = () => {
    return [
      { color: "#FFF4CC", label: "Above 10M", range: ">10M" },
      { color: "#FFE699", label: "3-10M", range: "3-10M" },
      { color: "#FFD966", label: "1-3M", range: "1-3M" },
      { color: "#F4B183", label: "300K-1M", range: "300K-1M" },
      { color: "#E07C7C", label: "100K-300K", range: "100K-300K" },
      { color: "#C55A5A", label: "30K-100K", range: "30K-100K" },
      { color: "#8B3A3A", label: "10K-30K", range: "10K-30K" },
    ]
  }

  /**
   * Get water stress legend items
   * @returns {Array<{color: string, label: string, subtitle: string}>}
   */
  const getWaterStressLegendItems = () => {
    return [
      { color: "#a41f35", label: "Extremely high", subtitle: "(>80%)" },
      { color: "#d8392c", label: "High", subtitle: "(40-80%)" },
      { color: "#f47b50", label: "Medium-high", subtitle: "(20-40%)" },
      { color: "#fed976", label: "Low-medium", subtitle: "(10-20%)" },
      { color: "#ffffbe", label: "Low", subtitle: "(<10%)" },
      { color: "#d1d1d1", label: "Arid and low water use", subtitle: "" },
    ]
  }

  // AEZ (Agro-Ecological Zone) legend items for the active country. Colors and
  // order come from the shared palette in contextLayers.js, so the legend always
  // matches the map fill. Reactive on countryCode: the "Agroclimatic zones" card
  // is reused across a country switch (same each-key), so this must re-derive.
  $: aezLegendItems = (aezZonesByCountry[countryCode] || []).map((z) => ({ color: z.color, label: z.name }))

  /**
   * Get livestock-density legend items (TLU per km², quantile-aligned classes)
   * @returns {Array<{color: string, label: string}>}
   */
  const getLivestockLegendItems = () => {
    return [
      { color: "#54278f", label: "≥ 125" },
      { color: "#756bb1", label: "100 – 125" },
      { color: "#9e9ac8", label: "75 – 100" },
      { color: "#bcbddc", label: "50 – 75" },
      { color: "#dadaeb", label: "25 – 50" },
      { color: "#f2f0f7", label: "< 25" },
    ]
  }
</script>

<div class="legend-card" bind:this={cardEl}>
  <div class="legend-content" class:collapsed>
    <!-- Legend Header -->
    <div class="legend-header">
      <!-- Phones/tablets only: fold the legend down to its title to free the map -->
      <button
        class="legend-collapse"
        type="button"
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Show legend" : "Hide legend"}
        on:click={() => (collapsed = !collapsed)}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d={collapsed ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <span class="legend-name">{displayedLayerName}</span>
      {#if layerInfoData}
        <button
          class="info-icon-inline"
          on:click={toggleInfo}
          on:mouseenter={showTooltip}
          on:mouseleave={hideTooltip}
        >
          i
          <span class="info-tooltip" class:visible={showTip} style={tipStyle}>About this layer</span>
        </button>
      {/if}
    </div>
    <div class="legend-subhead">
      {#if dataType === "context"}
        {getLegendUnit(layerName) || ""}
      {:else if isGridIndicatorLayer(layerName)}
        <!-- Grid indicators read as absolute for Past and as change for 2050/2080,
             so the subhead has to say which one is on screen. -->
        {getGridIndicatorSubhead(layerName, time)}
      {:else if isGeojsonLayer(layerName)}
        {getLegendUnit(layerName) || ""}
      {:else if isShowingChange && isClimateLayer(layerName)}
        {getChangeLegendTitle(layerName)}
      {:else}
        {getLegendUnit(layerName) || formatLegendTitle(layerName)}
      {/if}
    </div>

    <!-- Population Context Layer Legend -->
    {#if dataType === "context" && layerName === "Urban population"}
      <div class="categorical-legend">
        {#each getPopulationLegendItems() as item}
          <div class="legend-item">
            <div class="circle-symbol" style="background-color: {item.color};"></div>
            <span class="legend-label">{item.range}</span>
          </div>
        {/each}
      </div>
    {/if}

    <!-- Water Stress Context Layer Legend -->
    {#if dataType === "context" && layerName === "Water Stress"}
      <div style="display: flex; flex-direction: column; gap: 6px; padding: 4px 0;">
        {#each getWaterStressLegendItems() as item}
          <div style="display: flex; align-items: center; gap: 8px;">
            <div class="color-box" style="background-color: {item.color}; flex-shrink: 0;"></div>
            <span style="font-size: 13px; line-height: 1.2;">
              {item.label}
              {#if item.subtitle}
                <span style="color: #666; margin-left: 4px;">{item.subtitle}</span>
              {/if}
            </span>
          </div>
        {/each}
      </div>
    {/if}

    <!-- WMS-backed Context Layer Legend: viewer-drawn rows when configured
         (colours/labels guaranteed to match the map), else the server's
         GetLegendGraphic image -->
    {#if dataType === "context" && legendItems && legendItems.length}
      <div style="display: flex; flex-direction: column; gap: 6px; padding: 4px 0;">
        {#each legendItems as item}
          <div style="display: flex; align-items: center; gap: 8px;">
            <div class="color-box" style="background-color: {item.color}; flex-shrink: 0;"></div>
            <span style="font-size: 13px; line-height: 1.2;">{item.label}</span>
          </div>
        {/each}
      </div>
    {:else if dataType === "context" && legendUrl}
      <img class="legend-image-context" alt="Legend for {layerName}" src={legendUrl} />
    {/if}

    <!-- Agroclimatic zones Context Layer Legend -->
    {#if dataType === "context" && layerName === "Agroclimatic zones"}
      <div style="display: flex; flex-direction: column; gap: 4px; padding: 4px 0;">
        {#each aezLegendItems as item}
          <div style="display: flex; align-items: center; gap: 6px;">
            <div class="color-box" style="background-color: {item.color}; flex-shrink: 0;"></div>
            <span style="font-size: 11px; line-height: 1.2;">{item.label}</span>
          </div>
        {/each}
      </div>
    {/if}

    <!-- Livestock density Context Layer Legend -->
    {#if dataType === "context" && layerName === "Livestock density"}
      <div style="display: flex; flex-direction: column; gap: 6px; padding: 4px 0;">
        {#each getLivestockLegendItems() as item}
          <div style="display: flex; align-items: center; gap: 8px;">
            <div class="color-box" style="background-color: {item.color}; flex-shrink: 0;"></div>
            <span style="font-size: 13px; line-height: 1.2;">{item.label}</span>
          </div>
        {/each}
      </div>
    {/if}

    <!-- GeoJSON Layer Legends (generic handling for all configured GeoJSON layers) -->
    {#if dataType !== "context" && isGeojsonLayer(layerName)}
      {@const legendItems = getGeojsonLayerLegend(layerName, time)}
      {#if legendItems}
        <div style="display: flex; flex-direction: column; gap: 6px; padding: 4px 0;">
          {#each legendItems as item}
            <div style="display: flex; align-items: center; gap: 8px;">
              <div class="color-box" style="background-color: {item.color}; flex-shrink: 0;"></div>
              <span style="font-size: 13px; line-height: 1.2;">
                {item.label}
                {#if item.subtitle}
                  <span style="color: #666; margin-left: 4px;">{item.subtitle}</span>
                {/if}
              </span>
            </div>
          {/each}
        </div>
      {/if}
    {/if}

    <!-- WMS Legend Image -->
    {#if legendLayerId && dataType === "wms" && wmsEndpoint}
      <img
        class="legend-image"
        alt="Legend for {layerName}"
        src={`${wmsEndpoint}?VERSION=1.1.1&height=300&request=GetLegendGraphic&layer=${legendLayerId}&style=${legendLayerId}&service=WMS&width=50&format=png`} />
    {/if}

    <!-- GeoJSON Custom Legend (climate scalebar — only for non-configured GeoJSON layers) -->
    {#if typeof dataType === "string" && dataType === "geojson" && browser === true && !isGeojsonLayer(layerName)}
      {#key layerName + time}
        {#each [getLegendItems(layerName, time)] as legendData}
          {#if legendData && typeof legendData === "object" && "type" in legendData && legendData.type === "scalebar"}
            <!-- Vertical Scalebar Legend -->
            <div class="scalebar-legend">
              {#if "colors" in legendData && Array.isArray(legendData.colors)}
                {@const colors = /** @type {string[]} */ (legendData.colors)}
                <div class="sequential-bars">
                  {#each [...colors].reverse() as color, i}
                    <div class="color-block" style="background-color: {color};"></div>
                  {/each}
                </div>
              {/if}

              {#if "labels" in legendData && Array.isArray(legendData.labels) && "min" in legendData && "max" in legendData}
                {@const min = /** @type {number} */ (legendData.min)}
                {@const max = /** @type {number} */ (legendData.max)}
                <div class="scalebar-labels">
                  {#each legendData.labels as labelItem}
                    {#if "value" in labelItem && "label" in labelItem}
                      <div class="scalebar-label" style="bottom: {((labelItem.value - min) / (max - min)) * 100}%">
                        {labelItem.label}
                      </div>
                    {/if}
                  {/each}
                </div>
              {/if}
            </div>
          {/if}
        {/each}
      {/key}
    {/if}
  </div>

  <!-- Info Popup -->
  {#if showInfo && layerInfoData}
    <div class="info-popup" style={infoPopupStyle}>
      <button class="popup-close" on:click={() => (showInfo = false)}>×</button>
      <p class="popup-title">{layerName}</p>
      {#if isShowingChange && layerInfoData.projectionDescription}
        <p class="info-description">
          {layerInfoData.projectionDescription}
        </p>
      {:else}
        <p class="info-description">{layerInfoData.description}</p>
      {/if}
      <div class="info-details">
        <div class="info-row">
          <span class="info-label">Source:</span>
          {#if displayedSourceUrl}
            <a class="info-link" href={displayedSourceUrl} target="_blank" rel="noopener noreferrer">{displayedSource}</a>
          {:else}
            <span class="info-value">{displayedSource}</span>
          {/if}
        </div>
        {#if displayedResolution}
          <div class="info-row">
            <span class="info-label">Resolution:</span>
            <span class="info-value">{displayedResolution}</span>
          </div>
        {/if}
        {#if layerInfoData.classification}
          <div class="info-row">
            <span class="info-label">Classes:</span>
            {#if layerInfoData.classificationUrl}
              <a class="info-link" href={layerInfoData.classificationUrl} target="_blank" rel="noopener noreferrer">{layerInfoData.classification}</a>
            {:else}
              <span class="info-value">{layerInfoData.classification}</span>
            {/if}
          </div>
        {/if}
        {#if isShowingChange}
          <div class="info-row">
            <span class="info-label">Scenario:</span>
            <span class="info-value">{layerInfoData.scenarioLabel || scenarioLabel}</span>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .legend-card {
    position: relative;
    background-color: rgba(250, 250, 250, 0.95);
    padding: 10px 14px;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
    width: fit-content;
    margin-left: auto; /* keep right-aligned within the stack */
  }

  .legend-content {
    position: relative;
    display: flex;
    flex-direction: column;
  }

  .legend-header {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin: 0 0 2px 0;
  }

  .legend-name {
    font-size: 12px;
    font-weight: 600;
    color: #333;
    line-height: 1.3;
  }

  .legend-subhead {
    font-size: 11px;
    color: #666;
    text-align: center;
    margin: 0 0 8px 0;
  }

  .legend-subhead:empty {
    display: none;
  }

  .info-icon-inline {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    background-color: rgba(0, 0, 0, 0.08);
    border-radius: 50%;
    border: none;
    font-family: Georgia, serif;
    font-size: 10px;
    font-weight: 500;
    color: #888;
    cursor: pointer;
    transition: all 0.2s;
    flex-shrink: 0;
  }

  .info-icon-inline:hover {
    background-color: #017e9f;
    color: white;
  }

  .info-tooltip {
    visibility: hidden;
    opacity: 0;
    /* position: fixed (coords set inline from the icon's viewport rect) so the
       legend stack's overflow can't clip it. */
    position: fixed;
    background: linear-gradient(135deg, #ffffff 0%, #f8fafb 100%);
    color: #017e9f;
    font-size: 11px;
    font-weight: 500;
    padding: 5px 10px;
    border-radius: 8px;
    white-space: nowrap;
    z-index: 1000000001;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    border: 1px solid rgba(1, 126, 159, 0.15);
    pointer-events: none;
    transition:
      opacity 0.2s,
      visibility 0.2s;
  }

  .info-tooltip.visible {
    visibility: visible;
    opacity: 1;
  }

  .legend-image {
    object-fit: contain;
    height: 30vh;
    max-height: 180px;
    width: auto;
  }

  /* Compact context-layer legends (small binary rasters ~100x45px).
     Shown at natural size — never upscaled, so they stay crisp and small. */
  .legend-image-context {
    display: block;
    object-fit: contain;
    width: auto;
    height: auto;
    max-width: 160px;
    max-height: 120px;
    margin: 2px auto 0;
  }

  .legend-item {
    display: flex;
    align-items: center;
    margin-bottom: 3px;
  }

  .color-box {
    display: inline-block;
    width: 15px;
    height: 15px;
    margin-right: 5px;
    border: 1px solid #ccc;
  }

  .scalebar-legend {
    position: relative;
    display: flex;
    height: 120px;
    margin: 0;
    padding: 0;
  }

  .sequential-bars {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 14px;
    border-radius: 4px;
    overflow: hidden;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1);
  }

  .color-block {
    flex: 1;
    width: 100%;
  }

  .scalebar-labels {
    position: relative;
    margin-left: 6px;
    height: 100%;
  }

  .scalebar-label {
    position: absolute;
    left: 0;
    transform: translateY(50%);
    font-size: 11px;
    color: #555;
    white-space: nowrap;
  }

  .categorical-legend {
    margin-top: 4px;
    padding: 5px 0;
  }

  .circle-symbol {
    display: inline-block;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    margin-right: 8px;
    border: 1px solid #333;
    flex-shrink: 0;
  }

  .legend-label {
    font-size: 11px;
    white-space: nowrap;
  }

  .info-popup {
    /* position: fixed so the legend stack's overflow-y:auto can't clip it;
       right/bottom are set inline from the card's viewport position. */
    position: fixed;
    background: linear-gradient(135deg, #ffffff 0%, #f8fafb 100%);
    border-radius: 14px;
    padding: 16px 18px;
    min-width: 220px;
    max-width: 280px;
    box-shadow:
      0 8px 32px rgba(0, 0, 0, 0.12),
      0 2px 8px rgba(0, 0, 0, 0.08);
    border: 1px solid rgba(1, 126, 159, 0.15);
    z-index: 10;
  }

  .popup-close {
    position: absolute;
    top: 12px;
    right: 12px;
    background: rgba(0, 0, 0, 0.05);
    border: none;
    font-size: 14px;
    color: #888;
    cursor: pointer;
    padding: 0;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }

  .popup-close:hover {
    background: rgba(1, 126, 159, 0.1);
    color: #017e9f;
  }

  .popup-title {
    font-size: 13px;
    font-weight: 600;
    color: #017e9f;
    margin: 0 0 10px 0;
    padding-right: 24px;
    padding-bottom: 8px;
    border-bottom: 2px solid rgba(1, 126, 159, 0.15);
  }

  .info-description {
    font-size: 12px;
    color: #444;
    margin: 0 0 14px 0;
    line-height: 1.5;
  }

  .info-details {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 10px;
    border-top: 1px solid rgba(0, 0, 0, 0.06);
  }

  .info-row {
    display: flex;
    gap: 8px;
    font-size: 11px;
  }

  .info-label {
    color: #777;
    flex-shrink: 0;
    font-weight: 500;
  }

  .info-value {
    color: #333;
  }

  .info-link {
    color: #017e9f;
    text-decoration: none;
    transition: color 0.2s;
  }

  .info-link:hover {
    color: #015a73;
    text-decoration: underline;
  }

  @media (max-width: 1024px) {
    .legend-name {
      font-size: 14px;
    }

    .info-icon-inline {
      width: 24px;
      height: 24px;
      font-size: 14px;
    }

    .info-tooltip {
      font-size: 12px;
    }

    .info-popup {
      min-width: 200px;
      max-width: 260px;
      padding: 14px 16px;
    }

    .popup-title {
      font-size: 15px;
    }

    .info-description {
      font-size: 14px;
    }

    .info-row {
      font-size: 13px;
    }

    .info-link {
      font-size: 13px;
    }
  }

  /* Collapse toggle: hidden on desktop, where the legend has room. */
  .legend-collapse {
    display: none;
  }

  @media (max-width: 1024px) {
    .legend-collapse {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      position: relative;
      width: 20px;
      height: 20px;
      margin: 0;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.06);
      color: #666;
      cursor: pointer;
      flex-shrink: 0;
    }

    .legend-collapse svg {
      width: 12px;
      height: 12px;
    }

    /* Finger-sized tap areas around the two small header buttons */
    .info-icon-inline {
      position: relative;
    }

    .legend-collapse::after,
    .info-icon-inline::after {
      content: '';
      position: absolute;
      inset: -10px;
    }

    /* !important: some legend bodies set display inline */
    .legend-content.collapsed > :not(.legend-header) {
      display: none !important;
    }

    .legend-content.collapsed .legend-header {
      margin-bottom: 0;
    }
  }

</style>
