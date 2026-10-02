import { useEffect, useState } from "react";
import Logo from "../components/Logo";
import Timeline from "../components/Timeline/Timeline";
import StateScrubber from "../components/StateScrubber/StateScrubber";
import SensorChart from "../components/SensorChart";
import { fetchShipmentState, fetchShipmentEvents, fetchShipmentIds, fetchShipmentsByActor, createShipment, sendCommand, rebuildProjection } from "../services/api";
import "./ShipmentDashboard.css";

const STATUS_LABEL = { created: "Created", on_ship: "On Ship", arrived: "Arrived" };
const ACTOR_STORAGE_KEY = "audit-trail:actor";

function ShipmentDashboard() {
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

  const loadIds = () => fetchShipmentIds().then(setIds).catch(() => {});

  useEffect(() => {
    loadIds();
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

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchValue.trim()) load(searchValue.trim());
  };

  const handleCreate = async () => {
    if (!newId.trim() || !actor.trim()) return;
    try {
      await createShipment(newId.trim(), "Rotterdam", "New York", actor.trim());
      const id = newId.trim();
      setNewId("");
      loadIds();
      refreshMyShipments();
      load(id);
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

  const handleRebuild = async () => {
    if (!activeId) return;
    try {
      const stateData = await rebuildProjection(activeId);
      setState(stateData);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="at-shell">
      <header className="at-header">
        <Logo size={32} />
        <span className="at-brand-text">Audit Trail</span>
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

      <main className="at-main">
        <div className="at-search-card">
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
          {error && <div className="at-error">{error}</div>}
        </div>

        {actor.trim() && (
          <div className="at-activity-card">
            <div className="at-section-label">Your Shipments</div>
            {myShipments.length === 0 ? (
              <div className="at-hint">No shipments recorded under "{actor.trim()}" yet.</div>
            ) : (
              <div className="at-activity-list">
                {myShipments.map((s) => (
                  <button key={s.aggregateId} className="at-activity-item" onClick={() => load(s.aggregateId)}>
                    <span className="at-activity-item__id">{s.aggregateId}</span>
                    <span className={`at-status-badge at-status-badge--${s.status}`}>{STATUS_LABEL[s.status] || s.status}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {loading && !state && <div className="at-loading">Loading shipment…</div>}

        {state && (
          <div className="at-state-card">
            <div className="at-state-header">
              <span className="at-state-id">{state.aggregateId}</span>
              <span className={`at-status-badge at-status-badge--${state.status}`}>{STATUS_LABEL[state.status] || state.status}</span>
            </div>
            <div className="at-state-route">
              {state.origin} → {state.destination}
              {state.vessel && ` · via ${state.vessel}`}
              {state.lastTemperature != null && ` · last temp ${state.lastTemperature}°C`}
            </div>

            <div className="at-section-label">Actions</div>
            <div className="at-actions">
              <button className="at-action-btn" disabled={submitting || !actor.trim()} onClick={() => runCommand("move", { vessel: "MSC Aurora" })}>Load on Ship</button>
              <button className="at-action-btn" disabled={submitting || !actor.trim()} onClick={() => runCommand("temperature", { temperature: 8.5 })}>Record Temp Spike</button>
              <button className="at-action-btn" disabled={submitting || !actor.trim()} onClick={() => runCommand("arrive", { port: "Port of NY/NJ" })}>Mark Arrived</button>
              <button className="at-action-btn" disabled={submitting} onClick={handleRebuild}>Rebuild Projection</button>
            </div>

            <div className="at-section-label">Sensor Readings</div>
            <SensorChart temperatureLog={state.temperatureLog} />

            <div className="at-section-label">Rewind</div>
            <StateScrubber key={activeId} events={events} />

            <div className="at-section-label">Event History</div>
            <Timeline events={events} />
          </div>
        )}
      </main>
    </div>
  );
}

export default ShipmentDashboard;