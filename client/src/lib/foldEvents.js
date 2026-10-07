export function applyEvent(state, event) {
  switch (event.eventType) {
    case "CONTAINER_CREATED":
      return {
        aggregateId: event.aggregateId,
        status: "created",
        origin: event.payload.origin,
        destination: event.payload.destination,
        temperatureLog: [],
        version: event.version,
      };
    case "LOADED_ON_SHIP":
      if (!state) return state;
      return { ...state, status: "on_ship", vessel: event.payload.vessel, version: event.version };
    case "TEMPERATURE_SPIKE":
      if (!state) return state;
      return {
        ...state,
        lastTemperature: event.payload.temperature,
        temperatureLog: [...state.temperatureLog, { temperature: event.payload.temperature, at: event.timestamp }],
        version: event.version,
      };
    case "ARRIVED_AT_PORT":
      if (!state) return state;
      return { ...state, status: "arrived", port: event.payload.port, version: event.version };
    case "LOCATION_UPDATED":
      if (!state) return state;
      return { ...state, location: { lat: event.payload.lat, lng: event.payload.lng }, version: event.version };
    default:
      return state;
  }
}

export function foldUpTo(events, index) {
  return events.slice(0, index + 1).reduce(applyEvent, null);
}