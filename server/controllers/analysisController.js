const Analysis = require("../models/Analysis");
const { analyzeLogs } = require("../utils/llmService");
const { generateHTMLReport } = require("../utils/reportGenerator");

// ──────────────────────────────────────────────
// POST /api/analysis — Create a new triage analysis
// Accepts: file upload (CSV/txt/log) or { logText } in body
// ──────────────────────────────────────────────
exports.createAnalysis = async (req, res) => {
  try {
    let logText = "";
    let filename = "manual_input";

    // Handle file upload via multer
    if (req.file) {
      logText = req.file.buffer.toString("utf-8");
      filename = req.file.originalname;
    } else if (req.body.logText) {
      logText = req.body.logText;
      filename = req.body.filename || "manual_input";
    } else {
      return res.status(400).json({ error: "No log data provided. Upload a file or send logText in body." });
    }

    if (logText.trim().length < 10) {
      return res.status(400).json({ error: "Log data is too short to analyze." });
    }

    // Count log entries
    const lines = logText.split("\n").filter((l) => l.trim());
    const logEntryCount = lines.length;

    // Create analysis document in "analyzing" state
    const analysis = new Analysis({
      filename,
      raw_log_preview: logText.substring(0, 2000),
      log_entry_count: logEntryCount,
      status: "analyzing",
    });
    await analysis.save();

    // Return immediately with the analysis ID so frontend can poll
    res.status(202).json({
      message: "Analysis started",
      analysisId: analysis._id,
      status: "analyzing",
    });

    // Run LLM analysis asynchronously
    try {
      const result = await analyzeLogs(logText);

      analysis.incidents = result.incidents;
      analysis.status = "completed";
      analysis.llm_raw_response = result.rawResponse;
      analysis.llm_request_tokens = result.usage.input_tokens;
      analysis.llm_response_tokens = result.usage.output_tokens;
      analysis.llm_model = result.model;
      analysis.processing_time_ms = result.processingTime;

      await analysis.save(); // triggers pre-save hook for summary computation
    } catch (llmError) {
      analysis.status = "failed";
      analysis.error_message = llmError.message;
      await analysis.save();
    }
  } catch (error) {
    console.error("createAnalysis error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ──────────────────────────────────────────────
// GET /api/analysis/:id — Get analysis by ID (used for polling)
// ──────────────────────────────────────────────
exports.getAnalysis = async (req, res) => {
  try {
    const analysis = await Analysis.findById(req.params.id);
    if (!analysis) {
      return res.status(404).json({ error: "Analysis not found" });
    }
    res.json(analysis);
  } catch (error) {
    console.error("getAnalysis error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ──────────────────────────────────────────────
// GET /api/analysis — List all analyses (history)
// ──────────────────────────────────────────────
exports.listAnalyses = async (req, res) => {
  try {
    const analyses = await Analysis.find()
      .select("-incidents -llm_raw_response -raw_log_preview")
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(analyses);
  } catch (error) {
    console.error("listAnalyses error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ──────────────────────────────────────────────
// GET /api/analysis/:id/report — Generate HTML report
// ──────────────────────────────────────────────
exports.getReport = async (req, res) => {
  try {
    const analysis = await Analysis.findById(req.params.id);
    if (!analysis) {
      return res.status(404).json({ error: "Analysis not found" });
    }
    if (analysis.status !== "completed") {
      return res.status(400).json({ error: "Analysis not yet completed" });
    }

    const html = generateHTMLReport(analysis);

    // If query param ?download=true, serve as file download
    if (req.query.download === "true") {
      res.setHeader("Content-Type", "text/html");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="triage_report_${analysis._id}.html"`
      );
    } else {
      res.setHeader("Content-Type", "text/html");
    }
    res.send(html);
  } catch (error) {
    console.error("getReport error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ──────────────────────────────────────────────
// DELETE /api/analysis/:id — Delete analysis
// ──────────────────────────────────────────────
exports.deleteAnalysis = async (req, res) => {
  try {
    const analysis = await Analysis.findByIdAndDelete(req.params.id);
    if (!analysis) {
      return res.status(404).json({ error: "Analysis not found" });
    }
    res.json({ message: "Analysis deleted" });
  } catch (error) {
    console.error("deleteAnalysis error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ──────────────────────────────────────────────
// GET /api/dashboard/stats — Aggregate stats across all analyses
// ──────────────────────────────────────────────
exports.getDashboardStats = async (req, res) => {
  try {
    const stats = await Analysis.aggregate([
      { $match: { status: "completed" } },
      {
        $group: {
          _id: null,
          totalAnalyses: { $sum: 1 },
          totalIncidents: { $sum: "$summary.total_incidents" },
          totalEscalations: { $sum: "$summary.escalation_count" },
          totalCritical: { $sum: "$summary.severity_counts.critical" },
          totalHigh: { $sum: "$summary.severity_counts.high" },
          totalMedium: { $sum: "$summary.severity_counts.medium" },
          totalLow: { $sum: "$summary.severity_counts.low" },
          totalInfo: { $sum: "$summary.severity_counts.info" },
          avgConfidence: { $avg: "$summary.avg_confidence" },
          avgProcessingTime: { $avg: "$processing_time_ms" },
        },
      },
    ]);

    const recentAnalyses = await Analysis.find({ status: "completed" })
      .select("filename summary createdAt processing_time_ms")
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      aggregate: stats[0] || {
        totalAnalyses: 0,
        totalIncidents: 0,
        totalEscalations: 0,
      },
      recent: recentAnalyses,
    });
  } catch (error) {
    console.error("getDashboardStats error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
