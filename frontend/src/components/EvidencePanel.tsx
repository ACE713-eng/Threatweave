import { useEffect, useState } from 'react'
import EvidenceReliability from './EvidenceReliability'
import EvidenceChecks from './EvidenceChecks'
import SourceDependence from './SourceDependence'
import apiClient from '../services/api'

interface EvidenceRecord {
  id: number
  collector: string | null
  event_type: string
  action: string
  result: string
  resource: string
  source_ip: string
  timestamp: string | null
  findings: {id: number; title: string}[]
}

interface Observation {
  source: string | null
  event_id: string | null
  records: EvidenceRecord[]
}

export default function EvidencePanel({ alertId }: {alertId: number}) {
  const [groups, setGroups] = useState<Observation[]>()
  const [error, setError] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    apiClient.get<Observation[]>(`/alerts/${alertId}/evidence`, {signal: controller.signal})
      .then(res => setGroups(res.data))
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [alertId])

  if (error) return <p role="alert">Could not load evidence for this alert.</p>
  if (!groups) return <p role="status">Loading evidence…</p>
  return <section aria-label="Alert evidence" className="evidence space-y-3 text-sm text-gray-300">
    {groups.map(group => <div key={group.records[0].id} className="rounded bg-dark-800 p-3">
      <p className="font-semibold text-white">{group.source ?? 'Unknown source'} · {group.event_id ?? 'Unknown original event ID'}</p>
      {group.records.map(record => <details key={record.id} className="mt-2">
        <summary className="cursor-pointer">Log #{record.id} · {record.event_type} · {record.collector ?? 'Unknown collector'}</summary>
        <p>{record.source_ip} · {record.action} · {record.resource} · {record.result}</p>
        <p>{record.timestamp ?? 'Unknown event time'}</p>
        {record.findings.map(finding => <p key={finding.id}>Alert #{finding.id} · {finding.title}</p>)}
      </details>)}
    </div>)}
    <EvidenceReliability alertId={alertId} />
    <EvidenceChecks alertId={alertId} />
    <SourceDependence alertId={alertId} />
  </section>
}
