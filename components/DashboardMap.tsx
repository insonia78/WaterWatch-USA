"use client";

import dynamic from "next/dynamic";
import type { Coordinates, Station } from "@/lib/types";

const StationMap = dynamic(() => import("@/components/StationMap"), {
  ssr: false,
  loading: () => <div className="map-loading">Loading map...</div>,
});

type DashboardMapProps = {
  stations: Station[];
  center: Coordinates;
  zoom: number;
  highlightedStationIds?: string[];
};

export default function DashboardMap(props: DashboardMapProps) {
  return <StationMap {...props} />;
}
