require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");
const apiRoutes = require("./routes/api");

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ───────────────────────────────
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ── API Routes ──────────────────────────────
app.use("/api", apiRoutes);

// ── Serve React build in production ─────────
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../client/build")));
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../client/build", "index.html"));
  });
}

// ── Error handling ──────────────────────────
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  if (err.name === "MulterError") {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  res.status(500).json({ error: err.message || "Internal server error" });
});

// ── Start ───────────────────────────────────
const start = async () => {
  console.log("\n  ╔══════════════════════════════════════╗");
  console.log("  ║   🛡️  SENTINEL TRIAGE ASSISTANT      ║");
  console.log("  ╚══════════════════════════════════════╝\n");

  await connectDB();

  app.listen(PORT, () => {
    console.log(`  ✓ Server running on http://localhost:${PORT}`);
    console.log(`  ✓ API available at http://localhost:${PORT}/api`);
    console.log(`  ✓ Environment: ${process.env.NODE_ENV || "development"}\n`);
  });
};

start();
