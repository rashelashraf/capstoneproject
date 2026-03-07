import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDropzone } from "react-dropzone";
import { submitAnalysis, submitAnalysisText } from "../utils/api";

export default function UploadPage() {
  const navigate = useNavigate();
  const [logText, setLogText] = useState("");
  const [fileName, setFileName] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onDrop = useCallback((acceptedFiles) => {
    const f = acceptedFiles[0];
    if (!f) return;
    setFile(f);
    setFileName(f.name);
    const reader = new FileReader();
    reader.onload = (e) => setLogText(e.target.result);
    reader.readAsText(f);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "text/plain": [".txt", ".log"],
      "application/json": [".json"],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const handleSubmit = async () => {
    if (!logText.trim()) {
      setError("Please upload a file or paste log data.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      let result;
      if (file) {
        const formData = new FormData();
        formData.append("logFile", file);
        result = await submitAnalysis(formData);
      } else {
        result = await submitAnalysisText(logText, fileName || "pasted_input");
      }
      navigate(`/results/${result.analysisId}`);
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Failed to submit analysis.");
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      {/* Pipeline Indicator */}
      <div className="card mb-6" style={{ padding: "14px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--text-muted)", flexWrap: "wrap", fontFamily: "var(--font-mono)" }}>
          <span style={{ color: "var(--accent)", fontWeight: 600 }}>① Upload CSV/Log</span>
          <span style={{ opacity: 0.3 }}>→</span>
          <span>② LLM Analysis</span>
          <span style={{ opacity: 0.3 }}>→</span>
          <span>③ JSON Parsing</span>
          <span style={{ opacity: 0.3 }}>→</span>
          <span>④ Processing</span>
          <span style={{ opacity: 0.3 }}>→</span>
          <span>⑤ Triage Report</span>
        </div>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`dropzone ${isDragActive ? "active" : ""}`}
        style={fileName ? { borderColor: "var(--accent)", background: "rgba(0,230,118,.05)" } : {}}
      >
        <input {...getInputProps()} />
        <div className="dropzone-icon">📂</div>
        <div className="dropzone-title">
          {isDragActive ? "Drop it here..." : "Drag & drop a CSV or log file"}
        </div>
        <div className="dropzone-sub">Supports .csv, .log, .txt, .json — max 10MB</div>
        {fileName && (
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            background: "var(--accent-dim)", border: "1px solid var(--accent-border)",
            borderRadius: 6, padding: "6px 14px", marginTop: 14,
            fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--accent)",
          }}>
            📎 {fileName}
          </div>
        )}
      </div>

      {/* Divider */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "24px 0", color: "var(--text-muted)", fontSize: 12, letterSpacing: 2, fontFamily: "var(--font-mono)" }}>
        <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
        <span>OR PASTE LOGS</span>
        <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
      </div>

      {/* Textarea */}
      <textarea
        className="log-textarea"
        placeholder={"timestamp,source_ip,destination_ip,port,protocol,event_type,message\n2025-02-11T01:12:33Z,192.168.1.105,10.0.0.2,443,TCP,LOGIN_FAILURE,Failed login attempt for user 'admin'..."}
        value={logText}
        onChange={(e) => { setLogText(e.target.value); if (!file) setFileName(""); }}
      />

      {/* Error */}
      {error && (
        <div className="animate-fade-in" style={{
          background: "rgba(255,23,68,.06)", border: "1px solid rgba(255,23,68,.2)",
          borderRadius: "var(--radius-sm)", padding: "12px 16px", color: "#ff6b6b",
          fontSize: 13, marginTop: 14, fontFamily: "var(--font-mono)",
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
        <button
          className="btn btn-primary"
          style={{ flex: 1 }}
          onClick={handleSubmit}
          disabled={loading || !logText.trim()}
        >
          {loading ? (
            <>
              <span style={{ display: "inline-block", width: 14, height: 14, border: "2px solid rgba(0,0,0,.2)", borderTopColor: "#080b10", borderRadius: "50%", animation: "spin 0.6s linear infinite" }} />
              Submitting...
            </>
          ) : (
            <>⚡ Analyze Logs</>
          )}
        </button>
        {logText && (
          <button className="btn btn-secondary" onClick={() => { setLogText(""); setFileName(""); setFile(null); setError(""); }}>
            Clear
          </button>
        )}
      </div>

      {/* Info */}
      <div className="card mt-6" style={{ padding: "16px 20px", fontSize: 13, color: "var(--text-muted)", lineHeight: 1.8 }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 8, color: "var(--text-muted)" }}>
          How It Works
        </div>
        <p>
          Upload security logs (CSV, syslog, etc.) and Sentinel sends them to <strong style={{ color: "var(--text-secondary)" }}>Claude AI</strong> for
          analysis. The LLM returns structured JSON with incident classifications, severity ratings, IOCs, MITRE ATT&CK mappings,
          and recommended actions. The backend processes this JSON to compute severity counts, flag escalations, and generate
          a downloadable HTML triage report.
        </p>
      </div>
    </div>
  );
}
