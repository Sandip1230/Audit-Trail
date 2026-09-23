import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import "./SensorChart.css";

function formatTime(ts) {
  return new Date(ts).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function SensorChart({ temperatureLog }) {
  if (!temperatureLog || temperatureLog.length === 0) {
    return <div className="sensor-chart__empty">No temperature readings recorded yet.</div>;
  }

  const data = temperatureLog.map((entry) => ({
    time: formatTime(entry.at),
    temperature: entry.temperature,
  }));

  return (
    <div className="sensor-chart">
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="sensorChartFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d97706" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#d97706" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e6ee" vertical={false} />
          <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#8a93a8" }} axisLine={{ stroke: "#e2e6ee" }} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#8a93a8" }} axisLine={false} tickLine={false} unit="°C" width={44} />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e6ee" }}
            formatter={(value) => [`${value}°C`, "Temperature"]}
          />
          <Area
            type="monotone"
            dataKey="temperature"
            stroke="#d97706"
            strokeWidth={2}
            fill="url(#sensorChartFill)"
            dot={{ r: 3, fill: "#d97706", strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default SensorChart;
