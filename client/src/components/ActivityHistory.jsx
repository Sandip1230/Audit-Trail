import { EVENT_META } from "./Timeline/TimelineEvent";
import { formatRelativeTime } from "./MilestoneTimeline";
import "./ActivityHistory.css";

// A fleet-wide feed of every event across every shipment and actor —
// Timeline shows one shipment's full history; this shows the most recent
// activity across all of them, for a "what's been happening" overview.
function ActivityHistory({ activity, onSelect }) {
  return (
    <div className="at-activity-feed-card">
      <div className="at-section-label">Activity History</div>
      {activity.length === 0 ? (
        <div className="at-hint">No activity recorded yet.</div>
      ) : (
        <div className="at-activity-feed-list">
          {activity.map((event) => {
            const meta = EVENT_META[event.eventType] || { label: event.eventType, color: "#58627a", bg: "#eef1f6" };
            return (
              <button
                key={event._id}
                className="at-activity-feed-item"
                onClick={() => onSelect(event.aggregateId)}
              >
                <span className="at-activity-feed-item__dot" style={{ background: meta.bg, color: meta.color }} />
                <span className="at-activity-feed-item__body">
                  <span className="at-activity-feed-item__line">
                    <strong>{event.actor}</strong> {meta.label.toLowerCase()} on{" "}
                    <span className="at-activity-feed-item__id">{event.aggregateId}</span>
                  </span>
                  <span className="at-activity-feed-item__time">{formatRelativeTime(event.timestamp)}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ActivityHistory;
