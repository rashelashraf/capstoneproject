import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getDashboardStats } from "../utils/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const SEV_COLORS = {
  Critical: "#ff1744", High: "#ff6d00", Medium: "#ffd600", Low: "#00e676", Info: "#40c4ff",
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await getDashboardStats();
        setStats(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="text-center" style={{ padding: 80, color: "var(--text-muted)" }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>Loading dashboard...
      </div>
    );
  }

  const agg = stats?.aggregate || {};
  const recent = stats?.recent || [];

  const sevData = [
    { name: "Critical", value: agg.totalCritical || 0 },
    { name: "High", value: agg.totalHigh || 0 },
    { name: "Medium", value: agg.totalMedium || 0 },
    { name: "Low", value: agg.totalLow || 0 },
    { name: "Info", value: agg.totalInfo || 0 },
  ];

  const statCards = [
    { label: "Total Analyses", value: agg.totalAnalyses || 0, color: "var(--text-primary)" },
    { label: "Total Incidents", value: agg.totalIncidents || 0, color: "var(--accent)" },
    { label: "Escalations", value: agg.totalEscalations || 0, color: "var(--critical)" },
    { label: "Avg Confidence", value: `${Math.round((agg.avgConfidence || 0) * 100)}%`, color: "var(--info)" },
    { label: "Avg Processing", value: `${Math.round(agg.avgProcessingTime || 0)}ms`, color: "var(--medium)" },
  ];

  return (
    <div className="animate-fade-in">
      <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text-primary)", fontFamily: "var(--font-mono)", letterSpacing: 1, marginBottom: 24 }}>
        Dashboard
      </h1>

      {/* Stat Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 28 }}>
        {statCards.map((s) => (
          <div key={s.label} className="card text-center" style={{ padding: "18px 12px" }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: 1.5, textTransform: "uppercase", color: "var(--text-muted)", marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="card mb-6" style={{ padding: 20 }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: 1.5, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 12 }}>
          All-Time Severity Distribution
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={sevData}>
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6b7d8e" }} />
            <YAxis tick={{ fontSize: 11, fill: "#4a6670" }} allowDecimals={false} />
            <Tooltip contentStyle={{ background: "#0c1018", border: "1px solid rgba(255,255,255,.1)", borderRadius: 6, fontFamily: "var(--font-mono)", fontSize: 12 }} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {sevData.map((entry) => (
                <rect key={entry.name} fill={SEV_COLORS[entry.name] || "#666"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Analyses */}
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: 1.5, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 12 }}>
        Recent Analyses
      </div>
      {recent.length === 0 ? (
        <div className="card text-center" style={{ padding: 40, color: "var(--text-muted)" }}>
          No analyses yet.
        </div>
      ) : (
        recent.map((a) => (
          <div
            key={a._id}
            className="card"
            style={{ marginBottom: 8, padding: "12px 18px", cursor: "pointer" }}
            onClick={() => navigate(`/results/${a._id}`)}
          >
            <div className="flex items-center justify-between">
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text-primary)" }}>
                📎 {a.filename}
              </span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)" }}>
                {a.summary?.total_incidents || 0} incidents · {new Date(a.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
