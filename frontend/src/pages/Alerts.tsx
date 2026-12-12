import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { alertsAPI } from '../services/api'
import { useAuthStore } from '../store'
import EvidencePanel from '../components/EvidencePanel'
import Layout from '../components/Layout'

export default function Alerts() {
  const navigate = useNavigate()
  const { logout, user } = useAuthStore()
  const [alerts, setAlerts] = useState<any[]>([])
  const [expanded, setExpanded] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const res = await alertsAPI.getAlerts(0, 50)
        setAlerts(res.data)
      } catch (error) {
        console.error('Error fetching alerts:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchAlerts()
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-threat-critical'
      case 'high':
        return 'text-threat-high'
      case 'medium':
        return 'text-threat-medium'
      case 'low':
        return 'text-threat-low'
      default:
        return 'text-gray-300'
    }
  }

  const getSeverityBgColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-threat-critical/20'
      case 'high':
        return 'bg-threat-high/20'
      case 'medium':
        return 'bg-threat-medium/20'
      case 'low':
        return 'bg-threat-low/20'
      default:
        return 'bg-dark-700'
    }
  }

  const handleResolveAlert = async (alertId: number) => {
    try {
      await alertsAPI.resolveAlert(alertId)
      setAlerts(alerts.map(a => a.id === alertId ? { ...a, is_resolved: true } : a))
    } catch (error) {
      console.error('Error resolving alert:', error)
    }
  }

  if (loading) {
    return (
      <Layout onLogout={handleLogout} username={user?.username}>
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-threat-critical"></div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout onLogout={handleLogout} username={user?.username}>
      <div className="space-y-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white">Security Alerts</h2>
          <span className="text-gray-400 text-sm">{alerts.length} alerts</span>
        </div>

        {alerts.length === 0 ? (
          <div className="card">
            <p className="text-gray-400 text-center py-8">No alerts found</p>
          </div>
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.id}
              className={`${getSeverityBgColor(alert.severity)} border rounded-lg p-4 border-opacity-30`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span
                      className={`text-xs font-bold uppercase px-2 py-1 rounded ${getSeverityColor(
                        alert.severity
                      )} ${getSeverityBgColor(alert.severity)}`}
                    >
                      {alert.severity}
                    </span>
                    <h3 className="text-white font-semibold">{alert.title}</h3>
                  </div>
                  <p className="text-gray-300 text-sm mb-2">{alert.description}</p>
                  <div className="flex gap-4 text-xs text-gray-400">
                    <span>Type: {alert.alert_type}</span>
                    <span>Score: {(alert.anomaly_score * 100).toFixed(1)}%</span>
                    <span>Log #{alert.log_id}</span>
                  </div>
                </div>
                <button
                  onClick={() => handleResolveAlert(alert.id)}
                  disabled={alert.is_resolved}
                  className="px-3 py-1 bg-dark-700 hover:bg-dark-600 disabled:opacity-50 disabled:cursor-not-allowed text-xs text-gray-300 rounded transition"
                >
                  {alert.is_resolved ? 'Resolved' : 'Resolve'}
                </button>
              </div>
              <button className="mt-2 text-sm underline" aria-expanded={expanded === alert.id} onClick={() => setExpanded(expanded === alert.id ? null : alert.id)}>
                {expanded === alert.id ? 'Hide evidence' : 'View evidence'}
              </button>
              {expanded === alert.id && <EvidencePanel key={String(alert.is_resolved)} alertId={alert.id} />}
            </div>
          ))
        )}
      </div>
    </Layout>
  )
}
