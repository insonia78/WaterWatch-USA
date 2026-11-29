import LocationSearch from "@/components/LocationSearch";
import DataSourceFooter from "@/components/DataSourceFooter";

export default function HomePage() {
  return (
    <main className="page-shell">
      <section className="hero-panel">
        <p className="eyebrow">WaterWatch USA</p>
        <h1>Know river conditions where you are.</h1>
        <LocationSearch />
      </section>
      <DataSourceFooter />
    </main>
  );
}
