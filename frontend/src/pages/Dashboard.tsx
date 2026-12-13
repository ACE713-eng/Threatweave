import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { alertsAPI, analyticsAPI } from '../services/api'
import { useAuthStore } from '../store'
import { demoAlerts } from './demo'

const levels = ['critical', 'high', 'medium', 'low'] as const
const colors = ['#ff837e', '#ffc06d', '#a2baff', '#57e4b8']

interface Overview {
  logs: {total_logs: number; success_rate: number; unique_sources: number}
  sources: {ip: string; count: number}[]
  counts: number[]
  resolved: number
  recent: {id: number; title: string; severity: string; is_resolved: boolean}[]
}

function sampleOverview(): Overview {
  return {
    logs: {total_logs: 12840, success_rate: 97.6, unique_sources: 162},
    sources: [1852, 1430, 985, 742, 395].map((count, i) => ({ip: `192.0.2.${12 + i}`, count})),
    counts: levels.map(level => demoAlerts.filter(alert => alert.severity === level).length),
    resolved: demoAlerts.filter(alert => alert.is_resolved).length,
    recent: demoAlerts.slice(0, 5),
  }
}

export function DemoOverview() {
  return <Summary data={sampleOverview()} demo showRecent={false} />
}

async function overview(demo: boolean): Promise<Overview> {
  if (demo) return sampleOverview()
  const [summary, stats, alerts] = await Promise.all([
    analyticsAPI.getDashboardSummary(), alertsAPI.getAlertStats(), alertsAPI.getAlerts(0, 5),
  ])
  return {
    logs: summary.data.log_stats, sources: summary.data.top_source_ips.slice(0, 5),
    counts: levels.map(level => stats.data[level + '_alerts']),
    resolved: stats.data.resolved_alerts, recent: alerts.data,
  }
}

function Summary({ data, demo, showRecent = true }: { data: Overview; demo: boolean; showRecent?: boolean }) {
  const total = data.counts.reduce((sum, count) => sum + count, 0)
  const stats = [
    ['Total logs', data.logs.total_logs.toLocaleString()],
    ['Open alerts', total - data.resolved],
    ['Unique source IPs', data.logs.unique_sources.toLocaleString()],
    ['Success rate', data.logs.total_logs ? data.logs.success_rate + '%' : '—'],
  ]
  let end = 0
  const stops = data.counts.map((count, i) => {
    const start = end
    end += count / (total || 1) * 100
    return `${colors[i]} ${start}% ${end}%`
  })
  return <>
    <div className="metrics panel">{stats.map(([label, value]) => <div key={label}>
      <span>{label}</span><strong>{value}</strong>
    </div>)}</div>
    <div className="work-grid">
      <section className="panel">
        <h2>Alert severity</h2>
        <div className="severity-breakdown">
          <div className="donut" style={{background: total ? `conic-gradient(${stops.join(',')})` : '#2a3631'}}>
            <div><strong>{total.toLocaleString()}</strong>All alerts</div>
          </div>
          <ul>{levels.map((level, i) => <li key={level}>
            <span className={'severity ' + level}>{level}</span>{data.counts[i]}
          </li>)}</ul>
        </div>
      </section>
      <section className="panel">
        <h2>Most active source IPs</h2>
        <ul className="source-bars">{data.sources.map(source => <li key={source.ip}>
          <code>{source.ip}</code>
          <meter value={source.count} min="0" max={data.sources[0].count} aria-label={source.ip} />
          <span>{source.count.toLocaleString()}</span>
        </li>)}</ul>
        {!data.sources.length && <p>No source activity recorded yet.</p>}
      </section>
    </div>
    {showRecent && <section className="panel recent" id="recent">
      <div className="work-title"><h2>Recent alerts</h2><Link to={demo ? '/demo/alerts' : '/alerts'}>View all →</Link></div>
      {data.recent.map(alert => <div key={alert.id}>
        <span className={'severity ' + alert.severity}>{alert.severity}</span>
        <strong>{alert.title}</strong><span>{alert.is_resolved ? 'Resolved' : 'Open'}</span>
      </div>)}
      {!data.recent.length && <p>No alerts recorded yet.</p>}
    </section>}
  </>
}

export default function Dashboard({demo = false}: {demo?: boolean}) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [data, setData] = useState<Overview>()
  const [error, setError] = useState(false)
  const [request, setRequest] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setError(false)
    setLoading(true)
    overview(demo).then(result => { if (active) setData(result) })
      .catch(() => { if (active) setError(true) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [demo, request])

  return <Layout demo={demo} username={user?.username} onLogout={() => { logout(); navigate('/') }}>
    <div className="work-title">
      <h1>Security overview</h1>
      {!demo && <button className="pill compact" disabled={loading} onClick={() => setRequest(request + 1)}>
        {loading ? 'Refreshing…' : 'Refresh'}
      </button>}
    </div>
    <p className="work-help">{demo
      ? 'Start with six open alerts. Compare their severity, then open Alerts to investigate the unusual login in sample #42.'
      : 'Start with open alerts and check the severity breakdown. Use Refresh to get the latest records, then open Alerts to review the evidence.'}
      {' '}<Link to="/docs#overview">How to read these metrics ↗</Link>
    </p>
    {error && <p role="alert">Could not refresh the overview. Try again or sign in again.</p>}
    {data && <Summary data={data} demo={demo} />}
  </Layout>
}
