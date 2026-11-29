"use client";

import { useEffect, useMemo } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import type { Coordinates, Station } from "@/lib/types";
import Link from "next/link";

type StationMapProps = {
  stations: Station[];
  center: Coordinates;
  zoom?: number;
  highlightedStationIds?: string[];
};

function FitStations({ stations }: { stations: Station[] }) {
  const map = useMap();

  useEffect(() => {
    if (stations.length === 0) return;

    if (stations.length === 1) {
      map.setView(
        [stations[0].coordinates.latitude, stations[0].coordinates.longitude],
        12,
      );
      return;
    }

    const bounds = stations.map((station) =>
      [station.coordinates.latitude, station.coordinates.longitude] as [
        number,
        number,
      ],
    );
    map.fitBounds(bounds, { padding: [32, 32], maxZoom: 12 });
  }, [map, stations]);

  return null;
}

export default function StationMap({
  stations,
  center,
  zoom = 9,
  highlightedStationIds = [],
}: StationMapProps) {
  const mapCenter = useMemo(
    () => [center.latitude, center.longitude] as [number, number],
    [center.latitude, center.longitude],
  );
  const highlightedIds = useMemo(() => new Set(highlightedStationIds), [highlightedStationIds]);

  return (
    <MapContainer
      center={mapCenter}
      zoom={zoom}
      scrollWheelZoom
      className="station-map"
      aria-label="Map of nearby USGS monitoring stations"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitStations stations={stations} />

      {stations.map((station) => {
        const isHighlighted = highlightedIds.has(station.id);
        return (
          <CircleMarker
            key={station.id}
            center={[
              station.coordinates.latitude,
              station.coordinates.longitude,
            ]}
            radius={isHighlighted ? 11 : 8}
            pathOptions={{
              color: isHighlighted ? "#8a4b00" : "#12343b",
              fillColor: isHighlighted ? "#ffbd2e" : "#3a9d98",
              fillOpacity: isHighlighted ? 1 : 0.45,
              weight: isHighlighted ? 3 : 2,
            }}
          >
            <Popup>
              <div className="station-popup">
                <strong>{station.name}</strong>
                <span>Site {station.id}</span>
                <p>Gauge height: {station.gaugeHeight?.value != null
                  ? `${station.gaugeHeight.value} ${station.gaugeHeight.unit}` : "Unavailable"}</p>
                <p>Streamflow: {station.streamflow?.value != null
                  ? `${station.streamflow.value} ${station.streamflow.unit}` : "Unavailable"}</p>
                <br />
                <Link href={`/station/${station.id}`}>View station details</Link>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
