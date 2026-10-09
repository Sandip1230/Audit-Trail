export const EVENT_META = {
  CONTAINER_CREATED: { label: "Container Created", color: "#58627a", bg: "#eef1f6", icon: "M4 8l8-4 8 4v9l-8 4-8-4z" },
  LOADED_ON_SHIP: { label: "Loaded on Ship", color: "#0f766e", bg: "#e6f5f3", icon: "M3 18l2-7h14l2 7M5 11V6h10v5M12 3v3" },
  TEMPERATURE_SPIKE: { label: "Temperature Spike", color: "#d97706", bg: "#fffbeb", icon: "M10 14V5a2 2 0 114 0v9a4 4 0 11-4 0z" },
  ARRIVED_AT_PORT: { label: "Arrived at Port", color: "#16a34a", bg: "#ecfdf5", icon: "M5 21V4l10 5-10 5" },
  LOCATION_UPDATED: { label: "Location Updated", color: "#2563eb", bg: "#eff6ff", icon: "M12 21s7-7.58 7-12A7 7 0 105 9c0 4.42 7 12 7 12z" },
  INSPECTION_RECORDED: { label: "Inspection Recorded", color: "#7c3aed", bg: "#f5f3ff", icon: "M9 12l2 2 4-4m5 2a9 9 0 11-18 0 9 9 0 0118 0z" },
};

function formatTimestamp(ts) {
  return new Date(ts).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function TimelineEvent({ event, isLast }) {
  const meta = EVENT_META[event.eventType] || { label: event.eventType, color: "#58627a", bg: "#eef1f6", icon: "M12 8v4l3 2" };
  const payload = { ...event.payload };
  delete payload.__v;

  return (
    <div className="tl-event">
      <div className="tl-event__rail">
        <div className="tl-event__dot" style={{ background: meta.bg, color: meta.color }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d={meta.icon} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        {!isLast && <div className="tl-event__line" />}
      </div>
      <div className="tl-event__body">
        <div className="tl-event__header">
          <span className="tl-event__type">{meta.label}</span>
          <span className="tl-event__version">v{event.version}</span>
          <span className="tl-event__time">{formatTimestamp(event.timestamp)}</span>
        </div>
        {event.actor && <div className="tl-event__actor">by {event.actor}</div>}
        {Object.keys(payload).length > 0 && (
          <div className="tl-event__payload">{JSON.stringify(payload, null, 2)}</div>
        )}
      </div>
    </div>
  );
}

export default TimelineEvent;