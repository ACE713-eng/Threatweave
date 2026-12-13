// Fictional events for the public walkthrough. The demo never reads live records.
export const demoAlerts = [
  ['Unusual login location', 'critical', 0.96, 'login'],
  ['New device sign-in', 'high', 0.84, 'login'],
  ['Access outside regular hours', 'medium', 0.62, 'access'],
  ['Repeated login failures', 'high', 0.89, 'login'],
  ['New session location', 'low', 0.37, 'session'],
  ['Unexpected file access', 'medium', 0.71, 'access'],
  ['New authentication source', 'medium', 0.57, 'login'],
  ['Unrecognized workstation', 'low', 0.33, 'access'],
].map(([title, severity, score, type], i) => ({
  id: 42 - i, title: String(title), severity: String(severity), anomaly_score: Number(score),
  alert_type: String(type), is_resolved: i >= 6, log_id: 301 - i * 2,
  description: `Activity from 192.0.2.${12 + i} on workspace-${i + 1}.`,
  created_at: new Date(Date.UTC(2026, 11, 13, 12, 5 - i * 17)).toISOString(),
}))
