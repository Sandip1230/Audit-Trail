import { useEffect, useState } from "react";
import SearchBar from "../components/SearchBar";
import { fetchShipmentState, fetchShipmentIds, createShipment, sendCommand } from "../services/api";

function ShipmentDashboard() {
  const [ids, setIds] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [state, setState] = useState(null);
  const [error, setError] = useState("");
  const [newId, setNewId] = useState("");

  const loadIds = () => fetchShipmentIds().then(setIds).catch(() => {});

  useEffect(() => {
    loadIds();
  }, []);

  const handleSearch = async (id) => {
    setError("");
    setActiveId(id);
    try {
      const data = await fetchShipmentState(id);
      setState(data);
    } catch (err) {
      setState(null);
      setError(err.message);
    }
  };

  const handleCreate = async () => {
    if (!newId.trim()) return;
    try {
      await createShipment(newId.trim(), "Rotterdam", "New York");
      setNewId("");
      loadIds();
      handleSearch(newId.trim());
    } catch (err) {
      setError(err.message);
    }
  };

  const runCommand = async (action, payload) => {
    if (!activeId) return;
    try {
      await sendCommand(activeId, action, payload);
      handleSearch(activeId);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "40px 24px" }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Audit Trail</h1>
      <p style={{ color: "#5b6478", fontSize: 13, marginBottom: 24 }}>Event-sourced shipment ledger</p>

      <SearchBar onSearch={handleSearch} suggestions={ids} />

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <input
          value={newId}
          onChange={(e) => setNewId(e.target.value)}
          placeholder="New shipment ID to create"
          style={{ flex: 1, padding: "8px 10px", border: "1px solid #d5d9e3", borderRadius: 8, fontSize: 13 }}
        />
        <button onClick={handleCreate} style={{ padding: "8px 14px", background: "#111827", color: "#fff", border: "none", borderRadius: 8, fontSize: 13, cursor: "pointer" }}>
          Create Shipment
        </button>
      </div>

      {error && <div style={{ marginTop: 16, color: "#dc2626", fontSize: 13 }}>{error}</div>}

      {state && (
        <div style={{ marginTop: 24, padding: 20, background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10 }}>
          <h2 style={{ fontSize: 16, margin: "0 0 8px" }}>{state.aggregateId}</h2>
          <pre style={{ fontSize: 12, background: "#f6f7fb", padding: 12, borderRadius: 8, overflowX: "auto" }}>
            {JSON.stringify(state, null, 2)}
          </pre>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button onClick={() => runCommand("move", { vessel: "MSC Aurora" })}>Load on Ship</button>
            <button onClick={() => runCommand("temperature", { temperature: 8.5 })}>Record Temp Spike</button>
            <button onClick={() => runCommand("arrive", { port: "Port of NY/NJ" })}>Mark Arrived</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ShipmentDashboard;