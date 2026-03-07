const mongoose = require("mongoose");

const IncidentSchema = new mongoose.Schema({
  incident_id: { type: String, required: true },
  title: { type: String, required: true },
  severity: {
    type: String,
    enum: ["critical", "high", "medium", "low", "info"],
    required: true,
  },
  attack_type: { type: String, required: true },
  description: { type: String, default: "" },
  ioc_list: [{ type: String }],
  affected_assets: [{ type: String }],
  timeline: { type: String, default: "" },
  recommended_actions: [{ type: String }],
  confidence: { type: Number, min: 0, max: 1, default: 0.5 },
  mitre_attack: { type: String, default: "" },
  escalation_required: { type: Boolean, default: false },
});

const AnalysisSchema = new mongoose.Schema(
  {
    filename: { type: String, default: "manual_input" },
    raw_log_preview: { type: String, default: "" },
    log_entry_count: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "analyzing", "completed", "failed"],
      default: "pending",
    },
    incidents: [IncidentSchema],

    // Aggregated stats computed after LLM response
    summary: {
      total_incidents: { type: Number, default: 0 },
      severity_counts: {
        critical: { type: Number, default: 0 },
        high: { type: Number, default: 0 },
        medium: { type: Number, default: 0 },
        low: { type: Number, default: 0 },
        info: { type: Number, default: 0 },
      },
      escalation_count: { type: Number, default: 0 },
      top_attack_types: [{ type: String }],
      avg_confidence: { type: Number, default: 0 },
    },

    // Raw LLM interaction for audit/demo
    llm_request_tokens: { type: Number, default: 0 },
    llm_response_tokens: { type: Number, default: 0 },
    llm_model: { type: String, default: "" },
    llm_raw_response: { type: String, default: "" },
    processing_time_ms: { type: Number, default: 0 },

    error_message: { type: String, default: "" },
  },
  { timestamps: true }
);

// Pre-save hook: compute summary stats from incidents array
AnalysisSchema.pre("save", function (next) {
  if (this.incidents && this.incidents.length > 0) {
    const counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    const attackTypes = {};
    let totalConf = 0;
    let escalations = 0;

    this.incidents.forEach((inc) => {
      if (counts[inc.severity] !== undefined) counts[inc.severity]++;
      if (inc.escalation_required) escalations++;
      totalConf += inc.confidence || 0;
      attackTypes[inc.attack_type] = (attackTypes[inc.attack_type] || 0) + 1;
    });

    this.summary = {
      total_incidents: this.incidents.length,
      severity_counts: counts,
      escalation_count: escalations,
      top_attack_types: Object.entries(attackTypes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([type]) => type),
      avg_confidence:
        Math.round((totalConf / this.incidents.length) * 100) / 100,
    };
  }
  next();
});

module.exports = mongoose.model("Analysis", AnalysisSchema);
