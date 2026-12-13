import { useState } from 'react'
import apiClient from '../services/api'

interface Scope { source_ip: string; start: string; end: string }
interface Estimate {
  ratings: number
  usefulness: number
  quality: number
  urgency: number
  mean_records: number | null
  value: number
}
interface Check { source: string; alert_ids: number[]; estimate?: Estimate }
interface Suggestions { scope: Scope | null; checks: Check[]; ranking?: 'cold_start' | 'adaptive' }
interface Result {
  status: 'complete' | 'source_unavailable'
  alert_ids: number[]
  truncated: boolean
  receipt?: string | null
  useful?: boolean | null
  observations: {event_id: string | null; records: {
    id: number; event_type: string; resource: string; action: string; result: string; timestamp: string
  }[]}[]
}

export default function EvidenceChecks({ alertId }: {alertId: number}) {
  const [suggestions, setSuggestions] = useState<Suggestions>()
  const [result, setResult] = useState<{source: string; data: Result}>()
  const [ranking, setRanking] = useState('adaptive')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const path = `/alerts/${alertId}/evidence-checks`

  async function refresh(order: string) {
    const { data } = await apiClient.get<Suggestions>(path, { params: { ranking: order } })
    setSuggestions(data)
  }

  async function rate(useful: boolean) {
    if (!result?.data.receipt) return
    setPending(true)
    setError('')
    try {
      await apiClient.put(path + '/feedback', { receipt: result.data.receipt, useful })
      setResult({ ...result, data: { ...result.data, useful, receipt: null } })
      try {
        await refresh(ranking)
      } catch {
        setError('Rating saved. Refresh to see the latest order.')
      }
    } catch {
      setError('Could not save your rating. Run this check again to load its latest status.')
    } finally {
      setPending(false)
    }
  }

  async function load(source?: string, order = ranking) {
    setPending(true)
    setError('')
    if (source) setResult(undefined)
    try {
      if (source) {
        const res = await apiClient.get<Result>(path + '/run', {params: {source}})
        setResult({source, data: res.data})
      } else {
        await refresh(order)
        setRanking(order)
      }
    } catch {
      setError('The lookup failed. Refresh suggestions and try again.')
    } finally {
      setPending(false)
    }
  }

  return <section className="space-y-2" aria-label="Recommended evidence checks">
    <button className="underline" disabled={pending} onClick={() => load()}>
      {pending ? 'Loading…' : 'Find fresh evidence checks'}
    </button>
    {error && <p role="alert">{error}</p>}
    {suggestions && <>
      {suggestions.checks.length > 0 && <div className="space-y-2">
        <label>Order checks by{' '}
          <select className="rounded bg-dark-700 px-2 py-1 text-white" disabled={pending}
            value={ranking} onChange={event => load(undefined, event.target.value)}>
            <option value="adaptive">Analyst feedback</option>
            <option value="coverage">Alert coverage</option>
          </select>
        </label>
        {suggestions.ranking === 'cold_start' && <p>Showing coverage order until you rate a check for this alert type.</p>}
        {suggestions.ranking === 'adaptive' && <p>Estimated value combines usefulness, source quality and
          severity across eligible alerts, discounted by typical review size. Estimates use your ratings for this alert type.</p>}
      </div>}
      {suggestions.scope && <p>Archived logs for {suggestions.scope.source_ip} from {suggestions.scope.start} up to {suggestions.scope.end}.</p>}
      {suggestions.checks.length === 0 && <p>{suggestions.scope
        ? 'No additional recorded source is available for this alert.'
        : 'Checks require an open alert with a source IP and event time.'}</p>}
      {suggestions.checks.map(check => <div key={check.source} className="rounded bg-dark-800 p-2">
        <p>{check.source} · new source for {check.alert_ids.length} open alerts</p>
        <p>Within scope: {check.alert_ids.map(id => '#' + id).join(', ')}</p>
        {check.estimate && <p className="text-xs text-gray-400">
          Value {check.estimate.value.toFixed(2)} · {check.estimate.ratings} ratings ·
          {' '}{Math.round(100 * check.estimate.usefulness)}% estimated usefulness ·
          {' '}{Math.round(100 * check.estimate.quality)}% smoothed quality ·
          {' '}urgency {check.estimate.urgency} · {check.estimate.mean_records === null
            ? 'review size unknown' : `${check.estimate.mean_records.toFixed(1)} records per review`}
        </p>}
        <button className="underline" disabled={pending} onClick={() => load(check.source)}>Search {check.source}</button>
      </div>)}
    </>}
    {result && <div aria-live="polite">
      <strong>{result.source}</strong>
      {result.data.status === 'source_unavailable' ? <p>Source unavailable in the archive.</p> : <>
        <p>{result.data.observations.length} candidate observations · applicable to {result.data.alert_ids.map(id => '#' + id).join(', ')}</p>
        {result.data.observations.length === 0 && <p>Search completed with no matching records.</p>}
        {result.data.truncated && <p>Showing the first 50 records by event time.</p>}
        {result.data.observations.map(group => <details key={group.records[0].id}>
          <summary>Event {group.event_id ?? '(unknown ID)'} · {group.records.length} records</summary>
          {group.records.map(log => <p key={log.id}>Log #{log.id} · {log.timestamp} · {log.event_type} · {log.action} · {log.resource} · {log.result}</p>)}
        </details>)}
        {result.data.receipt && <div className="mt-3 flex flex-wrap items-center gap-3">
          <span>Did this check help your investigation?</span>
          <button className="underline" disabled={pending} onClick={() => rate(true)}>Useful</button>
          <button className="underline" disabled={pending} onClick={() => rate(false)}>Unhelpful</button>
        </div>}
        {typeof result.data.useful === 'boolean' && <p>Saved rating · {result.data.useful ? 'Useful' : 'Unhelpful'}</p>}
      </>}
    </div>}
  </section>
}
