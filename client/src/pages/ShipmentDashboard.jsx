import { useEffect, useState } from "react";
import Logo from "../components/Logo";
import Timeline from "../components/Timeline/Timeline";
import MilestoneTimeline from "../components/MilestoneTimeline";
import StateScrubber from "../components/StateScrubber/StateScrubber";
import SensorChart from "../components/SensorChart";
import AlertsPanel from "../components/AlertsPanel";
import FleetOverview from "../components/FleetOverview";
import ShipMap from "../components/ShipMap";
import ActivityHistory from "../components/ActivityHistory";
import ReportsAnalytics from "../components/ReportsAnalytics";
import SafetyRiskCheck from "../components/SafetyRiskCheck";
import AiAssistant from "../components/AiAssistant";
import { fetchShipmentState, fetchShipmentEvents, fetchShipmentIds, fetchShipmentsByActor, fetchAlerts, fetchFleet, fetchActivity, fetchReportSummary, fetchRisk, createShipment, sendCommand, rebuildProjection } from "../services/api";
import "./ShipmentDashboard.css";

const STATUS_LABEL = { created: "Created", on_ship: "On Ship", arrived: "Arrived" };
const ACTOR_STORAGE_KEY = "audit-trail:actor";
const NAV_ITEMS = [
  { key: "overview", label: "Overview" },
  { key: "reports", label: "Reports & Analytics" },
  { key: "risk", label: "Safety & Risk" },
  { key: "activity", label: "Activity History" },
  { key: "shipment", label: "Shipment Detail" },
];
const PORT_PRESETS = [
  { label: "Rotterdam", lat: 51.9225, lng: 4.47917 },
  { label: "New York", lat: 40.7128, lng: -74.006 },
  { label: "Singapore", lat: 1.3521, lng: 103.8198 },
  { label: "Mumbai", lat: 19.076, lng: 72.8777 },
  { label: "Dubai", lat: 25.2048, lng: 55.2708 },
];

