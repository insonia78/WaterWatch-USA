import type { Measurement } from "@/lib/types";

export default function MeasurementView({ label, reading, checkedAt }: {
  label: string; reading?: Measurement; checkedAt: string;
}) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong className="metric-value">
        {reading?.value != null ? `${reading.value.toLocaleString()} ${reading.unit}` : "Unavailable"}
      </strong>
      {reading && (
        <>
          <time dateTime={reading.timestamp}>{new Date(reading.timestamp).toLocaleString()}</time>
          <small>{reading.approvalStatus}{reading.qualifier ? `; ${reading.qualifier}` : ""}</small>
          {Date.parse(checkedAt) - Date.parse(reading.timestamp) > 2 * 3600000 &&
            <small className="stale-reading">Older than 2 hours</small>}
        </>
      )}
    </div>
  );
}
