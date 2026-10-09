require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const commandRoutes = require("./routes/command.routes");
const queryRoutes = require("./routes/query.routes");
const alertRoutes = require("./routes/alert.routes");
const assistantRoutes = require("./routes/assistant.routes");
const activityRoutes = require("./routes/activity.routes");
const reportRoutes = require("./routes/report.routes");
const riskRoutes = require("./routes/risk.routes");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { startProjectionWorker } = require("./workers/projectionWorker");
const { startLocationSimulation } = require("./workers/locationSimulationWorker");

const PORT = process.env.PORT || 5000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "*";

const app = express();
app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json());

app.get("/health", (req, res) => res.json({ ok: true, uptime: process.uptime() }));

// Commands (writes) and Queries (reads) are deliberately separate
// routers mounted under the same resource path — CQRS, not just two
// endpoints that happen to live in one file.
app.use("/api/shipments", commandRoutes);
app.use("/api/shipments", queryRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/shipments", assistantRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/risk", riskRoutes);

app.use(notFound);
app.use(errorHandler);

connectDB().then(() => {
  startProjectionWorker();
  startLocationSimulation();
  app.listen(PORT, () => console.log(`Audit Trail server listening on port ${PORT}`));
});