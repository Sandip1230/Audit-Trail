import { useState } from "react";
import LandingPage from "./pages/LandingPage";
import ShipmentDashboard from "./pages/ShipmentDashboard";

function App() {
  const [entered, setEntered] = useState(false);

  if (!entered) {
    return <LandingPage onEnter={() => setEntered(true)} />;
  }
  return <ShipmentDashboard onExit={() => setEntered(false)} />;
}

export default App;
