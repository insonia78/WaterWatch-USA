import assert from "node:assert/strict";
import { test } from "vitest";
import {
  attachMeasurements, coordinates, distanceMiles, floodAlerts, measurement, searchBounds, station,
} from "./water-data.ts";

const site = {
  id: "USGS-05330000",
  properties: {
    monitoring_location_number: "05330000", monitoring_location_name: "MINNESOTA RIVER NEAR JORDAN, MN",
    state_name: "Minnesota", county_name: "Carver County",
  },
  geometry: { type: "Point", coordinates: [-93.642001, 44.692683] },
};
const reading = (properties = {}) => ({
  properties: {
    monitoring_location_id: "USGS-05330000", parameter_code: "00065", statistic_id: "00011",
    time: "2026-11-26T20:45:00+00:00", value: "8.33", unit_of_measure: "ft",
    approval_status: "Provisional", qualifier: null, time_series_id: "gauge-series",
    ...properties,
  },
});

test("USGS station metadata preserves ID leading zeros and longitude/latitude order", () => {
  const result = station(site);
  assert.equal(result.id, "05330000");
  assert.deepEqual(result.coordinates, { latitude: 44.692683, longitude: -93.642001 });
  assert.equal(result.county, "Carver County");
});

test("latest instantaneous readings retain separate units and timestamps, not daily statistics", () => {
  const result = attachMeasurements(station(site), [
    reading({ time: "2026-11-25T20:45:00Z", value: "10" }),
    reading(),
    reading({ statistic_id: "00003", time: "2026-11-26T21:45:00Z", value: "999" }),
    reading({ parameter_code: "00060", value: "4810", unit_of_measure: "ft^3/s", time: "2026-11-26T20:30:00Z" }),
    reading({ monitoring_location_id: "USGS-00000000", value: "123" }),
  ]);
  assert.equal(result.gaugeHeight.value, 8.33);
  assert.equal(result.streamflow.value, 4810);
  assert.equal(result.streamflow.unit, "ft^3/s");
  assert.equal(result.gaugeHeight.timestamp, "2026-11-26T20:45:00+00:00");
  assert.equal(result.streamflow.timestamp, "2026-11-26T20:30:00Z");
});

test("missing and nonnumeric USGS values never become zero; real zero is retained", () => {
  for (const value of [null, "", "Ice", "-999999"]) {
    assert.equal(measurement(reading({ value })).value, null);
  }
  assert.equal(measurement(reading({ value: "0" })).value, 0);
  const seasonal = measurement(reading({ value: null, qualifier: ["SEASONAL"] }));
  assert.equal(seasonal.value, null);
  assert.equal(seasonal.qualifier, "SEASONAL");
  assert.throws(() => measurement(reading({ time: "not-a-time" })), /timestamp/);
});

test("coordinates reject empty, nonnumeric, and out-of-range inputs", () => {
  for (const pair of [[null, "-93"], ["", "-93"], ["NaN", "-93"], ["91", "0"], ["45", "181"]]) {
    assert.throws(() => coordinates(...pair), /valid latitude/);
  }
});

test("station distance is in miles and search bounds split across the date line", () => {
  assert.ok(Math.abs(distanceMiles({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 }) - 69.0934) < 0.01);
  assert.equal(searchBounds({ latitude: 52, longitude: 179.99 }, 25).length, 2);
});

test("NWS flood events include coastal and flash flooding, exclude unrelated alerts, and sort by severity", () => {
  const alert = (id, event, severity) => ({ properties: {
    id, event, severity, headline: event, description: "Official message",
    instruction: "Follow local instructions", effective: null, expires: null,
  } });
  const result = floodAlerts({ features: [
    alert("wind", "High Wind Warning", "Severe"),
    alert("coastal", "Coastal Flood Advisory", "Minor"),
    alert("flash", "Flash Flood Warning", "Extreme"),
    alert("watch", "Flood Watch", "Moderate"),
  ] });
  assert.deepEqual(result.map((item) => item.id), ["flash", "watch", "coastal"]);
  assert.equal(result[0].expires, null);
  assert.throws(() => floodAlerts({ error: "Unavailable" }), /feature collection/);
});
