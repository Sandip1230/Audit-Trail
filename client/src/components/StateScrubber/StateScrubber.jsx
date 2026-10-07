import { useMemo, useState } from "react";
import { foldUpTo } from "../../lib/foldEvents";
import "./StateScrubber.css";

const STATUS_LABEL = { created: "Created", on_ship: "On Ship", arrived: "Arrived" };

function formatTimestamp(ts) {
  return new Date(ts).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function StateScrubber({ events }) {
  const [index, setIndex] = useState(events.length - 1);
  // Remounting on shipment switch (via a `key` in the parent) only resets
  // this at the moment of remount — if `events` changes again afterward
  // (e.g. the real data for a newly-loaded shipment arriving after an
  // initial render with the previous shipment's stale, longer array),
  // a raw `index` can still point past the end of the current array.
  // Clamping on every render makes this safe regardless of that timing.
  const safeIndex = Math.min(index, events.length - 1);
  const stateAt = useMemo(() => foldUpTo(events, safeIndex), [events, safeIndex]);

  if (events.length === 0) return null;

  return (
    <div className="scrubber">
      <div className="scrubber__header">
        <span className="scrubber__label">Rewind time</span>
        <span className="scrubber__time">{formatTimestamp(events[safeIndex].timestamp)}</span>
      </div>

      <input
        type="range"
        min={0}
        max={events.length - 1}
        value={safeIndex}
        onChange={(e) => setIndex(Number(e.target.value))}
        className="scrubber__range"
      />

      {stateAt && (
        <div className="scrubber__state">
          <span className={`scrubber__status scrubber__status--${stateAt.status}`}>{STATUS_LABEL[stateAt.status] || stateAt.status}</span>
          <span className="scrubber__detail">
            {stateAt.origin} → {stateAt.destination}
            {stateAt.vessel && ` · via ${stateAt.vessel}`}
            {stateAt.lastTemperature != null && ` · last temp ${stateAt.lastTemperature}°C`}
          </span>
        </div>
      )}

      <div className="scrubber__hint">Showing state as of event v{events[safeIndex].version} of {events.length}</div>
    </div>
  );
}

export default StateScrubber;