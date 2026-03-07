# 🛡️ Sentinel — Cybersecurity Log Triage Assistant

A full-stack **MERN** (MongoDB, Express, React, Node.js) application that leverages **Claude AI** to automatically analyze cybersecurity logs, classify incidents, and generate triage reports.

> **Built with the assistance of Claude Code** — Anthropic's AI coding copilot.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [The LLM Pipeline](#the-llm-pipeline)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Sample Test Data](#sample-test-data)
- [Demo Walkthrough](#demo-walkthrough)
- [Screenshots](#screenshots)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │  Upload   │  │ Results  │  │ History  │  │  Dashboard   │   │
│  │  Page     │  │ Page     │  │ Page     │  │  (Aggregate) │   │
│  └─────┬────┘  └────┬─────┘  └─────┬────┘  └──────┬───────┘   │
│        │             │              │               │           │
│        └─────────────┴──────────────┴───────────────┘           │
│                              │ Axios HTTP                       │
└──────────────────────────────┼──────────────────────────────────┘
                               │
┌──────────────────────────────┼──────────────────────────────────┐
│                     BACKEND (Express.js)                        │
│                              │                                  │
│  ┌───────────────────────────▼────────────────────────────┐     │
│  │              REST API  (/api/...)                       │     │
│  │  POST /analysis  │ GET /analysis/:id  │ GET /report    │     │
│  └────────┬─────────┴──────────┬─────────┴────────────────┘     │
│           │                    │                                 │
│  ┌────────▼────────┐  ┌───────▼────────┐  ┌────────────────┐   │
│  │   LLM Service   │  │   MongoDB      │  │   Report       │   │
│  │  (Anthropic SDK) │  │   (Mongoose)   │  │   Generator    │   │
│  │                  │  │                │  │   (HTML)       │   │
│  │  Prompt + Parse  │  │  Store/Query   │  │                │   │
│  └────────┬─────────┘  └───────────────┘  └────────────────┘   │
│           │                                                     │
└───────────┼─────────────────────────────────────────────────────┘
            │ HTTPS
┌───────────▼─────────────────────────────────────────────────────┐
│                    Claude API (Anthropic)                        │
│              claude-sonnet-4-20250514                       │
│                                                                 │
│  Input: Raw security logs                                       │
│  Output: Structured JSON array of incident objects              │
└─────────────────────────────────────────────────────────────────┘
```

## The LLM Pipeline

This project demonstrates the complete **Input → LLM → JSON → Processing → Output** pipeline:

### 1. Input (Upload)
- User uploads a CSV/log file or pastes raw log text
- Backend receives via `multer` file upload middleware
- File is read as UTF-8 text buffer

### 2. LLM API Call
- Log text is sent to **Claude Sonnet** via the Anthropic SDK (`@anthropic-ai/sdk`)
- System prompt instructs Claude to return a **JSON array** of incident objects
- Each incident includes: `severity`, `attack_type`, `ioc_list`, `recommended_actions`, `confidence`, `mitre_attack`, `escalation_required`, and more

### 3. JSON Parsing
- Raw LLM text response is cleaned (strips markdown fences)
- JSON is parsed with fallback regex extraction
- Each incident is validated and sanitized (enum checks, type coercion, defaults)

### 4. Follow-up Processing
- **Severity counting**: MongoDB pre-save hook aggregates `severity_counts`
- **Escalation flagging**: Incidents with `critical`/`high` severity auto-flagged
- **Statistics computation**: Average confidence, top attack types, total counts
- **MongoDB persistence**: Full analysis stored with incidents, metadata, and LLM token usage

### 5. Output
- **Interactive Dashboard**: Severity cards, pie/bar charts, filterable incident list
- **Incident Detail Panel**: IOCs, MITRE ATT&CK mappings, recommended actions
- **HTML Report Generation**: Downloadable styled triage report
- **History & Aggregation**: All past analyses stored and queryable

---

## Features

- **Drag-and-drop file upload** with preview
- **Real-time polling** with animated scan progress
- **Severity distribution** pie charts and attack type bar charts (Recharts)
- **Filterable incident list** by severity and escalation status
- **Detailed incident view** with IOCs, MITRE ATT&CK, confidence scores
- **HTML report download** — professional styled report
- **Analysis history** — all past analyses persisted in MongoDB
- **Aggregate dashboard** — cross-analysis statistics
- **LLM metadata display** — model, tokens, processing time

---

## Tech Stack

| Layer      | Technology                                  |
|------------|---------------------------------------------|
| Frontend   | React 18, React Router, Recharts, Axios     |
| Backend    | Node.js, Express.js, Multer                 |
| Database   | MongoDB with Mongoose ODM                   |
| AI/LLM     | Anthropic Claude API (`@anthropic-ai/sdk`)  |
| Styling    | Custom CSS with IBM Plex font family        |

---

## Prerequisites

Before running this application, ensure you have:

1. **Node.js** ≥ 18 — [Download](https://nodejs.org/)
2. **MongoDB** — Either:
   - Local: [Install MongoDB Community](https://www.mongodb.com/docs/manual/installation/)
   - Cloud: [MongoDB Atlas Free Tier](https://www.mongodb.com/atlas)
3. **Anthropic API Key** — [Get one here](https://console.anthropic.com/)

---

## Quick Start

### 1. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd sentinel-triage

# Install all dependencies (root + server + client)
npm run install:all
```

### 2. Configure Environment

```bash
# Copy the example env file
cp server/.env.example server/.env
copy server\.env.example server\.env


# Edit with your values
nano server/.env
```

Set these values in `server/.env`:
```
ANTHROPIC_API_KEY=sk-ant-your-key-here
MONGODB_URI=mongodb://localhost:27017/sentinel
PORT=5000
NODE_ENV=development
```

### 3. Start MongoDB

```bash
# If using local MongoDB:
mongod

# Or if using brew (macOS):
brew services start mongodb-community
```

### 4. (Optional) Seed Sample Data

```bash
npm run seed
```

This populates a sample completed analysis so you can explore the UI immediately.

### 5. Run the Application

```bash
# Start both server (port 5000) and client (port 3000)
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## Project Structure

```
sentinel-triage/
├── package.json              # Root scripts (dev, build, seed)
├── .gitignore
├── README.md
│
├── server/
│   ├── package.json
│   ├── server.js             # Express entry point
│   ├── .env.example          # Environment template
│   ├── config/
│   │   └── db.js             # MongoDB connection
│   ├── models/
│   │   └── Analysis.js       # Mongoose schema + pre-save hooks
│   ├── routes/
│   │   └── api.js            # Express route definitions
│   ├── controllers/
│   │   └── analysisController.js  # Route handlers
│   ├── middleware/
│   │   └── upload.js         # Multer file upload config
│   └── utils/
│       ├── llmService.js     # Anthropic API calls + JSON parsing
│       ├── reportGenerator.js # HTML report generation
│       └── seedSampleData.js # Database seeder
│
├── client/
│   ├── package.json
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── index.js          # React entry
│       ├── index.css         # Global styles
│       ├── App.js            # Router + nav layout
│       ├── utils/
│       │   └── api.js        # Axios API client + polling
│       └── pages/
│           ├── UploadPage.js    # File upload + text input
│           ├── ResultsPage.js   # Analysis results + charts
│           ├── HistoryPage.js   # Past analyses list
│           └── DashboardPage.js # Aggregate statistics
│
└── data/
    ├── sample_security_logs.csv   # CSV test data (33 entries)
    └── sample_syslog.log          # Syslog format test data
```

---

## API Endpoints

| Method | Endpoint                    | Description                          |
|--------|-----------------------------|--------------------------------------|
| POST   | `/api/analysis`             | Submit logs for analysis (file or text) |
| GET    | `/api/analysis`             | List all analyses (history)          |
| GET    | `/api/analysis/:id`         | Get analysis by ID (polling)         |
| GET    | `/api/analysis/:id/report`  | Generate HTML report                 |
| GET    | `/api/analysis/:id/report?download=true` | Download HTML report     |
| DELETE | `/api/analysis/:id`         | Delete analysis                      |
| GET    | `/api/dashboard/stats`      | Aggregate stats across all analyses  |
| GET    | `/api/health`               | Health check                         |

### Example: Submit Analysis via cURL

```bash
# Upload a file
curl -X POST http://localhost:5000/api/analysis \
  -F "logFile=@data/sample_security_logs.csv"

# Submit text
curl -X POST http://localhost:5000/api/analysis \
  -H "Content-Type: application/json" \
  -d '{"logText": "your log text here", "filename": "test.log"}'
```

---

## Sample Test Data

Two sample files are included in the `data/` directory:

### `sample_security_logs.csv` (33 entries)
Structured CSV covering these attack scenarios:
- **Brute Force** — 7 failed logins then success on admin account
- **SSH Brute Force** — 150 attempts/min from external IP
- **Data Exfiltration** — 3.8GB transferred to external hosts off-hours
- **Lateral Movement** — Pass-the-hash, WMI, PowerShell remoting
- **DNS Tunneling** — High-entropy queries to C2 domain
- **SQL Injection** — UNION-based, error-based, file read attempts
- **Privilege Escalation** — Unauthorized Domain Admin elevation
- **Known Malware** — Tor exit node + mimikatz download
- **Phishing** — Credential harvesting via fake SSO
- **Network/Port Scan** — ICMP sweep + TCP SYN scan
- **C2 Communication** — Cobalt Strike beacon activity
- **Ransomware** — File encryption + ransom note deployment
- **Normal Traffic** — Benign baseline entries

### `sample_syslog.log` (22 entries)
Same scenarios in standard syslog format for testing format flexibility.

---

## Demo Walkthrough

For your interview demonstration, follow this sequence:

### Step 1: Show the Architecture
- Open the README and walk through the pipeline diagram
- Explain: Input → LLM API Call → JSON Parsing → Processing → Output

### Step 2: Upload & Analyze
1. Open **http://localhost:3000**
2. Drag `data/sample_security_logs.csv` into the upload zone
3. Click **"Analyze Logs"**
4. Watch the real-time scan animation as Claude processes the logs

### Step 3: Explore Results
1. View the **severity distribution** cards (Critical, High, Medium, Low, Info)
2. Note the **escalation banner** for critical/high incidents
3. Review the **pie chart** (severity) and **bar chart** (attack types)
4. Click through incidents in the left panel to see details:
   - IOC tags, MITRE ATT&CK mappings, confidence scores
   - Recommended remediation actions
5. Use **filters** to show only Critical or Escalation-required incidents

### Step 4: Generate Report
1. Click **"Download Report"** to get the HTML triage report
2. Open it in a browser to show the professional formatted output
3. Or click **"View Report"** to see it inline

### Step 5: Show History & Dashboard
1. Navigate to **History** — shows all past analyses with severity summaries
2. Navigate to **Dashboard** — shows aggregate stats across all analyses

### Step 6: Show the Code
1. Walk through `server/utils/llmService.js` — the LLM API call and JSON parsing
2. Show `server/models/Analysis.js` — the Mongoose schema with pre-save hooks
3. Show `server/utils/reportGenerator.js` — HTML report generation
4. Show `client/src/pages/ResultsPage.js` — the React results with charts

### Step 7: Highlight Key Technical Points
- **Async processing**: POST returns 202 immediately, frontend polls for completion
- **JSON validation**: LLM response is parsed, sanitized, and validated before storage
- **Pre-save hooks**: MongoDB automatically computes summary stats on save
- **Report generation**: Server-side HTML generation from structured data
- **Token tracking**: LLM input/output tokens and processing time recorded

---

## Copilot Usage: Claude Code

This entire application was built using **Claude Code** as the AI coding copilot. Key ways it was used:

1. **Architecture Design** — Claude designed the MERN stack structure and data flow
2. **Backend Code** — Express routes, Mongoose models, Anthropic SDK integration
3. **Frontend Code** — React components, Recharts visualizations, CSS styling
4. **Prompt Engineering** — Crafted the system prompt for optimal JSON output
5. **Sample Data** — Generated realistic cybersecurity log scenarios
6. **Documentation** — This README and code comments

---

## License

MIT
