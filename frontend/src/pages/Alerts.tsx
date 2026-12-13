import { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { alertsAPI } from '../services/api'
import { useAuthStore } from '../store'
import EvidencePanel from '../components/EvidencePanel'
import Layout from '../components/Layout'
import { demoAlerts } from './demo'
import './alerts.css'

type AlertRow = typeof demoAlerts[number]
const pageSize = 50

function ExampleEvidence({ alert }: { alert: AlertRow }) {
  const [excluded, setExcluded] = useState(false)
  const [checked, setChecked] = useState(false)
  const [rating, setRating] = useState<boolean>()
  return <section className="evidence" aria-label="Sample evidence">
    <h3>Sample evidence</h3>
    <details>
      <summary>Identity · Event {alert.log_id + 7940} · Two forwarded copies</summary>
      <p>Log #{alert.log_id} · Collector A</p>
      <p>Log #{alert.log_id + 1} · Collector B</p>
      <p>Both collectors forwarded the same observation.</p>
    </details>
    <details>
      <summary>Source quality · 96%</summary>
      <p>96 of the last 100 identity records passed. Three were copies and one arrived late.</p>
    </details>
    <details>
      <summary>Source dependence</summary>
      <label className="simulate"><input type="checkbox" checked={excluded}
        onChange={event => setExcluded(event.target.checked)} />Simulate loss of the identity source</label>
      <p aria-live="polite">{excluded ? 'Only the network observation remains.' : 'Both identity and network observations are available.'}</p>
    </details>
    <details>
      <summary>Suggested checks and analyst feedback</summary>
      <p>Check the endpoint records for the same device and time window.</p>
      {!checked ? <button className="underline" onClick={() => setChecked(true)}>Run sample check</button> : <>
        <p>The endpoint confirms activity from the same device within two minutes of this event.</p>
        <div className="sample-rating">
          <button className="underline" aria-pressed={rating === true} onClick={() => setRating(true)}>Useful</button>
          <button className="underline" aria-pressed={rating === false} onClick={() => setRating(false)}>Unhelpful</button>
        </div>
        <p role="status">{rating === undefined ? 'Rate this check to update the sample.' :
          `${rating ? 8 : 7} of 9 ratings marked this check useful. This example resets when you close the alert.`}</p>
      </>}
    </details>
  </section>
}

export default function Alerts({demo = false}: {demo?: boolean}) {
  const navigate = useNavigate()
  const { logout, user } = useAuthStore()
  return <Layout demo={demo} username={user?.username} onLogout={() => { logout(); navigate('/') }}>
    <AlertQueue demo={demo} />
  </Layout>
}

export function AlertQueue({demo, embedded = false}: {demo: boolean; embedded?: boolean}) {
  const location = useLocation()
  const [alerts, setAlerts] = useState<AlertRow[]>(demo ? demoAlerts : [])
  const [expanded, setExpanded] = useState<number | null>(null)
  const [resolving, setResolving] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [severity, setSeverity] = useState('all')
  const [status, setStatus] = useState('all')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!demo)
  const [request, setRequest] = useState(0)
  const [more, setMore] = useState(false)
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    if (demo && (embedded ? location.hash === '#sample-42' : new URLSearchParams(location.search).get('sample') === '42')) {
      setQuery('')
      setStatus('all')
      setSeverity('all')
      setExpanded(42)
      const frame = requestAnimationFrame(() => document.querySelector('.alert-summary[aria-expanded=true]')?.scrollIntoView({block: 'start'}))
      return () => cancelAnimationFrame(frame)
    }
  }, [demo, embedded, location.key, location.search, location.hash])

  useEffect(() => {
    if (demo) {
      setAlerts(demoAlerts)
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setError('')
    alertsAPI.getAlerts(offset, pageSize + 1).then(({data}) => {
      if (!active) return
      setMore(data.length > pageSize)
      setAlerts(previous => {
        const rows = offset ? previous : []
        const seen = new Set(rows.map(row => row.id))
        return rows.concat(data.slice(0, pageSize).filter((row: AlertRow) => !seen.has(row.id)))
      })
    }).catch(() => {
      if (!active) return
      setMore(false)
      setError('Could not load alerts. Refresh to try again.')
    })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [demo, request, offset])

  async function resolve(id: number) {
    setResolving(id)
    setError('')
    try {
      await alertsAPI.resolveAlert(id)
      setAlerts(rows => rows.map(row => row.id === id ? { ...row, is_resolved: true } : row))
    } catch {
      setError('Could not resolve the alert. Try again.')
    } finally {
      setResolving(null)
    }
  }

  const term = query.trim().toLowerCase()
  const filtered = alerts.filter(row => {
    if (severity !== 'all' && row.severity !== severity) return false
    if (status !== 'all' && row.is_resolved !== (status === 'resolved')) return false
    return [row.title, row.alert_type, row.description, '#' + row.id, '#' + row.log_id]
      .some(value => value.toLowerCase().includes(term))
  })

  return <>
    {!embedded && <div className="work-title">
      <h1>Security alerts</h1>
      {!demo && <button className="pill compact" disabled={loading || resolving !== null}
        onClick={() => { setOffset(0); setRequest(request + 1); setExpanded(null) }}>Refresh</button>}
    </div>}
    {!embedded && <div className="work-help">
      <p>{demo ? 'Practice with sample data. Your changes stay in this browser.' : 'Review the evidence before resolving an alert.'}</p>
      <ul>
        <li>Filter by severity or status. Use # followed by a number to search loaded alert and log IDs.</li>
        <li>Open a row to compare collectors, check source quality and try a follow-up search.</li>
      </ul>
      <Link to="/docs#alerts">Read the investigation guide ↗</Link>
    </div>}
    <section className="panel alert-queue" aria-label="Alert queue">
      <div className="filters" role="search" aria-label="Filter alerts">
        <input type="search" aria-label="Search loaded alerts" placeholder="Search by alert, IP or log ID"
          value={query} onChange={event => setQuery(event.target.value)} />
        <select aria-label="Severity" value={severity} onChange={event => setSeverity(event.target.value)}>
          <option value="all">All severities</option>
          <option value="critical">Critical</option><option value="high">High</option>
          <option value="medium">Medium</option><option value="low">Low</option>
        </select>
        <select aria-label="Status" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="all">All statuses</option><option value="open">Open</option><option value="resolved">Resolved</option>
        </select>
      </div>
      <div className="match-count" role="status">{loading ? 'Loading alerts…' : `${filtered.length} of ${alerts.length} loaded alerts`}</div>
      {error && <div role="alert">{error}</div>}
      {!filtered.length && !loading && !error && <p>{alerts.length ? 'No matches in the loaded alerts.' : 'No alerts recorded yet.'}</p>}
      {filtered.map(alert => <article key={alert.id}>
        <button className="alert-summary" aria-expanded={expanded === alert.id}
          onClick={() => setExpanded(expanded === alert.id ? null : alert.id)}>
          <span className={'severity ' + alert.severity}>{alert.severity}</span>
          <span className="alert-heading">{alert.title}
            <small>#{alert.id} · {alert.alert_type} · Log #{alert.log_id}</small>
          </span>
          <span className="score">Score {alert.anomaly_score.toFixed(2)}</span>
          <span className={alert.is_resolved ? 'resolved' : 'open'}>{alert.is_resolved ? 'Resolved' : 'Open'}</span>
          <span className="expand-label">{expanded === alert.id ? 'Hide evidence' : 'View evidence'}</span>
        </button>
        {expanded === alert.id && <div className="investigation">
          <div className="investigation-title">
            <div><p>{alert.description}</p><time dateTime={alert.created_at}>{new Date(alert.created_at).toLocaleString()}</time></div>
            {!demo && !alert.is_resolved && <button className="pill compact" disabled={resolving !== null}
              onClick={() => resolve(alert.id)}>{resolving === alert.id ? 'Resolving…' : 'Resolve'}</button>}
          </div>
          {demo ? <ExampleEvidence alert={alert} /> :
            <EvidencePanel key={String(alert.is_resolved)} alertId={alert.id} />}
        </div>}
      </article>)}
      {more && <button className="pill compact" disabled={loading} onClick={() => setOffset(offset + pageSize)}>Load more</button>}
    </section>
  </>
}
