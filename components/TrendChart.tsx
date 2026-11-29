import type { TrendSeries } from "@/lib/types";

export default function TrendChart({ series, start, end }: {
  series: TrendSeries; start: string; end: string;
}) {
  const values = series.observations.flatMap((item) => item.value == null ? [] : [item.value]);
  if (!values.length) return <p>No numeric {series.label.toLowerCase()} readings for this period.</p>;
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const span = maximum - minimum || 1;
  const first = Date.parse(start);
  const last = Date.parse(end);
  const x = (time: string) => first === last ? 375 : 65 + ((Date.parse(time) - first) / (last - first)) * 620;
  const y = (value: number) => 210 - ((value - minimum) / span) * 160;
  let path = "";
  let previous: number | null = null;
  for (const observation of series.observations) {
    const time = Date.parse(observation.timestamp);
    if (observation.value === null) {
      previous = null;
      continue;
    }
    // Do not connect missing readings or gaps longer than one hour.
    path += `${previous === null || time - previous > 3600000 ? "M" : "L"}${x(observation.timestamp)},${y(observation.value)} `;
    previous = time;
  }
  return (
    <section className="trend-chart">
      <h3>{series.label} ({series.unit})</h3>
      <svg viewBox="0 0 720 270" role="img" aria-label={`${series.label} observations from ${start} to ${end}`}>
        <line x1="65" y1="210" x2="685" y2="210" stroke="currentColor" />
        <line x1="65" y1="35" x2="65" y2="210" stroke="currentColor" />
        <text x="60" y="45" textAnchor="end">{maximum.toLocaleString()}</text>
        <text x="60" y="210" textAnchor="end">{minimum.toLocaleString()}</text>
        <text x="65" y="245">{new Date(start).toLocaleString()}</text>
        <text x="685" y="265" textAnchor="end">{new Date(end).toLocaleString()}</text>
        <path d={path} fill="none" stroke="#1677a6" strokeWidth="2" />
        {series.observations.filter((item) => item.value !== null).map((item) => (
          <circle key={item.timestamp} cx={x(item.timestamp)} cy={y(item.value!)} r="2" fill="#1677a6">
            <title>{new Date(item.timestamp).toLocaleString()}: {item.value} {series.unit}</title>
          </circle>
        ))}
      </svg>
      <details>
        <summary>View observation table ({series.observations.length} readings)</summary>
        <div className="observation-table">
          <table>
            <caption>{series.label} observations</caption>
            <thead><tr><th scope="col">Timestamp</th><th scope="col">Value ({series.unit})</th></tr></thead>
            <tbody>{series.observations.map((item) => (
              <tr key={item.timestamp}><td><time dateTime={item.timestamp}>{new Date(item.timestamp).toLocaleString()}</time></td>
                <td>{item.value ?? "Unavailable"}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
