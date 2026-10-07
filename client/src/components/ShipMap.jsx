import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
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

function ShipMap({ fleet, onSelect }) {
  const located = fleet.filter((s) => s.location);

  return (
    <div className="at-map-card">
      <div className="at-section-label">Live Ship Map</div>
      {located.length === 0 ? (
        <div className="at-hint">No shipments have a recorded location yet — use "Update Location" on a shipment below.</div>
      ) : (
        <div className="at-map-container">
          <MapContainer center={DEFAULT_CENTER} zoom={DEFAULT_ZOOM} scrollWheelZoom style={{ height: "320px", width: "100%" }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {located.map((s) => (
              <Marker
                key={s.aggregateId}
                position={[s.location.lat, s.location.lng]}
                eventHandlers={{ click: () => onSelect(s.aggregateId) }}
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
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      )}
    </div>
  );
}

export default ShipMap;
