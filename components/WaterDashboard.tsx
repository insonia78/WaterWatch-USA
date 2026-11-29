"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Conditions } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import DashboardMap from "@/components/DashboardMap";
import LocationSearch from "@/components/LocationSearch";
import DataSourceFooter from "@/components/DataSourceFooter";
import StationList from "@/components/StationList";

export default function WaterDashboard() {
  const search = useSearchParams();
  const [highlightedStationIds, setHighlightedStationIds] = useState<string[]>([]);
  const params = new URLSearchParams();
  for (const name of ["q", "lat", "lon"]) {
    const value = search.get(name);
    if (value !== null) params.set(name, value);
  }
  const url = params.size ? `/api/conditions?${params}` : null;
  const { data, loading, error, retry } = useApi<Conditions>(url);

  return (
    <main className="page-shell">
      <section className="hero-panel">
        <p className="eyebrow">Water conditions</p>
        <h1>Find river and stream monitoring near you.</h1>
        <LocationSearch query={search.get("q") ?? ""} />
      </section>
      {!url && <p>Search a U.S. city or ZIP, or allow location access, to load nearby gauges and alerts.</p>}
      {loading && <p role="status">Loading location, USGS observations, and NWS alerts...</p>}
      {error && <div role="alert" className="data-error"><p>{error}</p><button onClick={retry}>Retry</button></div>}
      {data && (
        <>
          <div className="section-heading">
            <p>{data.location.label} | {data.radiusMiles}-mile radius | Up to 50 nearest reporting stream gauges</p>
            <button onClick={retry}>Refresh</button>
          </div>
          {data.warnings.map((message) => <p className="data-error" role="alert" key={message}>{message}</p>)}
          <section className="dashboard-grid">
            <div className="map-card">
              <h2>Monitoring map</h2>
              <p className="map-highlight-key"><span aria-hidden="true" /> Gold markers match stations on the current list page.</p>
              <DashboardMap key={`${data.location.latitude},${data.location.longitude}`}
                stations={data.stations ?? []} center={data.location} zoom={10}
                highlightedStationIds={highlightedStationIds} />
            </div>
            <aside className="alerts-card" id="alerts">
              <p className="eyebrow">NWS alerts</p>
              <h2>Flood-related weather</h2>
              {data.alerts === null ? <p role="alert">Alerts unavailable. Check <a href="https://www.weather.gov/">weather.gov</a>.</p>
                : data.alerts.length === 0 ? <p>No active flood-related NWS alerts for this point at the last check.</p>
                  : data.alerts.map((alert) => (
                    <article key={alert.id} className="weather-alert">
                      <h3>{alert.event}</h3>
                      <p>{alert.severity}: {alert.headline}</p>
                      {alert.expires && <p>Expires: <time dateTime={alert.expires}>{new Date(alert.expires).toLocaleString()}</time></p>}
                      <details><summary>Official alert details</summary>
                        <p className="alert-description">{alert.description}</p>
                        {alert.instruction && <p className="alert-description">{alert.instruction}</p>}
                      </details>
                    </article>
                  ))}
              <p>Checked: <time dateTime={data.fetchedAt}>{new Date(data.fetchedAt).toLocaleString()}</time></p>
            </aside>
          </section>
          <section id="stations">
            <h2>Nearby monitoring stations</h2>
            {data.stations === null ? <p role="alert">Station data unavailable.</p>
              : data.stations.length === 0 ? <p>No reporting stream gauges found within {data.radiusMiles} miles.</p>
                : <StationList key={url} stations={data.stations} checkedAt={data.fetchedAt}
                  onVisibleStationsChange={setHighlightedStationIds} />}
          </section>
        </>
      )}
      <DataSourceFooter />
    </main>
  );
}
