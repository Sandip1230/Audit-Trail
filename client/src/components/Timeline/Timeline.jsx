import TimelineEvent from "./TimelineEvent";
import "./Timeline.css";

function Timeline({ events }) {
  if (!events || events.length === 0) {
    return <div className="tl-empty">No events recorded yet for this shipment.</div>;
  }

  return (
    <div className="timeline">
      {events.map((event, i) => (
        <TimelineEvent key={`${event.aggregateId}-${event.version}`} event={event} isLast={i === events.length - 1} />
      ))}
    </div>
  );
}

export default Timeline;