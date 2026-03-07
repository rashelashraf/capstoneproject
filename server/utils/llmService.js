/**
 * LLM Service — Multi-Provider Support
 *
 * Supports:
 *   1. Google Gemini   (FREE — no credit card needed)
 *   2. Anthropic Claude (paid — requires billing)
 *   3. Groq             (FREE tier available)
 *   4. OpenRouter        (FREE models available)
 *
 * Set LLM_PROVIDER in your .env to switch between them.
 */

const SYSTEM_PROMPT = `You are an expert cybersecurity analyst performing log triage. Analyze the provided security logs and return ONLY a valid JSON array of incident objects. Each incident should group related log entries together.

For each incident, provide this exact structure:
{
  "incident_id": "INC-001",
  "title": "Brief descriptive title",
  "severity": "critical|high|medium|low|info",
  "attack_type": "e.g. Brute Force, Data Exfiltration, SQL Injection, Ransomware, Lateral Movement, etc.",
  "description": "2-3 sentence description of what happened, the potential impact, and risk level",
  "ioc_list": ["list", "of", "specific", "indicators", "of", "compromise"],
  "affected_assets": ["list of affected IPs, hostnames, or user accounts"],
  "timeline": "timeframe of the incident from logs",
  "recommended_actions": ["specific action 1", "specific action 2", "specific action 3"],
  "confidence": 0.0 to 1.0,
  "mitre_attack": "MITRE ATT&CK technique ID if applicable, e.g. T1110.001",
  "escalation_required": true or false
}

Rules:
- Group related log entries into single incidents (e.g., multiple brute force entries = 1 incident)
- Be specific about IOCs: include IPs, domains, file names, user accounts, ports
- Assign severity based on impact: critical = active breach/ransomware/data loss, high = confirmed attack/escalation, medium = suspicious activity, low = policy violation/scan, info = normal/benign
- Set confidence (0-1) reflecting certainty of your classification
- Set escalation_required=true for critical and high severity incidents
- Include MITRE ATT&CK technique IDs where applicable
- Return ONLY the JSON array — no markdown fences, no explanation, no preamble`;

// ── Truncation helper ───────────────────────
function truncateLogs(logText, maxChars = 50000) {
  if (logText.length <= maxChars) return logText;
  return logText.substring(0, maxChars) + "\n[... truncated ...]";
}

// ── JSON extraction helper ──────────────────
function extractJSON(rawText) {
  try {
    const cleaned = rawText.replace(/```json\s*/g, "").replace(/```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {}

  const arrayMatch = rawText.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    return JSON.parse(arrayMatch[0]);
  }

  throw new Error("Failed to parse LLM response as JSON. Raw: " + rawText.substring(0, 500));
}

// ── Validate + sanitize incidents ───────────
function sanitizeIncidents(raw) {
  let incidents = Array.isArray(raw) ? raw : [raw];

  return incidents.map((inc, idx) => ({
    incident_id: inc.incident_id || `INC-${String(idx + 1).padStart(3, "0")}`,
    title: inc.title || "Untitled Incident",
    severity: ["critical", "high", "medium", "low", "info"].includes(inc.severity) ? inc.severity : "medium",
    attack_type: inc.attack_type || "Unknown",
    description: inc.description || "",
    ioc_list: Array.isArray(inc.ioc_list) ? inc.ioc_list.map(String) : [],
    affected_assets: Array.isArray(inc.affected_assets) ? inc.affected_assets.map(String) : [],
    timeline: inc.timeline || "",
    recommended_actions: Array.isArray(inc.recommended_actions) ? inc.recommended_actions.map(String) : [],
    confidence: typeof inc.confidence === "number" ? Math.max(0, Math.min(1, inc.confidence)) : 0.5,
    mitre_attack: inc.mitre_attack || "",
    escalation_required:
      typeof inc.escalation_required === "boolean"
        ? inc.escalation_required
        : ["critical", "high"].includes(inc.severity),
  }));
}

// ═══════════════════════════════════════════════
// PROVIDER 1: Google Gemini (FREE)
// Get key: https://aistudio.google.com/apikey
// No credit card required!
// ═══════════════════════════════════════════════
async function analyzeWithGemini(logText) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set. Get a free key at https://aistudio.google.com/apikey");

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const startTime = Date.now();

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          parts: [
            {
              text: `Analyze these security logs and return the JSON incident array:\n\n${truncateLogs(logText)}`,
            },
          ],
        },
      ],
      generationConfig: {
        maxOutputTokens: 8192,
        temperature: 0.2,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${err}`);
  }

  const data = await response.json();
  const processingTime = Date.now() - startTime;

  const rawText =
    data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";

  return {
    incidents: sanitizeIncidents(extractJSON(rawText)),
    rawResponse: rawText,
    usage: {
      input_tokens: data.usageMetadata?.promptTokenCount || 0,
      output_tokens: data.usageMetadata?.candidatesTokenCount || 0,
    },
    model: `gemini/${model}`,
    processingTime,
  };
}

// ═══════════════════════════════════════════════
// PROVIDER 2: Anthropic Claude (PAID)
// Get key: https://console.anthropic.com
// ═══════════════════════════════════════════════
async function analyzeWithAnthropic(logText) {
  const Anthropic = require("@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const startTime = Date.now();

  const message = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514",
    max_tokens: 8192,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Analyze these security logs and return the JSON incident array:\n\n${truncateLogs(logText)}`,
      },
    ],
  });

  const processingTime = Date.now() - startTime;
  const rawText = message.content.filter((b) => b.type === "text").map((b) => b.text).join("");

  return {
    incidents: sanitizeIncidents(extractJSON(rawText)),
    rawResponse: rawText,
    usage: {
      input_tokens: message.usage?.input_tokens || 0,
      output_tokens: message.usage?.output_tokens || 0,
    },
    model: message.model || "claude-sonnet-4-20250514",
    processingTime,
  };
}

