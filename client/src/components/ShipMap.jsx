import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./ShipMap.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Leaflet's default marker icon resolves its image URLs relative to the
// page, not the bundle — without this override the markers render as
// broken images under Vite.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const STATUS_LABEL = { created: "Created", on_ship: "On Ship", arrived: "Arrived" };
const DEFAULT_CENTER = [20, 10];
const DEFAULT_ZOOM = 2;
const TEMP_ALERT_THRESHOLD_C = 8;

const QUICK_JUMPS = [
  { label: "Mumbai", center: [19.076, 72.8777], zoom: 5 },
  { label: "Singapore", center: [1.3521, 103.8198], zoom: 5 },
  { label: "Rotterdam", center: [51.9225, 4.47917], zoom: 5 },
  { label: "Dubai", center: [25.2048, 55.2708], zoom: 5 },
  { label: "Global", center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM },
];

const FILTERS = [
  { key: "all", label: "All" },
  { key: "alerts", label: "Temp Alerts" },
  { key: "on_ship", label: "On Ship" },
  { key: "arrived", label: "Arrived" },
];

// Navigation only — pans/zooms the existing map view, never touches
// shipment data (that's the separate "Update Location" command below).
function MapJumpController({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.setView(target.center, target.zoom, { animate: true });
  }, [target, map]);
  return null;
}

function markerIconFor(shipment, hasAlert) {
  const temp = shipment.lastTemperature;
  const color = hasAlert ? "#dc2626" : "#0f766e";
  const label = temp != null ? `${temp}°C` : "";
  return L.divIcon({
    className: "at-map-pin",
    html: `<span class="at-map-pin__dot" style="background:${color}"></span>${
      label ? `<span class="at-map-pin__label" style="color:${color};border-color:${color}">${label}</span>` : ""
    }`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function ShipMap({ fleet, alerts, onSelect }) {
  const [filter, setFilter] = useState("all");
  const [jumpTarget, setJumpTarget] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const alertIds = new Set((alerts || []).map((a) => a.aggregateId));
  const located = fleet.filter((s) => s.location);
  const visible = located.filter((s) => {
    if (filter === "all") return true;
    if (filter === "alerts") return alertIds.has(s.aggregateId);
    return s.status === filter;
  });
  const selected = fleet.find((s) => s.aggregateId === selectedId) || null;

  return (
    <div className="at-map-card">
      <div className="at-map-header">
        <div>
          <div className="at-section-label">Live Ship Map</div>
          <div className="at-map-disclaimer">Positions auto-advance toward each destination as a simulation — not real GPS tracking.</div>
        </div>
        <div className="at-map-filters">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`at-fleet-filter${filter === f.key ? " at-fleet-filter--active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {located.length === 0 ? (
        <div className="at-hint">No shipments have a recorded location yet — use "Update Location" on a shipment below.</div>
      ) : (
        <>
          <div className="at-map-portjump">
            <span className="at-map-portjump__label">Quick Port Jump:</span>
            {QUICK_JUMPS.map((j) => (
              <button
                key={j.label}
                className="at-map-jump-btn"
                onClick={() => setJumpTarget({ ...j, _clickedAt: Date.now() })}
              >
                {j.label}
              </button>
            ))}
          </div>

          <div className="at-map-layout">
            <div className="at-map-container">
              <MapContainer center={DEFAULT_CENTER} zoom={DEFAULT_ZOOM} scrollWheelZoom style={{ height: "320px", width: "100%" }}>
                <MapJumpController target={jumpTarget} />
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {visible.map((s) => (
                  <Marker
                    key={s.aggregateId}
                    position={[s.location.lat, s.location.lng]}
                    icon={markerIconFor(s, alertIds.has(s.aggregateId))}
                    eventHandlers={{ click: () => setSelectedId(s.aggregateId) }}
                  >
                    <Popup>
                      <strong>{s.aggregateId}</strong>
                      <br />
                      {STATUS_LABEL[s.status] || s.status}
                      <br />
                      {s.origin} → {s.destination}
                      {s.lastTemperature != null && (
                        <>
                          <br />
                          last temp {s.lastTemperature}°C
                        </>
                      )}
                      {s.location.simulated && (
                        <>
                          <br />
                          <em>Simulated position</em>
                        </>
                      )}
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>

            {selected && (
              <div className="at-map-detail">
                <div className="at-map-detail__top">
                  <span className="at-map-detail__id">{selected.aggregateId}</span>
                  <span className={`at-status-badge at-status-badge--${selected.status}`}>
                    {STATUS_LABEL[selected.status] || selected.status}
                  </span>
                </div>
                <div className="at-map-detail__row">
                  {selected.origin} → {selected.destination}
                </div>
                {selected.vessel && <div className="at-map-detail__row">Vessel: {selected.vessel}</div>}
                {selected.lastTemperature != null && (
                  <div className={`at-map-detail__row${alertIds.has(selected.aggregateId) ? " at-map-detail__row--alert" : ""}`}>
                    Last temp: {selected.lastTemperature}°C
                    {selected.lastTemperature > TEMP_ALERT_THRESHOLD_C && " ⚠"}
                  </div>
                )}
                <div className="at-map-detail__row">
                  Location: {selected.location.lat.toFixed(4)}, {selected.location.lng.toFixed(4)}
                  {selected.location.simulated && <span className="at-map-detail__sim-badge">Simulated</span>}
                </div>
                <button className="at-btn at-btn--primary at-map-detail__cta" onClick={() => onSelect(selected.aggregateId)}>
                  Open Full Details →
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default ShipMap;
