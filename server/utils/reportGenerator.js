/**
 * Generate a styled HTML triage report from an analysis document
 */
function generateHTMLReport(analysis) {
  const { incidents, summary, filename, createdAt, llm_model, processing_time_ms } = analysis;
  const timestamp = new Date(createdAt || Date.now()).toISOString();
  const sc = summary?.severity_counts || {};

  const severityColor = {
    critical: { color: "#ff1744", bg: "rgba(255,23,68,.12)", border: "rgba(255,23,68,.3)" },
    high: { color: "#ff6d00", bg: "rgba(255,109,0,.12)", border: "rgba(255,109,0,.3)" },
    medium: { color: "#ffd600", bg: "rgba(255,214,0,.10)", border: "rgba(255,214,0,.25)" },
    low: { color: "#00e676", bg: "rgba(0,230,118,.10)", border: "rgba(0,230,118,.25)" },
    info: { color: "#40c4ff", bg: "rgba(64,196,255,.08)", border: "rgba(64,196,255,.2)" },
  };

  const incidentCards = incidents
    .map((inc) => {
      const s = severityColor[inc.severity] || severityColor.info;
      const confPct = Math.round((inc.confidence || 0) * 100);
      return `
      <div class="incident" style="border-left:4px solid ${s.color}">
        <div class="inc-header">
          <span class="badge" style="background:${s.bg};color:${s.color};border:1px solid ${s.border}">${inc.severity.toUpperCase()}</span>
          <span class="badge ghost">${inc.attack_type}</span>
          ${inc.mitre_attack ? `<span class="badge mitre">${inc.mitre_attack}</span>` : ""}
          <span class="badge ghost">Confidence: ${confPct}%</span>
          ${inc.escalation_required ? '<span class="badge escalation">🚨 ESCALATE</span>' : ""}
          <span class="inc-id">${inc.incident_id}</span>
        </div>
        <h3>${inc.title}</h3>
        <p class="desc">${inc.description}</p>
        <div class="meta">
          <span><strong>Timeline:</strong> ${inc.timeline || "N/A"}</span>
          <span><strong>Affected:</strong> ${(inc.affected_assets || []).join(", ") || "N/A"}</span>
        </div>
        <div class="ioc-box">
          <strong>Indicators of Compromise:</strong><br/>
          ${(inc.ioc_list || []).map((ioc) => `<code>${ioc}</code>`).join(" ")}
        </div>
        <div class="actions">
          <strong>Recommended Actions:</strong>
          <ol>${(inc.recommended_actions || []).map((a) => `<li>${a}</li>`).join("")}</ol>
        </div>
      </div>`;
    })
    .join("\n");

  const escalationSection =
    (summary?.escalation_count || 0) > 0
      ? `<div class="escalation-banner">
          <h2>⚠️ ESCALATION REQUIRED — ${summary.escalation_count} Incident(s)</h2>
          <p>The following incidents require immediate SOC team review:</p>
          ${incidents
            .filter((i) => i.escalation_required)
            .map(
              (i) =>
                `<div class="esc-item"><strong>${i.incident_id}: ${i.title}</strong> — ${i.attack_type} (${Math.round(i.confidence * 100)}% confidence)</div>`
            )
            .join("")}
        </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Security Incident Triage Report — ${timestamp}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap');
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'IBM Plex Sans',system-ui,sans-serif;background:#0a0e14;color:#c5cdd9;padding:40px 48px;line-height:1.65;max-width:1100px;margin:0 auto}
  code{font-family:'IBM Plex Mono',monospace;font-size:13px}
  .header{border-bottom:2px solid #00e676;padding-bottom:20px;margin-bottom:32px;display:flex;justify-content:space-between;align-items:flex-end}
  .header h1{color:#00e676;font-size:26px;letter-spacing:1px;font-family:'IBM Plex Mono',monospace}
  .header-meta{text-align:right;font-size:12px;color:#4a6670;line-height:1.8}
  .summary-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-bottom:28px}
  .scard{padding:16px;border-radius:8px;text-align:center}
  .scard .count{font-size:30px;font-weight:700;font-family:'IBM Plex Mono',monospace}
  .scard .label{font-size:10px;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;opacity:.8}
  .escalation-banner{background:rgba(255,23,68,.06);border:1px solid rgba(255,23,68,.2);border-radius:10px;padding:20px 24px;margin-bottom:28px}
  .escalation-banner h2{color:#ff1744;font-size:17px;margin-bottom:8px}
  .escalation-banner p{font-size:13px;color:#ff6b6b;margin-bottom:10px}
  .esc-item{padding:6px 12px;background:rgba(255,23,68,.04);border-radius:4px;margin-top:6px;font-size:13px;color:#e8a0a0}
  .section-title{font-size:18px;color:#e2e8f0;margin-bottom:16px;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,.06)}
  .incident{background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:20px 24px;margin-bottom:14px}
  .inc-header{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}
  .inc-id{margin-left:auto;font-size:11px;color:#3a5060;font-family:'IBM Plex Mono',monospace}
  .badge{display:inline-block;padding:2px 10px;border-radius:4px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;font-family:'IBM Plex Mono',monospace}
  .badge.ghost{background:rgba(255,255,255,.04);color:#6b7d8e;border:1px solid rgba(255,255,255,.08)}
  .badge.mitre{background:rgba(64,196,255,.08);color:#40c4ff;border:1px solid rgba(64,196,255,.2)}
  .badge.escalation{background:rgba(255,23,68,.1);color:#ff1744;border:1px solid rgba(255,23,68,.25)}
  h3{font-size:15px;color:#d8e2ec;margin-bottom:6px}
  .desc{font-size:13px;color:#7a8e9e;margin-bottom:10px}
  .meta{font-size:12px;color:#4a6670;margin-bottom:10px;display:flex;gap:24px;flex-wrap:wrap}
  .ioc-box{background:rgba(255,255,255,.03);border-radius:6px;padding:10px 14px;margin-bottom:10px;font-size:13px;color:#8a9bb0}
  .ioc-box code{display:inline-block;background:rgba(255,109,0,.08);border:1px solid rgba(255,109,0,.15);border-radius:3px;padding:1px 8px;margin:3px 4px 3px 0;color:#ffab40}
  .actions{font-size:13px;color:#8a9bb0}
  .actions ol{margin-left:20px;margin-top:4px}
  .actions li{margin-bottom:3px}
  .footer{margin-top:40px;padding-top:20px;border-top:1px solid rgba(255,255,255,.06);text-align:center;font-size:11px;color:#2a3a48}
  @media print{body{background:#fff;color:#222;padding:20px}.header h1{color:#1a7a4a}.incident{border:1px solid #ddd}.scard{border:1px solid #ddd}}
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>🛡️ SECURITY INCIDENT TRIAGE REPORT</h1>
    </div>
    <div class="header-meta">
      <div><strong>Generated:</strong> ${timestamp}</div>
      <div><strong>Source:</strong> ${filename || "Manual Input"}</div>
      <div><strong>Model:</strong> ${llm_model || "Claude"} · ${processing_time_ms || 0}ms</div>
      <div><strong>Total Incidents:</strong> ${summary?.total_incidents || incidents.length}</div>
    </div>
  </div>

  <div class="summary-grid">
    <div class="scard" style="background:${severityColor.critical.bg};border:1px solid ${severityColor.critical.border}">
      <div class="count" style="color:${severityColor.critical.color}">${sc.critical || 0}</div>
      <div class="label" style="color:${severityColor.critical.color}">Critical</div>
    </div>
    <div class="scard" style="background:${severityColor.high.bg};border:1px solid ${severityColor.high.border}">
      <div class="count" style="color:${severityColor.high.color}">${sc.high || 0}</div>
      <div class="label" style="color:${severityColor.high.color}">High</div>
    </div>
    <div class="scard" style="background:${severityColor.medium.bg};border:1px solid ${severityColor.medium.border}">
      <div class="count" style="color:${severityColor.medium.color}">${sc.medium || 0}</div>
      <div class="label" style="color:${severityColor.medium.color}">Medium</div>
    </div>
    <div class="scard" style="background:${severityColor.low.bg};border:1px solid ${severityColor.low.border}">
      <div class="count" style="color:${severityColor.low.color}">${sc.low || 0}</div>
      <div class="label" style="color:${severityColor.low.color}">Low</div>
    </div>
    <div class="scard" style="background:${severityColor.info.bg};border:1px solid ${severityColor.info.border}">
      <div class="count" style="color:${severityColor.info.color}">${sc.info || 0}</div>
      <div class="label" style="color:${severityColor.info.color}">Info</div>
    </div>
    <div class="scard" style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08)">
      <div class="count" style="color:#e2e8f0">${summary?.total_incidents || incidents.length}</div>
      <div class="label">Total</div>
    </div>
  </div>

  ${escalationSection}

  <div class="section-title">Incident Details</div>
  ${incidentCards}

  <div class="footer">
    Report generated by Sentinel Triage Assistant · Powered by Claude AI · Classification: CONFIDENTIAL
  </div>
</body>
</html>`;
}

module.exports = { generateHTMLReport };
