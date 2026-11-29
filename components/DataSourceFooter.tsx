export default function DataSourceFooter() {
  return (
    <footer className="source-footer">
      <p>
        Observations: <a href="https://waterdata.usgs.gov/">USGS Water Data for the Nation</a>.
        {" "}Alerts: <a href="https://www.weather.gov/">National Weather Service</a>.
        {" "}Location search: <a href="https://www.esri.com/">Esri</a>.
      </p>
      <p>USGS readings may be provisional or delayed. Gauge height is not a flood-stage determination.
        Always follow official warnings and local emergency guidance. Never drive through floodwater.</p>
    </footer>
  );
}
