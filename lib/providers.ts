import "server-only";
import type { Conditions, SearchLocation, Station, StationDetails, TrendSeries } from "@/lib/types";
import {
  attachMeasurements, coordinates, DataError, distanceMiles, features,
  floodAlerts, measurement, point, record, searchBounds, station, text,
} from "@/lib/water-data";

const USGS = "https://api.waterdata.usgs.gov/ogcapi/v1/";

async function getJson(url: string | URL, provider: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "WaterWatch-USA (river monitoring website)" },
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
  } catch (error) {
    console.error(`${provider} request failed`, error instanceof Error ? error.name : "Network error");
    throw new DataError(`${provider} is unreachable. Please try again.`);
  }
  if (!response.ok) {
    throw new DataError(`${provider} returned HTTP ${response.status}. Please try again.`,
      response.status === 404 ? 404 : 502);
  }
  try {
    return await response.json();
  } catch {
    throw new DataError(`${provider} returned invalid JSON.`);
  }
}

async function collection(name: string, params: Record<string, string>): Promise<unknown[]> {
  const initial = new URL(`collections/${name}/items`, USGS);
  initial.search = new URLSearchParams({ f: "json", limit: "10000", ...params }).toString();
  let url = initial;
  const result: unknown[] = [];
  const visited = new Set<string>();
  for (let page = 0; page < 20; page++) {
    if (visited.has(url.href)) throw new DataError("USGS returned repeated pagination links.");
    visited.add(url.href);
    const data = record(await getJson(url, "USGS"));
    const rows = features(data);
    result.push(...rows);
    if (!rows.length) return result;
    if (!Array.isArray(data.links)) throw new DataError("USGS returned invalid pagination.");
    const next = data.links.map(record).find((link) => link.rel === "next");
    if (!next) return result;
    url = new URL(text(next.href), initial);
    if (url.origin !== initial.origin || url.pathname !== initial.pathname) {
      throw new DataError("USGS returned an invalid pagination link.");
    }
  }
  throw new DataError("USGS returned too many results. Try a different location.");
}

export async function resolveLocation(params: URLSearchParams): Promise<SearchLocation> {
  if (params.has("lat") || params.has("lon")) {
    const location = coordinates(params.get("lat"), params.get("lon"));
    // Covers the contiguous states, Alaska, and Hawaii; city searches are restricted to USA.
    if (location.latitude < 18 || location.latitude > 72 ||
        (location.longitude > -66 && location.longitude < 170)) {
      throw new DataError("Choose a location in the United States.", 400);
    }
    return { ...location, label: `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` };
  }
  const query = params.get("q")?.trim();
  if (!query || query.length < 2 || query.length > 120) {
    throw new DataError("Enter a U.S. city (with state) or five-digit ZIP code.", 400);
  }
  const url = new URL("https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates");
  url.search = new URLSearchParams({
    SingleLine: query, countryCode: "USA", outSR: "4326",
    outFields: "Match_addr,Addr_type", maxLocations: "1", f: "json",
  }).toString();
  const data = record(await getJson(url, "Esri location search"));
  if (data.error) throw new DataError("Location search is unavailable. Please try again.");
  if (!Array.isArray(data.candidates)) throw new DataError("Location search returned invalid results.");
  if (!data.candidates.length) throw new DataError("No U.S. location found. Try adding the state or a ZIP code.", 404);
  const candidate = record(data.candidates[0]);
  if (typeof candidate.score !== "number" || candidate.score < 90) {
    throw new DataError("Location was ambiguous. Try a city with state or ZIP code.", 404);
  }
  const location = record(candidate.location);
  return { ...coordinates(location.y, location.x), label: text(candidate.address) };
}

