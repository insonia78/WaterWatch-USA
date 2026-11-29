import Link from "next/link";

type CountyPageProps = { params: Promise<{ state: string; county: string }> };

export function generateStaticParams() {
  return [{ state: "mn", county: "hennepin" }];
}

export default async function CountyPage({ params }: CountyPageProps) {
  const { state, county } = await params;
  return (
    <main className="page-shell">
      <section className="hero-panel">
        <p className="eyebrow">County monitoring</p>
        <h1>{county}, {state}</h1>
        <p>County-level station and alert summaries are not available yet.</p>
        <p><Link href="/dashboard">Search the dashboard for nearby stations and alerts</Link></p>
      </section>
    </main>
  );
}
