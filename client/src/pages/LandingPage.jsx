import Logo from "../components/Logo";
import "./LandingPage.css";

const STATS = [
  { value: "100%", label: "Append-Only" },
  { value: "5", label: "Event Types Tracked" },
  { value: "5", label: "Ports Mapped" },
  { value: "AI", label: "Powered Q&A" },
];

const FEATURES = [
  {
    title: "Immutable Event Log",
    desc: "Every change is appended, never overwritten or deleted — enforced at the schema level, not just by convention.",
  },
  {
    title: "Live Ship Map",
    desc: "See every shipment's last known position on a real map, updated as location events are recorded.",
  },
  {
    title: "Alerts & Issues",
    desc: "Temperature anomalies and stalled shipments are flagged automatically from the same event data — no separate system to keep in sync.",
  },
  {
    title: "Fleet Overview",
    desc: "Browse every shipment at a glance, filterable by status, instead of looking up one ID at a time.",
  },
  {
    title: "AI Assistant",
    desc: "Ask plain-language questions about a shipment's history — answered strictly from its real event log, never invented.",
  },
  {
    title: "Exportable Audit Reports",
    desc: "Generate a printable, dated report of a shipment's full history for disputes or compliance review.",
  },
];

function LandingPage({ onEnter }) {
  return (
    <div className="lp-shell">
      <header className="lp-header">
        <div className="lp-brand">
          <Logo size={30} />
          <span className="lp-brand-text">Audit Trail</span>
        </div>
        <nav className="lp-nav">
          <a href="#features">Features</a>
          <a href="#map">Live Map</a>
          <a href="#assistant">AI Assistant</a>
        </nav>
        <button className="lp-btn lp-btn--primary" onClick={onEnter}>
          Enter Dashboard →
        </button>
      </header>

      <main>
        <section className="lp-hero">
          <span className="lp-eyebrow">Event-Sourced Logistics Ledger</span>
          <h1>
            Every shipment event,
            <br />
            permanently recorded.
          </h1>
          <p className="lp-hero-sub">
            A CQRS and event-sourcing based audit trail for shipping logistics. Nothing is ever updated or
            deleted — only appended — so you can reconstruct exactly what happened, when, and who did it.
          </p>
          <div className="lp-hero-actions">
            <button className="lp-btn lp-btn--primary lp-btn--lg" onClick={onEnter}>
              Enter Dashboard →
            </button>
          </div>
        </section>

        <section className="lp-stats">
          {STATS.map((s) => (
            <div key={s.label} className="lp-stat">
              <div className="lp-stat__value">{s.value}</div>
              <div className="lp-stat__label">{s.label}</div>
            </div>
          ))}
        </section>

        <section id="features" className="lp-features">
          <h2>Built on an immutable event log</h2>
          <p className="lp-section-sub">
            Every feature below reads from the same append-only history — nothing is a bolted-on separate
            system.
          </p>
          <div className="lp-feature-grid">
            {FEATURES.map((f) => (
              <div key={f.title} className="lp-feature-card">
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-cta">
          <h2>Look up a shipment's full history</h2>
          <p className="lp-section-sub">No account needed — identify yourself and start exploring.</p>
          <button className="lp-btn lp-btn--primary lp-btn--lg" onClick={onEnter}>
            Enter Dashboard →
          </button>
        </section>
      </main>

      <footer className="lp-footer">
        <Logo size={20} />
        <span>Audit Trail — CQRS · Event Sourcing · MongoDB · React</span>
      </footer>
    </div>
  );
}

export default LandingPage;
