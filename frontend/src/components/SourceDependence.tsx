import { useState } from 'react'
import apiClient from '../services/api'

interface Preview {
  baseline_rank: number | null
  queue_size: number
  unknown_source_records: number
  scenarios: {source: string; rank: number; removed_observations: number; remaining_observations: number}[]
}

export default function SourceDependence({ alertId }: {alertId: number}) {
  const [preview, setPreview] = useState<Preview>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  async function compare() {
    setLoading(true)
    setError(false)
    try {
      const response = await apiClient.get<Preview>(`/alerts/${alertId}/source-dependence`)
      setPreview(response.data)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  return <section className="space-y-2" aria-label="Source dependence">
    <button className="underline" onClick={compare} disabled={loading}>
      {loading ? 'Comparing sources…' : 'Preview source dependence'}
    </button>
    {error && <p role="alert">Could not load the source comparison.</p>}
    {preview && (preview.baseline_rank === null ? <p>Resolved alerts are outside the review queue.</p> : <>
      <p>Evidence review rank <strong>#{preview.baseline_rank} of {preview.queue_size}</strong></p>
      <p>Open alerts are ranked by severity, distinct named sources, anomaly score, then lowest alert ID. Each preview removes one source across the queue.</p>
      {preview.scenarios.map(row => <p key={row.source}>
        Without {row.source}: rank <strong>#{row.rank}</strong> · {row.removed_observations} observations removed · {row.remaining_observations} remaining
      </p>)}
      {preview.scenarios.length === 0 && <p>No named source available to simulate.</p>}
      {preview.unknown_source_records > 0 && <p>{preview.unknown_source_records} records with unknown source remain in every preview.</p>}
    </>)}
  </section>
}
