const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function handle(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || `Request failed: ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function fetchShipmentState(id) {
  const res = await fetch(`${API_BASE_URL}/shipments/${id}`);
  return handle(res);
}

export async function fetchShipmentIds() {
  const res = await fetch(`${API_BASE_URL}/shipments`);
  return handle(res);
}

export async function fetchShipmentsByActor(actor) {
  const res = await fetch(`${API_BASE_URL}/shipments/by-actor/${encodeURIComponent(actor)}`);
  return handle(res);
}

export async function createShipment(aggregateId, origin, destination, actor) {
  const res = await fetch(`${API_BASE_URL}/shipments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aggregateId, origin, destination, actor }),
  });
  return handle(res);
}

export async function sendCommand(id, action, payload) {
  const res = await fetch(`${API_BASE_URL}/shipments/${id}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handle(res);
}

export async function fetchShipmentEvents(id) {
  const res = await fetch(`${API_BASE_URL}/shipments/${id}/events`);
  return handle(res);
}

export async function rebuildProjection(id) {
  const res = await fetch(`${API_BASE_URL}/shipments/${id}/rebuild-projection`, { method: "POST" });
  return handle(res);
}

export async function fetchAlerts() {
  const res = await fetch(`${API_BASE_URL}/alerts`);
  return handle(res);
}

export async function fetchFleet() {
  const res = await fetch(`${API_BASE_URL}/shipments/fleet`);
  return handle(res);
}

export async function fetchActivity(limit = 30) {
  const res = await fetch(`${API_BASE_URL}/activity?limit=${limit}`);
  return handle(res);
}

export async function fetchReportSummary() {
  const res = await fetch(`${API_BASE_URL}/reports/summary`);
  return handle(res);
}

export async function fetchRisk() {
  const res = await fetch(`${API_BASE_URL}/risk`);
  return handle(res);
}

export async function askAssistant(id, question) {
  const res = await fetch(`${API_BASE_URL}/shipments/${id}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  return handle(res);
}