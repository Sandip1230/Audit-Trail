import { useState } from "react";
import { askAssistant } from "../services/api";
import "./AiAssistant.css";

function AiAssistant({ shipmentId }) {
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState([]);
  const [asking, setAsking] = useState(false);
  const [notConfigured, setNotConfigured] = useState(false);
  const [error, setError] = useState("");

  const handleAsk = async (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || asking) return;
    setAsking(true);
    setError("");
    try {
      const { answer } = await askAssistant(shipmentId, trimmed);
      setExchanges((prev) => [...prev, { question: trimmed, answer }]);
      setQuestion("");
    } catch (err) {
      if (err.status === 503) {
        setNotConfigured(true);
      } else {
        setError(err.message);
      }
    } finally {
      setAsking(false);
    }
  };

  if (notConfigured) {
    return (
      <div className="at-assistant">
        <div className="at-hint">
          AI Assistant isn't configured yet — add an <code>ANTHROPIC_API_KEY</code> to the backend's{" "}
          <code>.env</code> to enable it.
        </div>
      </div>
    );
  }

  return (
    <div className="at-assistant">
      {exchanges.length > 0 && (
        <div className="at-assistant__history">
          {exchanges.map((ex, i) => (
            <div key={i} className="at-assistant__exchange">
              <div className="at-assistant__question">{ex.question}</div>
              <div className="at-assistant__answer">{ex.answer}</div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleAsk} className="at-form-row">
        <input
          className="at-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about this shipment's history…"
          disabled={asking}
        />
        <button type="submit" className="at-btn at-btn--primary" disabled={asking || !question.trim()}>
          {asking ? "Asking…" : "Ask"}
        </button>
      </form>

      {error && <div className="at-error">{error}</div>}
    </div>
  );
}

export default AiAssistant;
