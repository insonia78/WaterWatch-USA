import type { ReactNode } from "react";
import Link from "next/link";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">W</span><span>WaterWatch USA</span></Link>
        <nav aria-label="Primary navigation">
          <Link href="/dashboard">Map</Link>
          <Link href="/dashboard#stations">Stations</Link>
          <Link href="/dashboard#alerts">Alerts</Link>
        </nav>
      </header>
      {children}
    </>
  );
}