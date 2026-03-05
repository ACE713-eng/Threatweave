import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { analyticsAPI, alertsAPI } from '../services/api'
import { useAuthStore } from '../store'
import Layout from '../components/Layout'

export default function Dashboard() {
  const navigate = useNavigate()
  const { logout, user } = useAuthStore()
  const [summary, setSummary] = useState<any>(null)
  const [alertStats, setAlertStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryRes, statsRes] = await Promise.all([
          analyticsAPI.getDashboardSummary(),
          alertsAPI.getAlertStats(),
        ])
        setSummary(summaryRes.data)
        setAlertStats(statsRes.data)
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/')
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
      <div className="space-y-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Total Logs */}
          <div className="card">
            <p className="text-gray-400 text-sm mb-2">Total Logs</p>
            <p className="text-3xl font-bold text-white">
              {summary?.log_stats?.total_logs || 0}
            </p>
            <p className="text-xs text-gray-500 mt-2">
              Success Rate: {summary?.log_stats?.success_rate}%
            </p>
          </div>

          {/* Critical Alerts */}
          <div className="card">
            <p className="text-gray-400 text-sm mb-2">Critical Alerts</p>
            <p className="text-3xl font-bold text-threat-critical">
              {alertStats?.critical_alerts || 0}
            </p>
            <p className="text-xs text-threat-critical/70 mt-2">Requires action</p>
          </div>

          {/* High Alerts */}
          <div className="card">
            <p className="text-gray-400 text-sm mb-2">High Alerts</p>
            <p className="text-3xl font-bold text-threat-high">
              {alertStats?.high_alerts || 0}
            </p>
            <p className="text-xs text-threat-high/70 mt-2">Monitor closely</p>
          </div>

          {/* Unique Sources */}
          <div className="card">
            <p className="text-gray-400 text-sm mb-2">Unique Sources</p>
            <p className="text-3xl font-bold text-white">
              {summary?.log_stats?.unique_sources || 0}
            </p>
            <p className="text-xs text-gray-500 mt-2">Source IPs</p>
          </div>
        </div>

        {/* Alert Distribution */}
        <div className="card">
          <h3 className="text-lg font-bold text-white mb-4">Alert Severity Distribution</h3>
          <div className="space-y-3">
            {[
              { label: 'Critical', key: 'critical_alerts', color: 'threat-critical' },
              { label: 'High', key: 'high_alerts', color: 'threat-high' },
              { label: 'Medium', key: 'medium_alerts', color: 'threat-medium' },
              { label: 'Low', key: 'low_alerts', color: 'threat-low' },
            ].map((item) => (
              <div key={item.key}>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-400">{item.label}</span>
                  <span className={`text-${item.color} font-semibold`}>
                    {alertStats?.[item.key] || 0}
                  </span>
                </div>
                <div className="w-full bg-dark-700 rounded-full h-2">
                  <div
                    className={`bg-${item.color} h-2 rounded-full`}
                    style={{
                      width: `${
                        ((alertStats?.[item.key] || 0) /
                          (alertStats?.total_alerts || 1)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Source IPs */}
        <div className="card">
          <h3 className="text-lg font-bold text-white mb-4">Top Source IPs</h3>
          <div className="space-y-2">
            {summary?.top_source_ips?.slice(0, 5).map((source: any, idx: number) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 bg-dark-700 rounded"
              >
                <span className="text-gray-300 font-mono">{source.ip}</span>
                <span className="bg-dark-600 px-3 py-1 rounded text-xs text-gray-400">
                  {source.count} events
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}