async function nearbyStations(location: SearchLocation, radiusMiles: number): Promise<Station[]> {
  const readings = (await Promise.all(searchBounds(location, radiusMiles).map((bbox) =>
    collection("latest-continuous", {
      bbox, parameter_code: "00060,00065", statistic_id: "00011", site_type_code: "ST",
    }),
  ))).flat();
  const distances = new Map<string, number>();
  for (const reading of readings) {
    const distance = distanceMiles(location, point(reading));
    const id = text(record(record(reading).properties).monitoring_location_id);
    if (distance <= radiusMiles && /^USGS-\d{8,15}$/.test(id)) distances.set(id, distance);
  }
  const ids = [...distances.keys()].sort((a, b) => distances.get(a)! - distances.get(b)!).slice(0, 50);
  if (!ids.length) return [];
  const sites = await collection("monitoring-locations", {
    id: ids.join(","), country_code: "US",
    properties: "monitoring_location_number,monitoring_location_name,state_name,county_name,site_type_code",
  });
  return sites.map((site) => {
    const result = attachMeasurements(station(site), readings);
    result.distanceMiles = distanceMiles(location, result.coordinates);
    return result;
  }).filter((site) => site.distanceMiles! <= radiusMiles)
    .sort((a, b) => a.distanceMiles! - b.distanceMiles!);
}

function warning(result: PromiseRejectedResult, label: string): string {
  console.error(`${label} failed`, result.reason);
  return result.reason instanceof DataError ? result.reason.message : `${label} is unavailable. Please try again.`;
}

export async function getConditions(params: URLSearchParams): Promise<Conditions> {
  const location = await resolveLocation(params);
  const radiusMiles = 25;
  const [sites, weather] = await Promise.allSettled([
    nearbyStations(location, radiusMiles),
    getJson(`https://api.weather.gov/alerts/active?point=${location.latitude},${location.longitude}`, "NWS").then(floodAlerts),
  ]);
  const warnings: string[] = [];
  if (sites.status === "rejected") warnings.push(warning(sites, "Station data"));
  if (weather.status === "rejected") warnings.push(warning(weather, "Weather alerts"));
  return {
    location, radiusMiles, warnings,
    stations: sites.status === "fulfilled" ? sites.value : null,
    alerts: weather.status === "fulfilled" ? weather.value : null,
    fetchedAt: new Date().toISOString(),
  };
}

export async function getStationDetails(id: string, hours: number): Promise<StationDetails> {
  if (!/^\d{8,15}$/.test(id)) throw new DataError("Invalid USGS station ID.", 400);
  const feature = await getJson(new URL(`collections/monitoring-locations/items/USGS-${id}?f=json`, USGS), "USGS");
  const site = station(feature);
  const end = new Date().toISOString();
  const start = new Date(Date.parse(end) - hours * 3600000).toISOString();
  const warnings: string[] = [];
  const latest = await Promise.allSettled([
    collection("latest-continuous", {
      monitoring_location_id: `USGS-${id}`, parameter_code: "00060,00065", statistic_id: "00011",
    }),
  ]);
  if (latest[0].status === "rejected") {
    warnings.push(warning(latest[0], "Latest readings"));
    return { station: site, trends: null, warnings, start, end };
  }
  const enriched = attachMeasurements(site, latest[0].value);
  const selected = [enriched.gaugeHeight, enriched.streamflow].filter((item): item is NonNullable<typeof item> => !!item);
  const results = await Promise.allSettled(selected.map(async (reading): Promise<TrendSeries> => {
    const rows = await collection("continuous", {
      time_series_id: reading.timeSeriesId, datetime: `${start}/${end}`,
    });
    const observations = rows.map((row) => {
      const value = measurement(row);
      if (value.unit !== reading.unit) throw new DataError("USGS returned inconsistent trend units.");
      return { timestamp: value.timestamp, value: value.value };
    }).sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
    return {
      label: reading === enriched.gaugeHeight ? "Gauge height" : "Streamflow",
      unit: reading.unit, observations,
    };
  }));
  const trends: TrendSeries[] = [];
  for (const result of results) {
    if (result.status === "fulfilled") trends.push(result.value);
    else warnings.push(warning(result, "Trend data"));
  }
  return { station: enriched, trends, warnings, start, end };
}
