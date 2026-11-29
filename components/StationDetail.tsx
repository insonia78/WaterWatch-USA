"use client";

import Link from "next/link";
import { useState } from "react";
import type { StationDetails } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import DataSourceFooter from "@/components/DataSourceFooter";
import MeasurementView from "@/components/MeasurementView";
import TrendChart from "@/components/TrendChart";
import DashboardMap from "@/components/DashboardMap";

export default function StationDetail({ stationId }: { stationId: string }) {
  const [hours, setHours] = useState("24");
  const { data, loading, error, retry } = useApi<StationDetails>(
    `/api/stations/${encodeURIComponent(stationId)}?hours=${hours}`,
  );
  return (
    <main className="page-shell">
      <Link href="/dashboard">Back to search</Link>
      <section className="hero-panel">
        <p className="eyebrow">USGS monitoring station {stationId}</p>
        <h1>{data?.station.name ?? `Station ${stationId}`}</h1>
        <label htmlFor="trend-range">Trend period </label>
        <select id="trend-range" value={hours} onChange={(event) => setHours(event.target.value)}>
          <option value="24">24 hours</option><option value="168">7 days</option>
        </select>
      </section>
      {loading && <p role="status">Loading USGS station and observations...</p>}
      {error && <div className="data-error" role="alert"><p>{error}</p><button onClick={retry}>Retry</button></div>}
      {data && (
        <>
          {data.warnings.map((message) => <p key={message} className="data-error" role="alert">{message}</p>)}
          <div className="detail-layout">
            <section className="detail-card">
              <h2>Latest observations</h2>
              <div className="metric-grid">
                <MeasurementView label="Gauge height" reading={data.station.gaugeHeight} checkedAt={data.end} />
                <MeasurementView label="Streamflow" reading={data.station.streamflow} checkedAt={data.end} />
              </div>
              <h2>Recent trends</h2>
              {data.trends === null ? <p>Trends unavailable.</p> : data.trends.length === 0
                ? <p>No continuous observations are available for this station.</p>
                : data.trends.map((series) => <TrendChart key={series.label} series={series} start={data.start} end={data.end} />)}
            </section>
            <aside className="detail-card">
              <h2>Station location</h2>
              <p>Latitude: {data.station.coordinates.latitude}</p>
              <p>Longitude: {data.station.coordinates.longitude}</p>
              <p>County: {data.station.county ?? "Unavailable"}</p>
              <p>State: {data.station.state}</p>
              <DashboardMap stations={[data.station]} center={data.station.coordinates} zoom={12} />
              <p>Shareable station URL: <Link href={`/station/${data.station.id}`}>/station/{data.station.id}</Link></p>
            </aside>
          </div>
        </>
      )}
      <DataSourceFooter />
    </main>
  );
}
