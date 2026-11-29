import { afterEach, expect, test, vi } from "vitest";
import { GET as getConditions } from "../app/api/conditions/route";
import { GET as getStation } from "../app/api/stations/[stationId]/route";

const site = {
  id: "USGS-05330000",
  geometry: { type: "Point", coordinates: [-93.27, 44.98] },
  properties: {
    monitoring_location_number: "05330000",
    monitoring_location_name: "Test station",
    state_name: "Minnesota",
  },
};

const reading = {
  geometry: site.geometry,
  properties: {
    monitoring_location_id: "USGS-05330000",
    parameter_code: "00065",
    statistic_id: "00011",
    time: "2026-11-26T20:45:00Z",
    value: "8.33",
    unit_of_measure: "ft",
    approval_status: "Provisional",
    time_series_id: "gauge-series",
  },
};

const collection = (features, links = []) => Response.json({ features, links });
const request = (path) => new Request(`http://localhost${path}`);
const stationContext = (stationId) => ({ params: Promise.resolve({ stationId }) });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("conditions combine paginated USGS readings with filtered NWS alerts", async () => {
  const fetchMock = vi.fn(async (input) => {
    const url = new URL(input);
    if (url.hostname === "api.weather.gov") {
      return Response.json({ features: [
        { properties: {
          id: "flood", event: "Flood Warning", severity: "Severe",
          headline: "Flood warning", description: "Take care",
        } },
        { properties: { event: "Wind Advisory" } },
      ] });
    }
    if (url.pathname.endsWith("/latest-continuous/items")) {
      return url.searchParams.has("page")
        ? collection([reading])
        : collection([reading], [{ rel: "next", href: "?page=2" }]);
    }
    if (url.pathname.endsWith("/monitoring-locations/items")) {
      expect(url.searchParams.get("id")).toBe("USGS-05330000");
      return collection([site]);
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);

  const response = await getConditions(request("/api/conditions?lat=44.98&lon=-93.27"));
  const result = await response.json();

  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(result.warnings).toEqual([]);
  expect(result.stations).toHaveLength(1);
  expect(result.stations[0]).toMatchObject({
    id: "05330000", gaugeHeight: { value: 8.33, unit: "ft" },
  });
  expect(result.alerts.map((alert) => alert.id)).toEqual(["flood"]);
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

test("conditions preserve station results and report an unavailable weather provider", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn(async (input) => {
    const url = new URL(input);
    if (url.hostname === "api.weather.gov") return new Response(null, { status: 503 });
    if (url.pathname.endsWith("/latest-continuous/items")) return collection([]);
    throw new Error(`Unexpected request: ${url}`);
  }));

  const response = await getConditions(request("/api/conditions?lat=44.98&lon=-93.27"));
  const result = await response.json();

  expect(response.status).toBe(200);
  expect(result.stations).toEqual([]);
  expect(result.alerts).toBeNull();
  expect(result.warnings).toEqual(["NWS returned HTTP 503. Please try again."]);
});

test("city search resolves a location and reports invalid USGS pagination", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const fetchMock = vi.fn(async (input) => {
    const url = new URL(input);
    if (url.hostname === "geocode.arcgis.com") {
      expect(url.searchParams.get("SingleLine")).toBe("Minneapolis, MN");
      return Response.json({ candidates: [{
        score: 100, address: "Minneapolis, MN", location: { x: -93.27, y: 44.98 },
      }] });
    }
    if (url.hostname === "api.weather.gov") return Response.json({ features: [] });
    if (url.pathname.endsWith("/latest-continuous/items")) {
      return collection([reading], [{ rel: "next", href: "https://example.com/other" }]);
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);

  const response = await getConditions(request("/api/conditions?q=Minneapolis%2C%20MN"));
  const result = await response.json();

  expect(response.status).toBe(200);
  expect(result.location.label).toBe("Minneapolis, MN");
  expect(result.stations).toBeNull();
  expect(result.alerts).toEqual([]);
  expect(result.warnings).toEqual(["USGS returned an invalid pagination link."]);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test("conditions reject invalid coordinates without calling providers", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});

  const response = await getConditions(request("/api/conditions?lat=invalid&lon=-93"));

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "Enter valid latitude and longitude coordinates." });
  expect(fetchMock).not.toHaveBeenCalled();
});

test("station details combine metadata, latest readings and sorted trend observations", async () => {
  const fetchMock = vi.fn(async (input) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/monitoring-locations/items/USGS-05330000")) return Response.json(site);
    if (url.pathname.endsWith("/latest-continuous/items")) return collection([reading]);
    if (url.pathname.endsWith("/continuous/items")) {
      expect(url.searchParams.get("time_series_id")).toBe("gauge-series");
      return collection([
        reading,
        { ...reading, properties: { ...reading.properties, time: "2026-11-26T19:45:00Z", value: "8.00" } },
      ]);
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);

  const response = await getStation(request("/api/stations/05330000?hours=24"), stationContext("05330000"));
  const result = await response.json();

  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(result.warnings).toEqual([]);
  expect(result.station).toMatchObject({ id: "05330000", gaugeHeight: { value: 8.33 } });
  expect(result.trends).toEqual([{
    label: "Gauge height", unit: "ft", observations: [
      { timestamp: "2026-11-26T19:45:00Z", value: 8 },
      { timestamp: "2026-11-26T20:45:00Z", value: 8.33 },
    ],
  }]);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test("station details reject invalid trend ranges and IDs before contacting USGS", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});

  const range = await getStation(request("/api/stations/05330000?hours=12"), stationContext("05330000"));
  const id = await getStation(request("/api/stations/invalid"), stationContext("invalid"));

  expect(range.status).toBe(400);
  expect(await range.json()).toEqual({ error: "Trend range must be 24 or 168 hours." });
  expect(id.status).toBe(400);
  expect(await id.json()).toEqual({ error: "Invalid USGS station ID." });
  expect(fetchMock).not.toHaveBeenCalled();
});

test("station details propagate USGS not-found responses", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));

  const response = await getStation(request("/api/stations/05330000"), stationContext("05330000"));

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "USGS returned HTTP 404. Please try again." });
});
