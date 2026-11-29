import { Suspense } from "react";
import StationDetail from "@/components/StationDetail";

async function StationContent({ params }: { params: Promise<{ stationId: string }> }) {
  const { stationId } = await params;
  return <StationDetail stationId={stationId} />;
}

export default function StationPage({ params }: { params: Promise<{ stationId: string }> }) {
  return (
    <Suspense fallback={<main className="page-shell"><p>Loading station...</p></main>}>
      <StationContent params={params} />
    </Suspense>
  );
}
