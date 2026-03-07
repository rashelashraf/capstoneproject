import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getAnalysis, pollAnalysis, getReportURL } from "../utils/api";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

const SEV = {
  critical: { color: "#ff1744", bg: "rgba(255,23,68,.12)", border: "rgba(255,23,68,.3)", icon: "🔴" },
  high:     { color: "#ff6d00", bg: "rgba(255,109,0,.12)", border: "rgba(255,109,0,.3)", icon: "🟠" },
  medium:   { color: "#ffd600", bg: "rgba(255,214,0,.10)", border: "rgba(255,214,0,.25)", icon: "🟡" },
  low:      { color: "#00e676", bg: "rgba(0,230,118,.10)", border: "rgba(0,230,118,.25)", icon: "🟢" },
  info:     { color: "#40c4ff", bg: "rgba(64,196,255,.08)", border: "rgba(64,196,255,.2)", icon: "🔵" },
};

const SCAN_LINES = [
  "Parsing log entries...", "Correlating event sequences...", "Extracting IOCs...",
  "Classifying attack patterns...", "Mapping to MITRE ATT&CK...", "Computing confidence scores...",
  "Identifying lateral movement chains...", "Checking threat intelligence...",
  "Building incident timeline...", "Flagging escalation requirements...",
];

export default function ResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanIdx, setScanIdx] = useState(0);
  const [selectedInc, setSelectedInc] = useState(null);
  const [filter, setFilter] = useState("all");
  const [escOnly, setEscOnly] = useState(false);

  // Initial fetch + poll
  useEffect(() => {
    let stopPoll;
    (async () => {
      try {
        const data = await getAnalysis(id);
        setAnalysis(data);
        setLoading(false);

        if (data.status === "analyzing" || data.status === "pending") {
          stopPoll = pollAnalysis(id, (updated) => {
            setAnalysis(updated);
            if (updated.status === "completed" || updated.status === "failed") {
              setLoading(false);
            }
          });
        }
      } catch (err) {
        setLoading(false);
        setAnalysis({ status: "failed", error_message: "Could not load analysis." });
      }
    })();
    return () => stopPoll && stopPoll();
  }, [id]);

  // Animated scan lines
  useEffect(() => {
    if (analysis?.status !== "analyzing") return;
    const t = setInterval(() => setScanIdx((i) => Math.min(i + 1, SCAN_LINES.length)), 900);
    return () => clearInterval(t);
  }, [analysis?.status]);

  // ─── ANALYZING STATE ──
  if (loading || analysis?.status === "analyzing" || analysis?.status === "pending") {
    return (
      <div style={{ maxWidth: 600, margin: "80px auto", textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
        <h2 style={{ color: "var(--text-secondary)", fontSize: 18, fontWeight: 600, marginBottom: 6 }}>
          Analyzing Security Logs
        </h2>
        <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 24 }}>
          Claude is triaging your log entries...
        </p>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${Math.min(scanIdx * 10, 95)}%` }} />
        </div>
        <div style={{ marginTop: 24, textAlign: "left", padding: 16, background: "rgba(0,0,0,.3)", borderRadius: 8, minHeight: 160 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", letterSpacing: 1.5, marginBottom: 8 }}>SCAN LOG</div>
          {SCAN_LINES.slice(0, scanIdx).map((line, i) => (
            <div key={i} className="animate-fade-in" style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "#3a6050", padding: "2px 0" }}>
              <span style={{ color: "var(--accent)", marginRight: 8 }}>✓</span>{line}
            </div>
          ))}
          {scanIdx < SCAN_LINES.length && <span style={{ color: "var(--accent)" }} className="pulse">▌</span>}
        </div>
      </div>
    );
  }

  // ─── FAILED STATE ──
  if (analysis?.status === "failed") {
    return (
      <div style={{ maxWidth: 600, margin: "80px auto", textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>❌</div>
        <h2 style={{ color: "var(--critical)", fontSize: 18, marginBottom: 10 }}>Analysis Failed</h2>
        <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 20 }}>{analysis.error_message}</p>
        <button className="btn btn-primary" onClick={() => navigate("/")}>Try Again</button>
      </div>
    );
  }

  // ─── COMPLETED STATE ──
  const incidents = analysis.incidents || [];
  const summary = analysis.summary || {};
  const sc = summary.severity_counts || {};

  const filtered = incidents.filter((i) => {
    if (escOnly && !i.escalation_required) return false;
    if (filter !== "all" && i.severity !== filter) return false;
    return true;
  });

  // Chart data
  const pieData = Object.entries(sc)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: k.charAt(0).toUpperCase() + k.slice(1), value: v, color: SEV[k]?.color || "#666" }));

  const barData = {};
  incidents.forEach((i) => { barData[i.attack_type] = (barData[i.attack_type] || 0) + 1; });
  const barChartData = Object.entries(barData).map(([k, v]) => ({ name: k, count: v })).sort((a, b) => b.count - a.count);

  return (
    <div className="animate-fade-in">
      {/* Severity Grid */}
      <div className="severity-grid">
        {["critical", "high", "medium", "low", "info"].map((s) => (
          <div key={s} className="severity-card" style={{ background: SEV[s].bg, border: `1px solid ${SEV[s].border}` }}>
            <div className="count" style={{ color: SEV[s].color }}>{sc[s] || 0}</div>
            <div className="label" style={{ color: SEV[s].color }}>{s}</div>
          </div>
        ))}
        <div className="severity-card" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <div className="count" style={{ color: "var(--text-primary)" }}>{summary.total_incidents || incidents.length}</div>
          <div className="label">Total</div>
        </div>
      </div>

      {/* Escalation Banner */}
      {(summary.escalation_count || 0) > 0 && (
        <div className="card mb-4 animate-fade-in" style={{ borderColor: "rgba(255,23,68,.2)", background: "rgba(255,23,68,.04)", display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 12, height: 12, borderRadius: "50%", background: "var(--critical)", boxShadow: "0 0 12px rgba(255,23,68,.6)" }} className="pulse" />
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--critical)" }}>
              {summary.escalation_count} Incident{summary.escalation_count > 1 ? "s" : ""} Require Escalation
            </div>
            <div style={{ fontSize: 12, color: "#ff6b6b", marginTop: 2 }}>
              Flagged for immediate SOC review — avg confidence: {Math.round((summary.avg_confidence || 0) * 100)}%
            </div>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="two-col mb-6">
        <div className="card" style={{ padding: "16px 12px" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: 1.5, color: "var(--text-muted)", marginBottom: 8, textTransform: "uppercase" }}>
            Severity Distribution
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="value" paddingAngle={2} stroke="none">
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#0c1018", border: "1px solid rgba(255,255,255,.1)", borderRadius: 6, fontFamily: "var(--font-mono)", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontFamily: "var(--font-mono)", fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="card" style={{ padding: "16px 12px" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: 1.5, color: "var(--text-muted)", marginBottom: 8, textTransform: "uppercase" }}>
            Attack Types
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={barChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
              <XAxis type="number" tick={{ fontSize: 11, fill: "#4a6670" }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#6b7d8e" }} width={120} />
              <Tooltip contentStyle={{ background: "#0c1018", border: "1px solid rgba(255,255,255,.1)", borderRadius: 6, fontFamily: "var(--font-mono)", fontSize: 12 }} />
              <Bar dataKey="count" fill="#00e676" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 mb-4" style={{ flexWrap: "wrap" }}>
        {["all", "critical", "high", "medium", "low", "info"].map((f) => (
          <button
            key={f}
            className={`btn btn-sm ${filter === f ? "" : "btn-secondary"}`}
            style={filter === f ? { background: "var(--accent-dim)", color: "var(--accent)", border: "1px solid var(--accent-border)" } : {}}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "All" : `${SEV[f]?.icon || ""} ${f.charAt(0).toUpperCase() + f.slice(1)}`}
          </button>
        ))}
        <button
          className={`btn btn-sm ${escOnly ? "btn-danger" : "btn-secondary"}`}
          onClick={() => setEscOnly(!escOnly)}
        >
          🚨 Escalation
        </button>
        <div style={{ flex: 1 }} />
        <a href={getReportURL(id, true)} className="btn btn-primary btn-sm" style={{ textDecoration: "none" }} download>
          📄 Download Report
        </a>
        <a href={getReportURL(id)} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ textDecoration: "none" }}>
          View Report
        </a>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate("/")}>↩ New</button>
      </div>

      {/* Incident List + Detail */}
      <div className="two-col">
        {/* List */}
        <div>
          {filtered.map((inc, idx) => {
            const s = SEV[inc.severity] || SEV.info;
            const isSel = selectedInc?.incident_id === inc.incident_id;
            return (
              <div
                key={idx}
                className="card animate-fade-in"
                style={{
                  marginBottom: 10, cursor: "pointer", padding: "14px 18px",
                  borderColor: isSel ? s.border : undefined,
                  background: isSel ? s.bg : undefined,
                  animationDelay: `${idx * 40}ms`,
                }}
                onClick={() => setSelectedInc(inc)}
              >
                <div className="flex items-center gap-2" style={{ marginBottom: 6, flexWrap: "wrap" }}>
                  <span className={`badge badge-${inc.severity}`}>{inc.severity}</span>
                  <span className="badge badge-ghost">{inc.attack_type}</span>
                  {inc.escalation_required && <span style={{ fontSize: 11, color: "var(--critical)" }}>🚨</span>}
                  <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>{inc.incident_id}</span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", marginBottom: 4 }}>{inc.title}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.6 }}>{inc.description?.substring(0, 150)}{inc.description?.length > 150 ? "..." : ""}</div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="card text-center" style={{ padding: 40, color: "var(--text-muted)" }}>No incidents match filters.</div>
          )}
        </div>

        {/* Detail Panel */}
        <div>
          {selectedInc ? <IncidentDetail inc={selectedInc} /> : (
            <div className="card text-center" style={{ padding: "60px 20px" }}>
              <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.3 }}>🔎</div>
              <div style={{ color: "var(--text-muted)", fontSize: 13 }}>Select an incident to view details</div>
            </div>
          )}
        </div>
      </div>

      {/* LLM Metadata */}
      <div className="card mt-6" style={{ padding: "14px 20px" }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: 1.5, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 8 }}>
          LLM Pipeline Metadata
        </div>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap", fontSize: 12, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
          <span><strong style={{ color: "var(--text-secondary)" }}>Model:</strong> {analysis.llm_model}</span>
          <span><strong style={{ color: "var(--text-secondary)" }}>Input Tokens:</strong> {analysis.llm_request_tokens?.toLocaleString()}</span>
          <span><strong style={{ color: "var(--text-secondary)" }}>Output Tokens:</strong> {analysis.llm_response_tokens?.toLocaleString()}</span>
          <span><strong style={{ color: "var(--text-secondary)" }}>Processing:</strong> {analysis.processing_time_ms?.toLocaleString()}ms</span>
          <span><strong style={{ color: "var(--text-secondary)" }}>Log Lines:</strong> {analysis.log_entry_count}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Incident Detail Component ──────────────
function IncidentDetail({ inc }) {
  const s = SEV[inc.severity] || SEV.info;
  const confPct = Math.round((inc.confidence || 0) * 100);

  return (
    <div className="card animate-fade-in" style={{ padding: 24 }}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className={`badge badge-${inc.severity}`} style={{ fontSize: 11, padding: "3px 12px" }}>{inc.severity}</span>
          {inc.mitre_attack && <span className="badge badge-info">{inc.mitre_attack}</span>}
        </div>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-muted)" }}>{inc.incident_id}</span>
      </div>

      <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)", marginBottom: 6 }}>{inc.title}</h3>
      <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.7, marginBottom: 20 }}>{inc.description}</p>

      {/* Confidence */}
      <DetailSection label="Confidence">
        <div className="flex items-center gap-2">
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 600, color: confPct >= 80 ? "var(--low)" : confPct >= 50 ? "var(--medium)" : "var(--critical)" }}>
            {confPct}%
          </span>
          <div style={{ width: 120, height: 6, background: "var(--border)", borderRadius: 3, overflow: "hidden" }}>
            <div style={{ width: `${confPct}%`, height: "100%", borderRadius: 3, background: confPct >= 80 ? "var(--low)" : confPct >= 50 ? "var(--medium)" : "var(--critical)" }} />
          </div>
        </div>
      </DetailSection>

      {/* Timeline */}
      <DetailSection label="Timeline">
        <span style={{ fontSize: 13, color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>{inc.timeline || "N/A"}</span>
      </DetailSection>

      {/* Affected Assets */}
      <DetailSection label="Affected Assets">
        <div className="flex gap-2" style={{ flexWrap: "wrap" }}>
          {(inc.affected_assets || []).map((a, i) => (
            <code key={i} style={{ background: "rgba(255,255,255,.04)", border: "1px solid var(--border)", borderRadius: 4, padding: "2px 10px", fontSize: 12, color: "var(--text-secondary)" }}>{a}</code>
          ))}
        </div>
      </DetailSection>

      {/* IOCs */}
      <DetailSection label="Indicators of Compromise">
        <div className="flex gap-2" style={{ flexWrap: "wrap" }}>
          {(inc.ioc_list || []).map((ioc, i) => (
            <code key={i} style={{ background: "rgba(255,109,0,.06)", border: "1px solid rgba(255,109,0,.15)", borderRadius: 4, padding: "2px 10px", fontSize: 12, color: "#ffab40" }}>{ioc}</code>
          ))}
        </div>
      </DetailSection>

      {/* Actions */}
      <DetailSection label="Recommended Actions">
        {(inc.recommended_actions || []).map((a, i) => (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13, color: "var(--text-secondary)", marginBottom: 6, lineHeight: 1.5 }}>
            <span style={{ color: "var(--accent)", flexShrink: 0 }}>▸</span>
            <span>{a}</span>
          </div>
        ))}
      </DetailSection>

      {/* Escalation */}
      {inc.escalation_required && (
        <div style={{ marginTop: 16, padding: "12px 16px", background: "rgba(255,23,68,.05)", border: "1px solid rgba(255,23,68,.2)", borderRadius: 8 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: "var(--critical)" }}>🚨 ESCALATION REQUIRED</div>
          <div style={{ fontSize: 11, color: "#ff6b6b", marginTop: 4 }}>Flagged for immediate escalation to the SOC team.</div>
        </div>
      )}
    </div>
  );
}

function DetailSection({ label, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: 1.5, textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 6 }}>{label}</div>
      {children}
    </div>
  );
}
