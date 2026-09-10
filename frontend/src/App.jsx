import { NavLink, Route, Routes } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import RtoSummary from "./pages/RtoSummary.jsx";
import NdrTracker from "./pages/NdrTracker.jsx";
import ReturnsAnalysis from "./pages/ReturnsAnalysis.jsx";
import CancellationAudit from "./pages/CancellationAudit.jsx";
import PowerUsers from "./pages/PowerUsers.jsx";
import AbandonedCheckouts from "./pages/AbandonedCheckouts.jsx";
import Settings from "./pages/Settings.jsx";

const NAV = [
  { to: "/rto", label: "RTO Summary", key: "1" },
  { to: "/ndr", label: "NDR Tracker", key: "2" },
  { to: "/returns", label: "Returns", key: "3" },
  { to: "/cancellations", label: "Cancellations", key: "4" },
  { to: "/power-users", label: "Power Users", key: "5" },
  { to: "/abandoned", label: "Abandoned Carts", key: "6" },
  { to: "/settings", label: "Settings", key: "s" },
];

export default function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-brand">
          <span className="brand-mark">OP</span>
          <div>
            <div className="brand-name">CRM Ops Automation Suite</div>
            <div className="brand-tag">stateless · config-driven</div>
          </div>
        </div>
      </header>

      <nav className="app-nav">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
            <span className="nav-num">{n.key}</span>
            {n.label}
          </NavLink>
        ))}
      </nav>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<RtoSummary />} />
          <Route path="/rto" element={<RtoSummary />} />
          <Route path="/ndr" element={<NdrTracker />} />
          <Route path="/returns" element={<ReturnsAnalysis />} />
          <Route path="/cancellations" element={<CancellationAudit />} />
          <Route path="/power-users" element={<PowerUsers />} />
          <Route path="/abandoned" element={<AbandonedCheckouts />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
      <Analytics />
    </div>
  );
}