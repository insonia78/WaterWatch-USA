"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Station } from "@/lib/types";
import { stationPage } from "@/lib/station-pagination";
import MeasurementView from "@/components/MeasurementView";

export default function StationList({ stations, checkedAt, onVisibleStationsChange }: {
  stations: Station[];
  checkedAt: string;
  onVisibleStationsChange: (stationIds: string[]) => void;
}) {
  const [requestedPage, setRequestedPage] = useState(1);
  const grid = useRef<HTMLDivElement>(null);
  const { page, pageCount, stations: visible, first, last, total } = stationPage(stations, requestedPage);

  useEffect(() => {
    onVisibleStationsChange(stationPage(stations, page).stations.map((station) => station.id));
  }, [onVisibleStationsChange, page, stations]);

  function goToPage(nextPage: number) {
    setRequestedPage(nextPage);
    if (grid.current) grid.current.scrollLeft = 0;
  }

  return (
    <>
      <p role="status">Showing {first}-{last} of {total} stations</p>
      <div className="station-grid" id="station-results" ref={grid}>
        {visible.map((site) => (
          <article className="station-card" key={site.id}>
            <h3><Link href={`/station/${site.id}`}>{site.name}</Link></h3>
            <p>USGS {site.id} | {site.distanceMiles?.toFixed(1)} miles away</p>
            <MeasurementView label="Gauge height" reading={site.gaugeHeight} checkedAt={checkedAt} />
            <MeasurementView label="Streamflow" reading={site.streamflow} checkedAt={checkedAt} />
            <Link className="card-link" href={`/station/${site.id}`}>View details and trends</Link>
          </article>
        ))}
      </div>
      {pageCount > 1 && (
        <nav className="station-pagination" aria-label="Monitoring station pagination">
          <button type="button" disabled={page === 1} aria-controls="station-results"
            onClick={() => goToPage(page - 1)}>Previous</button>
          <span>Page {page} of {pageCount}</span>
          <button type="button" disabled={page === pageCount} aria-controls="station-results"
            onClick={() => goToPage(page + 1)}>Next</button>
        </nav>
      )}
    </>
  );
}
