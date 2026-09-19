# Audit Trail: Event-Sourced Inventory & Logistics Ledger

## 📖 Overview
Traditional CRUD systems overwrite state — update a shipment's location and the previous value is gone. In regulated industries (logistics, finance), that's unacceptable: you need an immutable, chronological record of *every* event that led to the current state. Audit Trail solves this with true event sourcing — nothing is ever updated or deleted, only appended.

## 🚀 Use Case
A logistics manager looks up a shipping container. Instead of querying a "current state" document, the backend replays that container's full event history (`CONTAINER_CREATED → LOADED_ON_SHIP → TEMPERATURE_SPIKE → ARRIVED_AT_PORT`) and folds it into current state on demand. If a dispute arises about when a temperature spike occurred, the full immutable timeline is right there.

## ✅ Implemented So Far
- **CQRS architecture**: commands (writes) and queries (reads) live in fully separate modules — `commands/`, `queries/` — never sharing logic
- **Append-only event store**: `models/Event.js` blocks `updateOne`/`deleteOne`/etc. at the schema level — this isn't a convention, it's enforced in code
- **Event replay/fold**: shipment state is computed fresh from its event log on every read, never stored as a separate "current state" document
- Commands implemented: create shipment, load on ship, record temperature spike, mark arrived
- **Timeline UI**: a vertical, icon-coded timeline rendering the raw event sequence for any shipment, with per-event payload detail
- **Read-model projections (Week 3)**: a background worker incrementally folds new events onto a separate `ShipmentReadModel` collection, so state reads are O(1) lookups instead of full-log replays; self-heals via `rebuildProjection` if a projection is ever missing or stale
- **State scrubber**: a slider that reconstructs and displays a shipment's exact state at any point in its event history, computed client-side

## 💻 Tech Stack
- **Backend:** Node.js, Express, MongoDB/Mongoose
- **Frontend:** React, Vite

## Architecture Notes
- `services/eventStore.js` is the *only* file with write access to the `Event` collection — every command goes through it
- `queries/shipmentQueries.js` folds events into current state; nothing here writes anything
- `models/ShipmentReadModel.js` and `workers/projectionWorker.js` exist as stubs for Week 3 (cached read projections) — currently every read replays the full event log from scratch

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
Open `http://localhost:5173/`, create a shipment (e.g. `CNT-1001`), then click through the action buttons — each one appends a new event, and the reconstructed state + timeline update immediately below.

**Mid-Project Review test:** open two browser tabs, run a command in one, look up the same shipment ID in the other — the folded state should match exactly, proving the event log (not any cached document) is the single source of truth.

## Thank You