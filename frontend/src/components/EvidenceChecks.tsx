import { useState } from 'react'
import apiClient from '../services/api'

interface Scope { source_ip: string; start: string; end: string }
interface Check { source: string; alert_ids: number[] }
interface Suggestions { scope: Scope | null; checks: Check[] }
interface Result {
  status: 'complete' | 'source_unavailable'
  alert_ids: number[]
  truncated: boolean
  observations: {event_id: string | null; records: {
    id: number; event_type: string; resource: string; action: string; result: string; timestamp: string
  }[]}[]
}

export default function EvidenceChecks({ alertId }: {alertId: number}) {
  const [suggestions, setSuggestions] = useState<Suggestions>()
  const [result, setResult] = useState<{source: string; data: Result}>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const path = `/alerts/${alertId}/evidence-checks`

  async function load(source?: string) {
    setPending(true)
    setError('')
    setResult(undefined)
    try {
      if (source) {
        const res = await apiClient.get<Result>(path + '/run', {params: {source}})
        setResult({source, data: res.data})
      } else {
        setSuggestions((await apiClient.get<Suggestions>(path)).data)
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
      {suggestions.scope && <p>Archived logs for {suggestions.scope.source_ip} from {suggestions.scope.start} up to {suggestions.scope.end}.</p>}
      {suggestions.checks.length === 0 && <p>{suggestions.scope
        ? 'No additional recorded source is available for this alert.'
        : 'Checks require an open alert with a source IP and event time.'}</p>}
      {suggestions.checks.map(check => <div key={check.source} className="rounded bg-dark-800 p-2">
        <p>{check.source} · new source for {check.alert_ids.length} open alerts</p>
        <p>Within scope: {check.alert_ids.map(id => '#' + id).join(', ')}</p>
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
      </>}
    </div>}
  </section>
}
