import type { Station } from "@/lib/types";

export function stationPage(stations: Station[], requestedPage: number) {
  const pageCount = Math.max(1, Math.ceil(stations.length / 3));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  const offset = (page - 1) * 3;
  return {
    page,
    pageCount,
    stations: stations.slice(offset, offset + 3),
    first: stations.length ? offset + 1 : 0,
    last: Math.min(offset + 3, stations.length),
    total: stations.length,
  };
}
