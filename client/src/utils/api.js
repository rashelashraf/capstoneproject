import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000, // 2min for LLM calls
});

// ── Analysis Endpoints ──────────────────────
export async function submitAnalysis(formData) {
  const res = await api.post("/analysis", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

export async function submitAnalysisText(logText, filename) {
  const res = await api.post("/analysis", { logText, filename });
  return res.data;
}

export async function getAnalysis(id) {
  const res = await api.get(`/analysis/${id}`);
  return res.data;
}

export async function listAnalyses() {
  const res = await api.get("/analysis");
  return res.data;
}

export async function deleteAnalysis(id) {
  const res = await api.delete(`/analysis/${id}`);
  return res.data;
}

export function getReportURL(id, download = false) {
  return `${API_BASE}/analysis/${id}/report${download ? "?download=true" : ""}`;
}

export async function getDashboardStats() {
  const res = await api.get("/dashboard/stats");
  return res.data;
}

// ── Polling helper ──────────────────────────
export function pollAnalysis(id, onUpdate, intervalMs = 2000) {
  const timer = setInterval(async () => {
    try {
      const data = await getAnalysis(id);
      onUpdate(data);
      if (data.status === "completed" || data.status === "failed") {
        clearInterval(timer);
      }
    } catch (err) {
      console.error("Poll error:", err);
      clearInterval(timer);
      onUpdate({ status: "failed", error_message: err.message });
    }
  }, intervalMs);
  return () => clearInterval(timer);
}

export default api;
