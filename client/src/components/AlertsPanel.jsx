import "./AlertsPanel.css";

function AlertsPanel({ alerts, onSelect }) {
  const rows = alerts.flatMap((item) =>
    item.alerts.map((alert, i) => ({ aggregateId: item.aggregateId, key: `${item.aggregateId}-${i}`, ...alert }))
  );

  return (
    <div className="at-alerts-card">
      <div className="at-section-label">Alerts & Issues</div>
      {rows.length === 0 ? (
        <div className="at-hint">No active alerts — fleet looks healthy.</div>
      ) : (
        <div className="at-alerts-list">
          {rows.map((row) => (
            <button
              key={row.key}
              className={`at-alert-item at-alert-item--${row.severity}`}
              onClick={() => onSelect(row.aggregateId)}
            >
              <span className="at-alert-item__id">{row.aggregateId}</span>
              <span className="at-alert-item__message">{row.message}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default AlertsPanel;
