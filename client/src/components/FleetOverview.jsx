import { useState } from "react";
import "./FleetOverview.css";

const STATUS_LABEL = { created: "Created", on_ship: "On Ship", arrived: "Arrived" };
const FILTERS = ["all", "created", "on_ship", "arrived"];
const FILTER_LABEL = { all: "All", created: "Created", on_ship: "On Ship", arrived: "Arrived" };

function FleetOverview({ fleet, onSelect }) {
  const [filter, setFilter] = useState("all");

  const visible = filter === "all" ? fleet : fleet.filter((s) => s.status === filter);

  return (
    <div className="at-fleet-card">
      <div className="at-fleet-header">
        <div className="at-section-label">Ships & Fleet</div>
        <div className="at-fleet-filters">
          {FILTERS.map((f) => (
            <button
              key={f}
              className={`at-fleet-filter${filter === f ? " at-fleet-filter--active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {FILTER_LABEL[f]}
              {f !== "all" && ` (${fleet.filter((s) => s.status === f).length})`}
            </button>
          ))}
        </div>
      </div>

      {fleet.length === 0 ? (
        <div className="at-hint">No shipments yet — create one above to get started.</div>
      ) : visible.length === 0 ? (
        <div className="at-hint">No shipments with status "{FILTER_LABEL[filter]}".</div>
      ) : (
        <div className="at-fleet-grid">
          {visible.map((s) => (
            <button key={s.aggregateId} className="at-fleet-item" onClick={() => onSelect(s.aggregateId)}>
              <div className="at-fleet-item__top">
                <span className="at-fleet-item__id">{s.aggregateId}</span>
                <span className={`at-status-badge at-status-badge--${s.status}`}>{STATUS_LABEL[s.status] || s.status}</span>
              </div>
              <div className="at-fleet-item__route">
                {s.origin} → {s.destination}
              </div>
              {s.lastTemperature != null && (
                <div className="at-fleet-item__temp">last temp {s.lastTemperature}°C</div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default FleetOverview;
