import Link from "next/link";

type StatePageProps = { params: Promise<{ state: string }> };

export function generateStaticParams() {
  return [{ state: "mn" }];
}

export default async function StatePage({ params }: StatePageProps) {
  const { state } = await params;
  return (
    <main className="page-shell">
      <section className="hero-panel">
        <p className="eyebrow">State monitoring</p>
        <h1>{state}</h1>
        <p>State-level station and alert summaries are not available yet.</p>
        <p><Link href="/dashboard">Search the dashboard for nearby stations and alerts</Link></p>
      </section>
    </main>
  );
}
