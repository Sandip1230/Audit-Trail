import "./SafetyRiskCheck.css";

const LEVEL_LABEL = { high: "High Risk", medium: "Medium Risk", low: "Low Risk" };

function SafetyRiskCheck({ risk, onSelect }) {
  return (
    <div className="at-risk-card">
      <div className="at-section-label">Safety & Risk Check</div>
      <div className="at-risk-note">Rule-based score from recorded temperature and activity history — not a prediction.</div>
      {risk.length === 0 ? (
        <div className="at-hint">No shipments currently flagged as at-risk.</div>
      ) : (
        <div className="at-risk-list">
          {risk.map((item) => (
            <button
              key={item.aggregateId}
              className={`at-risk-item at-risk-item--${item.level}`}
              onClick={() => onSelect(item.aggregateId)}
            >
              <div className="at-risk-item__top">
                <span className="at-risk-item__id">{item.aggregateId}</span>
                <span className={`at-risk-badge at-risk-badge--${item.level}`}>{LEVEL_LABEL[item.level]} · {item.score}</span>
              </div>
              <div className="at-risk-item__factors">
                {item.factors.map((f) => (
                  <span key={f.type} className="at-risk-item__factor">{f.detail}</span>
                ))}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default SafetyRiskCheck;