function ShipmentDashboard({ onExit }) {
  const [ids, setIds] = useState([]);
  const [searchValue, setSearchValue] = useState("");
  const [newId, setNewId] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [state, setState] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actor, setActor] = useState(() => {
    try {
      return localStorage.getItem(ACTOR_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });

  const [myShipments, setMyShipments] = useState([]);
  const [reportGeneratedAt, setReportGeneratedAt] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [activity, setActivity] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
  const [risk, setRisk] = useState([]);
  const [inspectionNotes, setInspectionNotes] = useState("");
  const [activeView, setActiveView] = useState("overview");
  const alertCount = alerts.reduce((sum, item) => sum + item.alerts.length, 0);

  const loadIds = () => fetchShipmentIds().then(setIds).catch(() => {});
  const refreshAlerts = () => fetchAlerts().then(setAlerts).catch(() => {});
  const refreshFleet = () => fetchFleet().then(setFleet).catch(() => {});
  const refreshActivity = () => fetchActivity().then(setActivity).catch(() => {});
  const refreshReports = () => fetchReportSummary().then(setReportSummary).catch(() => {});
  const refreshRisk = () => fetchRisk().then(setRisk).catch(() => {});

  useEffect(() => {
    loadIds();
    refreshAlerts();
    refreshFleet();
    refreshActivity();
    refreshReports();
    refreshRisk();

    // Picks up the auto-movement simulation's periodic position updates
    // (and anything else that changed server-side) without the user
    // having to take an action first.
    const interval = setInterval(() => {
      refreshFleet();
      refreshAlerts();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const refreshMyShipments = (forActor) => {
    const trimmed = (forActor ?? actor).trim();
    if (!trimmed) {
      setMyShipments([]);
      return;
    }
    fetchShipmentsByActor(trimmed).then(setMyShipments).catch(() => {});
  };

  // Debounced so typing a name doesn't fire a request per keystroke.
  useEffect(() => {
    const trimmed = actor.trim();
    if (!trimmed) {
      setMyShipments([]);
      return;
    }
    const timeout = setTimeout(() => refreshMyShipments(trimmed), 400);
    return () => clearTimeout(timeout);
  }, [actor]);

  const handleActorChange = (e) => {
    const value = e.target.value;
    setActor(value);
    try {
      localStorage.setItem(ACTOR_STORAGE_KEY, value);
    } catch {
      // private browsing or storage disabled — actor just won't persist across reloads
    }
  };

  const load = async (id) => {
    setError("");
    setActiveId(id);
    setLoading(true);
    try {
      const [stateData, eventsData] = await Promise.all([fetchShipmentState(id), fetchShipmentEvents(id)]);
      setState(stateData);
      setEvents(eventsData);
    } catch (err) {
      setState(null);
      setEvents([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectShipment = (id) => {
    load(id);
    setActiveView("shipment");
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchValue.trim()) selectShipment(searchValue.trim());
  };

  const handleCreate = async () => {
    if (!newId.trim() || !actor.trim()) return;
    try {
      await createShipment(newId.trim(), "Rotterdam", "New York", actor.trim());
      const id = newId.trim();
      setNewId("");
      loadIds();
      refreshMyShipments();
      refreshAlerts();
      refreshFleet();
      refreshActivity();
      refreshReports();
      refreshRisk();
      selectShipment(id);
    } catch (err) {
      setError(err.message);
    }
  };

  const runCommand = async (action, payload) => {
    if (!activeId || !state || !actor.trim() || submitting) return;
    setSubmitting(true);
    try {
      await sendCommand(activeId, action, { ...payload, expectedVersion: state.version, actor: actor.trim() });
      await load(activeId);
      refreshMyShipments();
      refreshAlerts();
      refreshFleet();
      refreshActivity();
      refreshReports();
      refreshRisk();
    } catch (err) {
      if (err.status === 409) {
        setError("This shipment changed since you loaded it — refreshed to the latest state, please retry.");
        await load(activeId);
      } else {
        setError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const runInspection = (result) => {
    runCommand("inspect", { result, notes: inspectionNotes.trim() });
    setInspectionNotes("");
  };

  const handleRebuild = async () => {
    if (!activeId) return;
    try {
      const stateData = await rebuildProjection(activeId);
      setState(stateData);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExportReport = () => {
    if (!state) return;
    setReportGeneratedAt(new Date());
    const originalTitle = document.title;
    document.title = `Audit-Report-${state.aggregateId}`;
    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener("afterprint", restoreTitle);
    };
    window.addEventListener("afterprint", restoreTitle);
    // Let the new title/report header actually render before the print dialog opens.
    requestAnimationFrame(() => window.print());
  };

  return (
    <div className="at-shell">
      <header className="at-header at-no-print">
        <button type="button" className="at-brand-link" onClick={onExit}>
          <Logo size={32} />
          <span className="at-brand-text">Audit Trail</span>
        </button>
        <span className="at-brand-sub">event-sourced ledger</span>
        <div className="at-actor-field">
          <label htmlFor="actor-input">Acting as</label>
          <input
            id="actor-input"
            className="at-actor-input"
            value={actor}
            onChange={handleActorChange}
            placeholder="Your name"
          />
        </div>
      </header>

      <div className="at-layout">
        <nav className="at-sidebar at-no-print">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              className={`at-nav-item${activeView === item.key ? " at-nav-item--active" : ""}`}
              onClick={() => setActiveView(item.key)}
            >
              <span>{item.label}</span>
              {item.key === "overview" && alertCount > 0 && (
                <span className="at-nav-badge at-nav-badge--danger">{alertCount}</span>
              )}
              {item.key === "risk" && risk.length > 0 && <span className="at-nav-badge">{risk.length}</span>}
            </button>
          ))}
        </nav>

        <main className="at-main">
          {error && <div className="at-error at-no-print">{error}</div>}

          <div hidden={activeView !== "overview"}>
            <div className="at-search-card at-no-print">
              <h1>Look up a shipment</h1>
              <p>Enter a shipment ID to reconstruct its current state from the event log.</p>

              <form onSubmit={handleSearch} className="at-form-row">
                <input
                  className="at-input"
                  list="shipment-ids"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder="e.g. CNT-1001"
                />
                <datalist id="shipment-ids">
                  {ids.map((id) => <option key={id} value={id} />)}
                </datalist>
                <button type="submit" className="at-btn at-btn--primary">Look up</button>
              </form>

              <div className="at-divider" />

              <div className="at-form-row">
                <input
                  className="at-input"
                  value={newId}
                  onChange={(e) => setNewId(e.target.value)}
                  placeholder="New shipment ID to create"
                />
                <button onClick={handleCreate} disabled={!actor.trim()} className="at-btn at-btn--dark">Create Shipment</button>
              </div>

              {!actor.trim() && <div className="at-hint">Enter your name above ("Acting as") to create shipments or record events.</div>}
            </div>

            <AlertsPanel alerts={alerts} onSelect={selectShipment} />
            <ShipMap fleet={fleet} alerts={alerts} onSelect={selectShipment} />
            <FleetOverview fleet={fleet} onSelect={selectShipment} />

            {actor.trim() && (
              <div className="at-activity-card">
                <div className="at-section-label">Your Shipments</div>
                {myShipments.length === 0 ? (
                  <div className="at-hint">No shipments recorded under "{actor.trim()}" yet.</div>
                ) : (
                  <div className="at-activity-list">
                    {myShipments.map((s) => (
                      <button key={s.aggregateId} className="at-activity-item" onClick={() => selectShipment(s.aggregateId)}>
                        <span className="at-activity-item__id">{s.aggregateId}</span>
                        <span className={`at-status-badge at-status-badge--${s.status}`}>{STATUS_LABEL[s.status] || s.status}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div hidden={activeView !== "reports"}>
            <ReportsAnalytics summary={reportSummary} />
          </div>

          <div hidden={activeView !== "risk"}>
            <SafetyRiskCheck risk={risk} onSelect={selectShipment} />
          </div>

          <div hidden={activeView !== "activity"}>
            <ActivityHistory activity={activity} onSelect={selectShipment} />
          </div>

          <div hidden={activeView !== "shipment"}>
            {loading && !state && <div className="at-loading at-no-print">Loading shipment…</div>}
            {!state && !loading && (
              <div className="at-hint at-no-print">Select a shipment from Overview, or search above, to see its full audit trail.</div>
            )}

            {state && (
              <div className="at-state-card">
                <div className="at-print-header">
                  <div className="at-print-title">Audit Trail — Shipment Report</div>
                  <div className="at-print-meta">
                    Generated {reportGeneratedAt ? reportGeneratedAt.toLocaleString() : ""}
                    {actor.trim() && ` by ${actor.trim()}`}
                  </div>
                  <p className="at-print-note">
                    Reconstructed from an append-only, immutable event log — every entry below was recorded in order and
                    cannot be altered or deleted after the fact.
                  </p>
                </div>

                <div className="at-state-header">
                  <span className="at-state-id">{state.aggregateId}</span>
                  <span className={`at-status-badge at-status-badge--${state.status}`}>{STATUS_LABEL[state.status] || state.status}</span>
                </div>
                <div className="at-state-route">
                  {state.origin} → {state.destination}
                  {state.vessel && ` · via ${state.vessel}`}
                  {state.lastTemperature != null && ` · last temp ${state.lastTemperature}°C`}
                </div>

                <MilestoneTimeline events={events} />

                <div className="at-section-label at-no-print">Actions</div>
                <div className="at-actions at-no-print">
                  <button className="at-action-btn" disabled={submitting || !actor.trim()} onClick={() => runCommand("move", { vessel: "MSC Aurora" })}>Load on Ship</button>
                  <button className="at-action-btn" disabled={submitting || !actor.trim()} onClick={() => runCommand("temperature", { temperature: 8.5 })}>Record Temp Spike</button>
                  <button className="at-action-btn" disabled={submitting || !actor.trim()} onClick={() => runCommand("arrive", { port: "Port of NY/NJ" })}>Mark Arrived</button>
                  <button className="at-action-btn" disabled={submitting} onClick={handleRebuild}>Rebuild Projection</button>
                  <button className="at-action-btn" onClick={handleExportReport}>Export Audit Report</button>
                </div>

                <div className="at-section-label at-no-print">Update Location</div>
                <div className="at-actions at-no-print">
                  {PORT_PRESETS.map((port) => (
                    <button
                      key={port.label}
                      className="at-action-btn"
                      disabled={submitting || !actor.trim()}
                      onClick={() => runCommand("location", { lat: port.lat, lng: port.lng })}
                    >
                      {port.label}
                    </button>
                  ))}
                </div>

                <div className="at-section-label">Sensor Readings</div>
                <SensorChart temperatureLog={state.temperatureLog} />

                <div className="at-section-label at-no-print">Inspections</div>
                <div className="at-no-print">
                  <div className="at-form-row">
                    <input
                      className="at-input"
                      value={inspectionNotes}
                      onChange={(e) => setInspectionNotes(e.target.value)}
                      placeholder="Inspection notes (optional)"
                    />
                    <button
                      className="at-btn at-btn--primary"
                      disabled={submitting || !actor.trim()}
                      onClick={() => runInspection("pass")}
                    >
                      Pass
                    </button>
                    <button
                      className="at-btn at-btn--danger"
                      disabled={submitting || !actor.trim()}
                      onClick={() => runInspection("fail")}
                    >
                      Fail
                    </button>
                  </div>
                </div>
                <div className="at-inspection-list">
                  {(!state.inspections || state.inspections.length === 0) ? (
                    <div className="at-hint">No inspections recorded yet.</div>
                  ) : (
                    [...state.inspections].reverse().map((insp, i) => (
                      <div key={i} className={`at-inspection-item at-inspection-item--${insp.result}`}>
                        <span className={`at-inspection-badge at-inspection-badge--${insp.result}`}>
                          {insp.result === "pass" ? "Pass" : "Fail"}
                        </span>
                        <span className="at-inspection-item__body">
                          <span className="at-inspection-item__line">
                            by {insp.by}{insp.notes && ` — ${insp.notes}`}
                          </span>
                          <span className="at-inspection-item__time">{new Date(insp.at).toLocaleString()}</span>
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="at-section-label at-no-print">Rewind</div>
                <div className="at-no-print">
                  <StateScrubber key={activeId} events={events} />
                </div>

                <div className="at-section-label">Event History</div>
                <Timeline events={events} />

                <div className="at-section-label at-no-print">AI Assistant</div>
                <div className="at-no-print">
                  <AiAssistant key={activeId} shipmentId={activeId} />
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default ShipmentDashboard;