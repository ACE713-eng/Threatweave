'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store'
import { useEffect } from 'react'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { isAuthenticated, logout, user } = useAuthStore()

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, router])

  if (!isAuthenticated) {
    return null
  }

  const menuItems = [
    { label: 'Dashboard', href: '/dashboard', icon: '📊' },
    { label: 'Alerts', href: '/dashboard/alerts', icon: '🚨' },
    { label: 'Logs', href: '/dashboard/logs', icon: '📝' },
    { label: 'Analytics', href: '/dashboard/analytics', icon: '📈' },
    { label: 'Graph', href: '/dashboard/graph', icon: '🔗' },
  ]

  return (
    <div className="flex h-screen bg-dark-900">
      {/* Sidebar */}
      <div className="w-64 bg-dark-800 border-r border-dark-700 flex flex-col">
        <div className="p-6 border-b border-dark-700">
          <h1 className="text-2xl font-bold text-white mb-2">ThreatWeave</h1>
          <p className="text-xs text-gray-400">Security Intelligence</p>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center px-4 py-3 text-gray-300 hover:bg-dark-700 rounded-lg transition"
            >
              <span className="mr-3 text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-dark-700">
          <div className="bg-dark-700 rounded-lg p-3 mb-4">
            <p className="text-xs text-gray-400 mb-1">Logged in as</p>
            <p className="text-sm text-white font-medium">{user?.username || 'User'}</p>
          </div>
          <button
            onClick={() => {
              logout()
              router.push('/')
            }}
            className="w-full px-4 py-2 text-sm text-threat-critical hover:bg-dark-700 rounded-lg transition"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-dark-800 border-b border-dark-700 px-8 py-4">
          <h2 className="text-2xl font-bold text-white">Dashboard</h2>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-8">
          {children}
        </div>
      </div>
    </div>
  )
}
