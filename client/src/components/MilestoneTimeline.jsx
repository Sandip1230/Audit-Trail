import { EVENT_META } from "./Timeline/TimelineEvent";
import "./MilestoneTimeline.css";

export function formatRelativeTime(ts) {
  const diffMs = Date.now() - new Date(ts).getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return "Just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  return `${day}d ago`;
}

// A compact, at-a-glance progress view — complements (not replaces) the
// detailed vertical Timeline below, which still shows full payload/actor
// detail for audit purposes. Every recorded event is its own milestone;
// no fixed "N of M" expected-steps count, since this event log is
// open-ended by design (a shipment can have any number of temperature
// readings or location updates) — showing a fake denominator would imply
// a template that doesn't exist here.
function MilestoneTimeline({ events }) {
  if (!events || events.length === 0) return null;

  return (
    <div className="at-milestones">
      <div className="at-milestones__header">
        <span className="at-section-label at-milestones__label">Milestone Timeline</span>
        <span className="at-milestones__count">
          {events.length} milestone{events.length !== 1 ? "s" : ""} recorded
        </span>
      </div>
      <div className="at-milestones__track">
        {events.map((event) => {
          const meta = EVENT_META[event.eventType] || { label: event.eventType, color: "#58627a", bg: "#eef1f6" };
          return (
            <div key={`${event.aggregateId}-${event.version}`} className="at-milestone">
              <div className="at-milestone__rail">
                <div className="at-milestone__node" style={{ background: meta.bg, borderColor: meta.color, color: meta.color }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
              <div className="at-milestone__label">{meta.label}</div>
              <div className="at-milestone__time">{formatRelativeTime(event.timestamp)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MilestoneTimeline;
