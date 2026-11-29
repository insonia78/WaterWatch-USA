import type { Coordinates, Measurement, Station, WeatherAlert } from "@/lib/types";

export class DataError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "DataError";
    this.status = status;
  }
}

export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new DataError("The data provider returned an invalid response.");
  }
  return value as Record<string, unknown>;
}

export function text(value: unknown): string {
  if (typeof value !== "string") {
    throw new DataError("The data provider returned an invalid text field.");
  }
  return value;
}

export function features(value: unknown): unknown[] {
  const result = record(value);
  if (!Array.isArray(result.features)) {
    throw new DataError("The data provider returned an invalid feature collection.");
  }
  return result.features;
}

export function coordinates(latitude: unknown, longitude: unknown): Coordinates {
  const lat = typeof latitude === "number" ? latitude : Number(latitude);
  const lon = typeof longitude === "number" ? longitude : Number(longitude);
  if (
    latitude == null || longitude == null ||
    String(latitude).trim() === "" || String(longitude).trim() === "" ||
    !Number.isFinite(lat) || !Number.isFinite(lon) ||
    lat < -90 || lat > 90 || lon < -180 || lon > 180
  ) {
    throw new DataError("Enter valid latitude and longitude coordinates.", 400);
  }
  return { latitude: lat, longitude: lon };
}

export function point(feature: unknown): Coordinates {
  const geometry = record(record(feature).geometry);
  if (geometry.type !== "Point" || !Array.isArray(geometry.coordinates)) {
    throw new DataError("USGS returned an invalid station location.");
  }
  const [longitude, latitude] = geometry.coordinates;
  return coordinates(latitude, longitude);
}

export function distanceMiles(a: Coordinates, b: Coordinates): number {
  const radians = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * radians;
  const dLon = (b.longitude - a.longitude) * radians;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians) *
    Math.sin(dLon / 2) ** 2;
  return 3958.7613 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function searchBounds(center: Coordinates, radiusMiles: number): string[] {
  const angular = radiusMiles / 3958.7613;
  const degrees = 180 / Math.PI;
  const latDelta = angular * degrees;
  const lonDelta = Math.asin(Math.min(1,
    Math.sin(angular) / Math.cos(center.latitude / degrees),
  )) * degrees;
  const south = Math.max(-90, center.latitude - latDelta);
  const north = Math.min(90, center.latitude + latDelta);
  const west = center.longitude - lonDelta;
  const east = center.longitude + lonDelta;
  if (west < -180) {
    return [`${west + 360},${south},180,${north}`, `-180,${south},${east},${north}`];
  }
  if (east > 180) {
    return [`${west},${south},180,${north}`, `-180,${south},${east - 360},${north}`];
  }
  return [`${west},${south},${east},${north}`];
}

export function measurement(feature: unknown): Measurement {
  const props = record(record(feature).properties);
  const timestamp = text(props.time);
  if (!Number.isFinite(Date.parse(timestamp))) {
    throw new DataError("USGS returned an invalid observation timestamp.");
  }
  const raw = props.value;
  const value = raw === null || raw === undefined || String(raw).trim() === ""
    ? null : Number(raw);
  return {
    value: value !== null && Number.isFinite(value) && value !== -999999 ? value : null,
    unit: text(props.unit_of_measure),
    timestamp,
    approvalStatus: text(props.approval_status),
    qualifier: props.qualifier == null ? undefined :
      Array.isArray(props.qualifier) ? props.qualifier.map(text).join(", ") : text(props.qualifier),
    timeSeriesId: text(props.time_series_id),
  };
}

export function station(feature: unknown): Station {
  const props = record(record(feature).properties);
  return {
    id: text(props.monitoring_location_number),
    name: text(props.monitoring_location_name),
    coordinates: point(feature),
    state: text(props.state_name),
    county: props.county_name == null ? undefined : text(props.county_name),
  };
}

export function attachMeasurements(site: Station, readings: unknown[]): Station {
  const result = { ...site };
  for (const reading of readings) {
    const props = record(record(reading).properties);
    if (props.monitoring_location_id !== `USGS-${site.id}` ||
        props.statistic_id !== "00011") continue;
    const key = props.parameter_code === "00065" ? "gaugeHeight" :
      props.parameter_code === "00060" ? "streamflow" : null;
    if (!key) continue;
    const next = measurement(reading);
    const previous = result[key];
    if (!previous || Date.parse(next.timestamp) > Date.parse(previous.timestamp)) {
      result[key] = next;
    }
  }
  result.latestObservationAt = [result.gaugeHeight?.timestamp, result.streamflow?.timestamp]
    .filter((time): time is string => !!time)
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  return result;
}

export function floodAlerts(value: unknown): WeatherAlert[] {
  return features(value).flatMap((feature) => {
    const props = record(record(feature).properties);
    const event = text(props.event);
    if (!/flood/i.test(event)) return [];
    const severity = text(props.severity);
    if (!["Minor", "Moderate", "Severe", "Extreme", "Unknown"].includes(severity)) {
      throw new DataError("NWS returned an invalid alert severity.");
    }
    return [{
      id: text(props.id),
      event,
      severity: severity as WeatherAlert["severity"],
      headline: text(props.headline),
      description: text(props.description),
      instruction: props.instruction == null ? undefined : text(props.instruction),
      effective: props.effective == null ? null : text(props.effective),
      expires: props.expires == null ? null : text(props.expires),
    }];
  }).sort((a, b) =>
    ["Extreme", "Severe", "Moderate", "Minor", "Unknown"].indexOf(a.severity) -
    ["Extreme", "Severe", "Moderate", "Minor", "Unknown"].indexOf(b.severity),
  );
}
