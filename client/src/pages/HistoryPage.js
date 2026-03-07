import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { listAnalyses, deleteAnalysis } from "../utils/api";

const SEV_COLORS = {
  critical: "#ff1744", high: "#ff6d00", medium: "#ffd600", low: "#00e676", info: "#40c4ff",
};

export default function HistoryPage() {
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await listAnalyses();
      setAnalyses(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this analysis?")) return;
    try {
      await deleteAnalysis(id);
      setAnalyses((prev) => prev.filter((a) => a._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="text-center" style={{ padding: 80, color: "var(--text-muted)" }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
        Loading history...
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text-primary)", fontFamily: "var(--font-mono)", letterSpacing: 1 }}>
          Analysis History
        </h1>
        <button className="btn btn-primary btn-sm" onClick={() => navigate("/")}>
          + New Analysis
        </button>
      </div>

      {analyses.length === 0 ? (
        <div className="card text-center" style={{ padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.3 }}>📋</div>
          <div style={{ color: "var(--text-muted)", fontSize: 14 }}>No analyses yet. Upload your first log file to get started.</div>
        </div>
      ) : (
        analyses.map((a, idx) => {
          const sc = a.summary?.severity_counts || {};
          return (
            <div
              key={a._id}
              className="card animate-fade-in"
              style={{ marginBottom: 10, cursor: "pointer", padding: "16px 20px", animationDelay: `${idx * 50}ms` }}
              onClick={() => navigate(`/results/${a._id}`)}
            >
              <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                <div className="flex items-center gap-3">
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600, color: "var(--text-primary)",
                  }}>
                    📎 {a.filename}
                  </span>
                  <span className={`badge badge-${a.status === "completed" ? "low" : a.status === "failed" ? "critical" : "medium"}`}>
                    {a.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)" }}>
                    {new Date(a.createdAt).toLocaleString()}
                  </span>
                  <button
                    className="btn btn-danger btn-sm"
                    style={{ padding: "4px 10px", fontSize: 10 }}
                    onClick={(e) => handleDelete(a._id, e)}
                  >
                    ✕
                  </button>
                </div>
              </div>

              {a.status === "completed" && (
                <div className="flex items-center gap-4" style={{ fontSize: 12, fontFamily: "var(--font-mono)" }}>
                  <span style={{ color: "var(--text-secondary)" }}>
                    {a.summary?.total_incidents || 0} incidents
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>|</span>
                  {Object.entries(sc).filter(([, v]) => v > 0).map(([sev, count]) => (
                    <span key={sev} style={{ color: SEV_COLORS[sev] || "#888" }}>
                      {count} {sev}
                    </span>
                  ))}
                  {(a.summary?.escalation_count || 0) > 0 && (
                    <>
                      <span style={{ color: "var(--text-muted)" }}>|</span>
                      <span style={{ color: "var(--critical)" }}>🚨 {a.summary.escalation_count} escalation(s)</span>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
