const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const {
  createAnalysis,
  getAnalysis,
  listAnalyses,
  getReport,
  deleteAnalysis,
  getDashboardStats,
} = require("../controllers/analysisController");

// Analysis CRUD
router.post("/analysis", upload.single("logFile"), createAnalysis);
router.get("/analysis", listAnalyses);
router.get("/analysis/:id", getAnalysis);
router.get("/analysis/:id/report", getReport);
router.delete("/analysis/:id", deleteAnalysis);

// Dashboard aggregate
router.get("/dashboard/stats", getDashboardStats);

// Health check
router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

module.exports = router;
