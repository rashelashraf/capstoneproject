import React from "react";
import { BrowserRouter as Router, Routes, Route, NavLink } from "react-router-dom";
import UploadPage from "./pages/UploadPage";
import ResultsPage from "./pages/ResultsPage";
import HistoryPage from "./pages/HistoryPage";
import DashboardPage from "./pages/DashboardPage";

function App() {
  return (
    <Router>
      <div className="app-container">
        <div className="grid-bg" />

        {/* Navigation */}
        <header className="app-header">
          <NavLink to="/" className="logo-group" style={{ textDecoration: "none" }}>
            <div className="logo-icon">🛡️</div>
            <div>
              <div className="logo-text">Sentinel</div>
              <div className="logo-sub">Log Triage Assistant</div>
            </div>
          </NavLink>

          <nav className="nav-links">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              Upload
            </NavLink>
            <NavLink to="/history" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              History
            </NavLink>
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              Dashboard
            </NavLink>
          </nav>
        </header>

        {/* Pages */}
        <main className="page-container" style={{ paddingTop: 28, paddingBottom: 60 }}>
          <Routes>
            <Route path="/" element={<UploadPage />} />
            <Route path="/results/:id" element={<ResultsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
