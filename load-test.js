// scripts/load-test.js — k6 load test for ThreatWeave
// Run: k6 run scripts/load-test.js -e API_URL=https://staging.threatweave.io -e AUTH_TOKEN=xxx

import http from "k6/http";
import ws from "k6/ws";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const errorRate = new Rate("errors");
const alertLatency = new Trend("alert_latency_ms");

export const options = {
  stages: [
    { duration: "30s", target: 10 },   // ramp up
    { duration: "2m",  target: 50 },   // steady state
    { duration: "30s", target: 100 },  // spike
    { duration: "1m",  target: 50 },   // recover
    { duration: "30s", target: 0 },    // ramp down
  ],
  thresholds: {
    // SLA: alert latency < 5s (per ThreatWeave non-functional requirements)
    alert_latency_ms: ["p(95)<5000"],
    errors: ["rate<0.05"],
    http_req_duration: ["p(95)<2000"],
  },
};

const BASE_URL = __ENV.API_URL || "http://localhost:8000";
const TOKEN = __ENV.AUTH_TOKEN || "";

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${TOKEN}`,
};

// ── Log ingestion ─────────────────────────────────────
export default function () {
  const start = Date.now();

  // Ingest a log entry
  const logPayload = JSON.stringify({
    source: `load-test-${__VU}`,
    level: "warn",
    message: `Suspicious login attempt from 192.168.${__VU}.${__ITER}`,
    timestamp: new Date().toISOString(),
    metadata: {
      ip: `192.168.${__VU}.${__ITER % 255}`,
      user_agent: "curl/7.0",
      user_id: `user_${__VU % 100}`,
    },
  });

  const ingestRes = http.post(`${BASE_URL}/api/v1/logs`, logPayload, { headers });
  const ingestOK = check(ingestRes, {
    "log ingested (200/201)": (r) => r.status === 200 || r.status === 201,
    "response has anomaly_score": (r) => {
      try { return JSON.parse(r.body).anomaly_score !== undefined; }
      catch { return false; }
    },
  });

  errorRate.add(!ingestOK);
  alertLatency.add(Date.now() - start);

  // Occasionally hit the alerts endpoint
  if (__ITER % 10 === 0) {
    const alertsRes = http.get(`${BASE_URL}/api/v1/alerts?limit=20`, { headers });
    check(alertsRes, { "alerts list OK": (r) => r.status === 200 });
  }

  // Occasionally hit analytics
  if (__ITER % 20 === 0) {
    const analyticsRes = http.get(`${BASE_URL}/api/v1/analytics/summary`, { headers });
    check(analyticsRes, { "analytics OK": (r) => r.status === 200 });
  }

  sleep(1);
}

// ── WebSocket test scenario ───────────────────────────
export function wsScenario() {
  const url = BASE_URL.replace("http", "ws") + "/ws/alerts";
  const res = ws.connect(url, { headers }, (socket) => {
    socket.on("open", () => {
      socket.send(JSON.stringify({ type: "subscribe", channel: "alerts" }));
    });
    socket.on("message", (data) => {
      check(data, { "ws message received": (d) => d.length > 0 });
    });
    socket.setTimeout(() => socket.close(), 5000);
  });
  check(res, { "ws connected": (r) => r && r.status === 101 });
}
