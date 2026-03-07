/**
 * Seed MongoDB with a sample completed analysis for demo purposes.
 * Run: node utils/seedSampleData.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Analysis = require("../models/Analysis");

const sampleAnalysis = {
  filename: "sample_security_logs.csv",
  raw_log_preview: "timestamp,source_ip,destination_ip,port,protocol,event_type...",
  log_entry_count: 33,
  status: "completed",
  llm_model: "claude-sonnet-4-20250514",
  processing_time_ms: 4200,
  llm_request_tokens: 3400,
  llm_response_tokens: 2800,
  incidents: [
    {
      incident_id: "INC-001",
      title: "Brute Force Login Attack on Admin Account",
      severity: "high",
      attack_type: "Brute Force",
      description: "Multiple failed login attempts (7) targeting the admin account from internal IP 192.168.1.105, followed by a successful login. This pattern indicates a credential-based attack that succeeded in gaining access.",
      ioc_list: ["192.168.1.105", "admin account", "7 failed attempts in 60s", "Mozilla/5.0 (Windows NT 10.0)"],
      affected_assets: ["10.0.0.2", "admin account"],
      timeline: "2025-02-11T01:12:33Z to 01:13:01Z",
      recommended_actions: ["Reset admin password immediately", "Enable MFA on admin account", "Review admin session activity post-login", "Block 192.168.1.105 pending investigation"],
      confidence: 0.92,
      mitre_attack: "T1110.001",
      escalation_required: true,
    },
    {
      incident_id: "INC-002",
      title: "External SSH Brute Force Attack",
      severity: "high",
      attack_type: "SSH Brute Force",
      description: "High-volume SSH brute force attack from external IP 203.0.113.42 with 150 attempts per minute using password spray technique against internal server.",
      ioc_list: ["203.0.113.42", "libssh2/1.9.0", "150 attempts/min", "password spray pattern"],
      affected_assets: ["10.0.0.5"],
      timeline: "2025-02-11T02:45:12Z to 02:45:15Z",
      recommended_actions: ["Block 203.0.113.42 at perimeter firewall", "Audit SSH access logs on 10.0.0.5", "Implement SSH key-only authentication", "Deploy fail2ban or equivalent"],
      confidence: 0.95,
      mitre_attack: "T1110.003",
      escalation_required: true,
    },
    {
      incident_id: "INC-003",
      title: "Large-Scale Data Exfiltration to External Hosts",
      severity: "critical",
      attack_type: "Data Exfiltration",
      description: "Approximately 3.8GB of data transferred to two external IPs (198.51.100.77-78) during off-business hours using curl. This indicates a coordinated data theft operation.",
      ioc_list: ["198.51.100.77", "198.51.100.78", "curl/7.68.0", "2.3GB + 1.5GB transfers", "off-hours activity"],
      affected_assets: ["10.0.0.15"],
      timeline: "2025-02-11T03:22:08Z to 03:22:45Z",
      recommended_actions: ["Isolate host 10.0.0.15 immediately", "Block destination IPs at firewall", "Forensic imaging of affected host", "Identify exfiltrated data and assess impact", "Notify incident response team and legal"],
      confidence: 0.96,
      mitre_attack: "T1041",
      escalation_required: true,
    },
    {
      incident_id: "INC-004",
      title: "Active Ransomware Deployment",
      severity: "critical",
      attack_type: "Ransomware",
      description: "Active ransomware attack with file encryption (.locked extension) and ransom note deployment across 47 directories on the file server. Attack originated via RDP from compromised host.",
      ioc_list: ["10.0.0.35 (source)", "10.0.0.50 (target)", ".locked extension", "README_DECRYPT.txt", "47 directories affected"],
      affected_assets: ["10.0.0.50", "10.0.0.35"],
      timeline: "2025-02-11T12:00:15Z to 12:01:00Z",
      recommended_actions: ["Disconnect affected hosts from network IMMEDIATELY", "Activate incident response plan", "Do NOT pay ransom", "Restore from clean backups", "Preserve evidence for forensics"],
      confidence: 0.99,
      mitre_attack: "T1486",
      escalation_required: true,
    },
    {
      incident_id: "INC-005",
      title: "Lateral Movement via Pass-the-Hash and Remote Execution",
      severity: "high",
      attack_type: "Lateral Movement",
      description: "Internal host 10.0.0.20 performed lateral movement using pass-the-hash (SMB), WMI remote execution, and PowerShell remoting across multiple servers.",
      ioc_list: ["10.0.0.20", "pass-the-hash technique", "WMI remote execution", "PowerShell Remoting"],
      affected_assets: ["10.0.0.20", "10.0.0.21", "10.0.0.22", "10.0.0.23"],
      timeline: "2025-02-11T04:05:33Z to 04:06:15Z",
      recommended_actions: ["Isolate 10.0.0.20 from network", "Reset credentials for all affected hosts", "Enable Windows Credential Guard", "Review all lateral connections from source host"],
      confidence: 0.93,
      mitre_attack: "T1550.002",
      escalation_required: true,
    },
    {
      incident_id: "INC-006",
      title: "DNS Tunneling to C2 Infrastructure",
      severity: "high",
      attack_type: "C2 Communication (DNS)",
      description: "Host 10.0.0.8 making high-entropy DNS queries at 200/min to c2.malware-domain.xyz with base64-encoded TXT record responses — classic DNS tunneling for C2.",
      ioc_list: ["c2.malware-domain.xyz", "10.0.0.8", "high-entropy subdomains", "base64 TXT records", "200 queries/min"],
      affected_assets: ["10.0.0.8"],
      timeline: "2025-02-11T05:30:00Z to 05:30:05Z",
      recommended_actions: ["Block c2.malware-domain.xyz at DNS level", "Isolate host 10.0.0.8", "Implement DNS monitoring/filtering", "Scan host for malware"],
      confidence: 0.94,
      mitre_attack: "T1071.004",
      escalation_required: true,
    },
    {
      incident_id: "INC-007",
      title: "SQL Injection Attack Against Web Server",
      severity: "medium",
      attack_type: "SQL Injection",
      description: "Automated SQL injection attack using sqlmap against web server, progressing from UNION-based to error-based injection and file read attempts.",
      ioc_list: ["172.16.0.50", "sqlmap/1.6", "UNION SELECT payload", "LOAD_FILE(/etc/passwd)", "error-based injection"],
      affected_assets: ["10.0.0.3"],
      timeline: "2025-02-11T06:15:22Z to 06:15:30Z",
      recommended_actions: ["Implement WAF rules for SQLi", "Patch application input validation", "Review database for unauthorized access", "Audit web application code"],
      confidence: 0.97,
      mitre_attack: "T1190",
      escalation_required: false,
    },
    {
      incident_id: "INC-008",
      title: "Cobalt Strike C2 Beacon Activity",
      severity: "critical",
      attack_type: "C2 Communication",
      description: "Cobalt Strike beacon detected with periodic HTTPS callbacks every 60s to known C2 infrastructure at 185.143.223.12. Received command for persistence via scheduled task.",
      ioc_list: ["185.143.223.12:8443", "Cobalt Strike user-agent", "60s beacon interval", "scheduled task persistence"],
      affected_assets: ["10.0.0.40"],
      timeline: "2025-02-11T11:00:45Z to 11:01:00Z",
      recommended_actions: ["Isolate 10.0.0.40 immediately", "Block 185.143.223.12 at all network boundaries", "Hunt for additional Cobalt Strike indicators across network", "Full forensic analysis of host"],
      confidence: 0.97,
      mitre_attack: "T1071.001",
      escalation_required: true,
    },
    {
      incident_id: "INC-009",
      title: "Phishing - Credential Harvesting via Fake SSO",
      severity: "medium",
      attack_type: "Phishing",
      description: "User on 10.0.0.9 clicked a phishing link that redirected to a fake company SSO page at fake-sso-company.com, where credentials may have been submitted.",
      ioc_list: ["104.26.10.5", "fake-sso-company.com", "10.0.0.9", "HTTP 302 redirect"],
      affected_assets: ["10.0.0.9", "user credentials"],
      timeline: "2025-02-11T09:30:22Z to 09:31:00Z",
      recommended_actions: ["Reset user credentials immediately", "Block fake-sso-company.com and 104.26.10.5", "Alert user and conduct security awareness", "Check for MFA bypass attempts"],
      confidence: 0.88,
      mitre_attack: "T1566.002",
      escalation_required: false,
    },
    {
      incident_id: "INC-010",
      title: "Normal Operational Traffic",
      severity: "info",
      attack_type: "Normal Activity",
      description: "Routine DNS resolution and HTTPS connections to internal applications, plus standard LDAPS authentication. No indicators of malicious activity.",
      ioc_list: [],
      affected_assets: ["10.0.0.12", "10.0.0.14", "10.0.0.11"],
      timeline: "2025-02-11T09:00:00Z to 11:30:00Z",
      recommended_actions: ["No action required", "Continue routine monitoring"],
      confidence: 0.85,
      mitre_attack: "",
      escalation_required: false,
    },
  ],
};

async function seed() {
  try {
    const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/sentinel";
    await mongoose.connect(uri);
    console.log("Connected to MongoDB");

    await Analysis.deleteMany({});
    console.log("Cleared existing analyses");

    const analysis = new Analysis(sampleAnalysis);
    await analysis.save();
    console.log(`Seeded sample analysis: ${analysis._id}`);

    await mongoose.disconnect();
    console.log("Done. You can now start the app and see the sample analysis in history.");
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err);
    process.exit(1);
  }
}

seed();
