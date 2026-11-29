import { Suspense } from "react";
import WaterDashboard from "@/components/WaterDashboard";

export default function DashboardPage() {
  return (
    <Suspense fallback={<main className="page-shell"><p>Loading dashboard...</p></main>}>
      <WaterDashboard />
    </Suspense>
  );
}
