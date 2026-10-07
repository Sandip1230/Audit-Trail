import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import "./ReportsAnalytics.css";

const STATUS_COLOR = { created: "#8a93a8", on_ship: "#0f766e", arrived: "#16a34a" };
const STATUS_LABEL = { created: "Created", on_ship: "On Ship", arrived: "Arrived" };

function formatDay(dateStr) {
  return new Date(dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatTime(ts) {
  return new Date(ts).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function ReportsAnalytics({ summary }) {
  if (!summary) return null;

  const { statusBreakdown, volumeByDay, temperatureTrend } = summary;
  const totalShipments = Object.values(statusBreakdown).reduce((sum, n) => sum + n, 0);
  const statusData = Object.keys(STATUS_LABEL)
    .map((key) => ({ key, label: STATUS_LABEL[key], count: statusBreakdown[key] || 0 }))
    .filter((d) => d.count > 0);

  const volumeData = volumeByDay.map((d) => ({ day: formatDay(d.date), count: d.count }));
  const tempData = temperatureTrend.map((t) => ({ time: formatTime(t.timestamp), temperature: t.temperature }));

  return (
    <div className="at-reports-card">
      <div className="at-section-label">Reports & Analytics</div>

      {totalShipments === 0 ? (
        <div className="at-hint">No shipment data yet — create a shipment to see analytics.</div>
      ) : (
        <div className="at-reports-grid">
          <div className="at-reports-panel">
            <div className="at-reports-panel__title">Status Breakdown</div>
            {statusData.length === 0 ? (
              <div className="at-hint">No data yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={statusData} dataKey="count" nameKey="label" innerRadius={42} outerRadius={68} paddingAngle={2}>
                    {statusData.map((d) => (
                      <Cell key={d.key} fill={STATUS_COLOR[d.key]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e6ee" }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="at-reports-panel">
            <div className="at-reports-panel__title">Shipment Volume (last 14 days)</div>
            {volumeData.length === 0 ? (
              <div className="at-hint">No shipments created in this window yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={volumeData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e6ee" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10.5, fill: "#8a93a8" }} axisLine={{ stroke: "#e2e6ee" }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#8a93a8" }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e6ee" }} />
                  <Bar dataKey="count" fill="#0f766e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="at-reports-panel">
            <div className="at-reports-panel__title">Fleet Temperature Trend</div>
            {tempData.length === 0 ? (
              <div className="at-hint">No temperature spikes recorded yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={tempData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e6ee" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} axisLine={{ stroke: "#e2e6ee" }} tickLine={false} hide />
                  <YAxis tick={{ fontSize: 11, fill: "#8a93a8" }} axisLine={false} tickLine={false} unit="°C" width={44} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e6ee" }} formatter={(v) => [`${v}°C`, "Temperature"]} />
                  <Line type="monotone" dataKey="temperature" stroke="#d97706" strokeWidth={2} dot={{ r: 3, fill: "#d97706", strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportsAnalytics;
