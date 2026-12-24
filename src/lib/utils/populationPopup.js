/**
 * Popup content for the "Population density" WMS layer.
 *
 * The GeoServer coverage carries 11 bands of people per km² (built by
 * build_worldpop_density.py, kept with the data outside this repo), and one GetFeatureInfo returns them all:
 *   Band1        2025              (WorldPop Global2 R2025A)
 *   Band2–Band6  2050, SSP1–SSP5   (WorldPop FuturePop R2026A v1.0)
 *   Band7–Band11 2080, SSP1–SSP5
 * The map draws SSP2 for 2050/2080; the other SSPs only feed the range shown
 * here. That range is the spread between socioeconomic scenarios, not a
 * statistical uncertainty band — WorldPop publishes one estimate per SSP.
 */

const NODATA = -9999
const SSP2_OFFSET = 1 // SSP2 is the second of the five SSP bands
const BAND_COLOR = "#756BB1" // ≥3:1 on white (WCAG non-text contrast)
const MARK_COLOR = "#1F1535"

/** @param {number} v */
function formatDensity(v) {
  if (v === 0) return "0"
  if (v < 1) return "<1"
  return Math.round(v).toLocaleString("en-US")
}

/**
 * @param {Record<string, any>} props - GetFeatureInfo properties (Band1…Band11)
 * @returns {{y2025: number, future: Record<string, {ssp2: number, min: number, max: number}>}|null}
 */
export function parsePopulationBands(props) {
  const band = (/** @type {number} */ n) => {
    const v = Number(props?.[`Band${n}`])
    return Number.isFinite(v) && v > NODATA / 2 ? v : null
  }
  const y2025 = band(1)
  if (y2025 === null) return null

  /** @type {Record<string, {ssp2: number, min: number, max: number}>} */
  const future = {}
  for (const [year, first] of /** @type {[string, number][]} */ ([["2050", 2], ["2080", 7]])) {
    const ssps = [0, 1, 2, 3, 4].map((i) => band(first + i))
    if (ssps.some((v) => v === null)) return null
    const values = /** @type {number[]} */ (ssps)
    future[year] = { ssp2: values[SSP2_OFFSET], min: Math.min(...values), max: Math.max(...values) }
  }
  return { y2025, future }
}

/**
 * One row: year, a bar (range across SSPs + marker for the mapped value) and
 * the same numbers as text. The bar is decorative — everything it shows is
 * also in the text next to it.
 * @param {string} year @param {number} value @param {number} scaleMax
 * @param {{min: number, max: number}|null} range @param {boolean} active
 */
function row(year, value, scaleMax, range, active) {
  const pct = (/** @type {number} */ v) => (scaleMax > 0 ? Math.min(100, (v / scaleMax) * 100) : 0)
  const band = range
    ? `<span style="position:absolute;top:3px;height:8px;border-radius:2px;background:${BAND_COLOR};opacity:.45;left:${pct(range.min)}%;width:${Math.max(pct(range.max) - pct(range.min), 1)}%"></span>`
    : ""
  const text = range
    ? `${formatDensity(value)} <span style="color:#444">(${formatDensity(range.min)} – ${formatDensity(range.max)})</span>`
    : formatDensity(value)
  return `
    <tr style="${active ? "font-weight:600" : ""}">
      <th scope="row" style="text-align:left;padding:3px 8px 3px 0;font-weight:inherit;white-space:nowrap">${year}</th>
      <td style="padding:3px 8px 3px 0;width:110px">
        <span aria-hidden="true" style="display:block;position:relative;width:100px;height:14px;background:#E4E4E4;border-radius:2px">
          ${band}
          <span style="position:absolute;top:0;height:14px;width:3px;margin-left:-1px;background:${MARK_COLOR};left:${pct(value)}%"></span>
        </span>
      </td>
      <td style="padding:3px 0;white-space:nowrap">${text}</td>
    </tr>`
}

/**
 * @param {Record<string, any>} props - GetFeatureInfo properties
 * @param {string} time - layer time ('Past' | '2050' | '2080' | 'hist')
 * @returns {string} popup HTML
 */
export function buildPopulationDensityPopup(props, time) {
  const data = parsePopulationBands(props)
  if (!data) {
    return `<div class="popup-content"><div class="value-text"><strong>No data at this location</strong></div></div>`
  }
  const isFuture = time === "2050" || time === "2080"
  const year = isFuture ? time : "2025"
  const value = isFuture ? data.future[time].ssp2 : data.y2025

  const headline =
    value === 0
      ? `No settlements detected${isFuture ? ` in ${year}` : ""}`
      : `${formatDensity(value)} people per km²`
  const scaleMax = Math.max(data.y2025, data.future["2050"].max, data.future["2080"].max)

  // Fixed width: .compact-popup sizes to its content, which would collapse the bars.
  return `
    <div class="popup-content" style="width:270px;max-width:100%">
      <div class="value-text"><strong>${headline}</strong></div>
      <div style="text-align:center;font-size:13px;color:#333">${year}${isFuture ? ", middle-of-the-road scenario (SSP2)" : ""}</div>
      <div class="csv-data">
        <table style="border-collapse:collapse;font-size:13px;margin:0 auto">
          <caption style="caption-side:top;text-align:left;font-weight:600;padding-bottom:4px">People per km² at this location</caption>
          <tbody>
            ${row("2025", data.y2025, scaleMax, null, !isFuture)}
            ${row("2050", data.future["2050"].ssp2, scaleMax, data.future["2050"], time === "2050")}
            ${row("2080", data.future["2080"].ssp2, scaleMax, data.future["2080"], time === "2080")}
          </tbody>
        </table>
        <div style="margin-top:8px;font-size:12px;color:#444;line-height:1.35">
          The maps for 2050 and 2080 show SSP2, the middle-of-the-road socioeconomic scenario.
          The bars and the numbers in brackets show the lowest and highest value across all five
          scenarios (SSP1–5). This is a range between scenarios, not a statistical uncertainty.
        </div>
      </div>
    </div>`
}
