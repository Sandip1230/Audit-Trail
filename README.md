# Audit Trail: Event-Sourced Inventory & Logistics Ledger

## 📖 Overview
Traditional CRUD systems overwrite state — update a shipment's location and the previous value is gone. In regulated industries (logistics, finance), that's unacceptable: you need an immutable, chronological record of *every* event that led to the current state. Audit Trail solves this with true event sourcing — nothing is ever updated or deleted, only appended.

## 🚀 Use Case

A logistics manager looks up a shipping container. Instead of querying a "current state" document, the backend replays that container's full event history (`CONTAINER_CREATED → LOADED_ON_SHIP → TEMPERATURE_SPIKE → ARRIVED_AT_PORT`) and folds it into current state. If a dispute arises about when a temperature spike occurred — or who recorded it — the full immutable, attributed timeline is right there.

## ✅ Implemented So Far
- **CQRS architecture**: commands (writes) and queries (reads) live in fully separate modules — `commands/`, `queries/` — never sharing logic
- **Append-only event store**: `models/Event.js` blocks `updateOne`/`deleteOne`/etc. at the schema level — this isn't a convention, it's enforced in code, and it's covered by an automated immutability audit (see Testing below)
- **Event replay/fold**: `projectionEngine.js` folds a shipment's event log into its current state; the same reducer runs both as a full replay (`rebuildProjection`) and incrementally per-event (`projectEvent`)
- **Read-model projections**: a background worker (`workers/projectionWorker.js`) listens for new events and incrementally updates a separate `ShipmentReadModel` collection, so state reads are fast lookups instead of full-log replays; self-heals via `rebuildProjection` if a projection is ever missing or stale
- **Optimistic concurrency control**: every command requires the version of the shipment the client last saw (`expectedVersion`); a stale write is rejected with `409`, and so is a genuine race between two concurrent writers (enforced at the database level via a unique `(aggregateId, version)` index, not just a pre-check)
- **Actor attribution**: every event records who caused it (no real login — just a required identifier), so the audit trail says who did what, not just what happened
- Commands implemented: create shipment, load on ship, record temperature spike, mark arrived
- **Timeline UI**: a vertical, icon-coded timeline rendering the raw event sequence for any shipment, with per-event payload detail and actor
- **State scrubber**: a slider that reconstructs and displays a shipment's exact state at any point in its event history, computed client-side
- **Sensor chart**: a Recharts area chart overlaying temperature readings against the event timeline
- **"Your Shipments"**: once you identify yourself, a list of shipments you've personally recorded activity on
- **Automated tests + CI**: 40 Jest tests against a real (in-memory) MongoDB — immutability audit, reconstruction correctness, OCC (including a genuine concurrent-write race), command validation, and route wiring — run automatically on every push/PR via GitHub Actions

## 💻 Tech Stack
- **Backend:** Node.js, Express, MongoDB/Mongoose
- **Frontend:** React, Vite, Recharts

## Architecture Notes
- `services/eventStore.js` is the *only* file with write access to the `Event` collection — every command goes through it, and it's where both the OCC version check and the concurrent-write-race handling live
- `queries/shipmentQueries.js` reads from the `ShipmentReadModel` projection (falling back to a full replay if one is missing); nothing here writes anything
- `services/projectionEngine.js` holds the actual fold logic; `workers/projectionWorker.js` just wires it to `eventStore`'s event emitter so projections update off the write path

## Setup

### 1. Backend
```bash
npm install
```
Create `.env` from `.env.example`:
```
PORT=5000
FRONTEND_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/audit-trail
```
```bash
npm run dev
```
Watch for `MongoDB connected` and `Audit Trail server listening on port 5000`.

### 2. Frontend
```bash
cd client
npm install
npm run dev
```

### 3. Try it
Open `http://localhost:5173/`, enter your name under "Acting as", create a shipment (e.g. `CNT-1001`), then click through the action buttons — each one appends a new event, and the reconstructed state, sensor chart, and timeline update immediately below.

**Immutability audit:** try calling `updateOne`/`deleteOne`/etc. on the `Event` model directly (or just read `models/Event.js`) — every mutating method throws. `npm test` exercises this against a real database, not a mock.

**Reconstruction check:** open two browser tabs, run a command in one, look up the same shipment ID in the other — the folded state should match exactly, proving the event log (not any cached document) is the single source of truth.

**Optimistic concurrency check:** load the same shipment in two tabs, run a command in one, then try running a command in the other without refreshing — it gets rejected with a "changed since you loaded it" message instead of silently overwriting.

## Testing
```bash
npm test
```
Runs the full backend suite against a real in-memory MongoDB (`mongodb-memory-server`) — no mocks for the behavior that actually matters (immutability, unique-index races, projection correctness). First run downloads the mongod binary (~300MB, one-time); every run after that is a few seconds. CI runs this on every push/PR to `main`.

## Thank You