// ═══════════════════════════════════════════════
// PROVIDER 3: Groq (FREE TIER)
// Get key: https://console.groq.com
// ═══════════════════════════════════════════════
async function analyzeWithGroq(logText) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not set. Get a free key at https://console.groq.com");

  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
  const startTime = Date.now();

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 8192,
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Analyze these security logs and return the JSON incident array:\n\n${truncateLogs(logText)}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq API error (${response.status}): ${err}`);
  }

  const data = await response.json();
  const processingTime = Date.now() - startTime;
  const rawText = data.choices?.[0]?.message?.content || "";

  return {
    incidents: sanitizeIncidents(extractJSON(rawText)),
    rawResponse: rawText,
    usage: {
      input_tokens: data.usage?.prompt_tokens || 0,
      output_tokens: data.usage?.completion_tokens || 0,
    },
    model: `groq/${model}`,
    processingTime,
  };
}

// ═══════════════════════════════════════════════
// PROVIDER 4: OpenRouter (FREE MODELS)
// Get key: https://openrouter.ai/keys
// ═══════════════════════════════════════════════
async function analyzeWithOpenRouter(logText) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not set. Get a free key at https://openrouter.ai/keys");

  const model = process.env.OPENROUTER_MODEL || "deepseek/deepseek-r1:free";
  const startTime = Date.now();

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 8192,
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Analyze these security logs and return the JSON incident array:\n\n${truncateLogs(logText)}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenRouter API error (${response.status}): ${err}`);
  }

  const data = await response.json();
  const processingTime = Date.now() - startTime;
  const rawText = data.choices?.[0]?.message?.content || "";

  return {
    incidents: sanitizeIncidents(extractJSON(rawText)),
    rawResponse: rawText,
    usage: {
      input_tokens: data.usage?.prompt_tokens || 0,
      output_tokens: data.usage?.completion_tokens || 0,
    },
    model: `openrouter/${model}`,
    processingTime,
  };
}

// ═══════════════════════════════════════════════
// MAIN ENTRY — Routes to active provider
// ═══════════════════════════════════════════════
async function analyzeLogs(logText) {
  const provider = (process.env.LLM_PROVIDER || "gemini").toLowerCase();

  console.log(`  → LLM Provider: ${provider}`);

  switch (provider) {
    case "gemini":
    case "google":
      return analyzeWithGemini(logText);

    case "anthropic":
    case "claude":
      return analyzeWithAnthropic(logText);

    case "groq":
      return analyzeWithGroq(logText);

    case "openrouter":
      return analyzeWithOpenRouter(logText);

    default:
      throw new Error(
        `Unknown LLM_PROVIDER: "${provider}". Supported: gemini, anthropic, groq, openrouter`
      );
  }
}

module.exports = { analyzeLogs };
