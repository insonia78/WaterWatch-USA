export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type Measurement = {
  value: number | null;
  unit: string;
  timestamp: string;
  approvalStatus: string;
  qualifier?: string;
  timeSeriesId: string;
};

export type Station = {
  id: string;
  name: string;
  coordinates: Coordinates;
  state: string;
  county?: string;
  gaugeHeight?: Measurement;
  streamflow?: Measurement;
  latestObservationAt?: string;
  distanceMiles?: number;
};

export type Observation = {
  timestamp: string;
  value: number | null;
};

export type TrendSeries = {
  label: string;
  unit: string;
  observations: Observation[];
};

export type WeatherAlert = {
  id: string;
  event: string;
  severity: "Minor" | "Moderate" | "Severe" | "Extreme" | "Unknown";
  headline: string;
  description: string;
  effective: string | null;
  expires: string | null;
  instruction?: string;
};

export type SearchLocation = Coordinates & { label: string };

export type Conditions = {
  location: SearchLocation;
  radiusMiles: number;
  stations: Station[] | null;
  alerts: WeatherAlert[] | null;
  warnings: string[];
  fetchedAt: string;
};

export type StationDetails = {
  station: Station;
  trends: TrendSeries[] | null;
  warnings: string[];
  start: string;
  end: string;
};
