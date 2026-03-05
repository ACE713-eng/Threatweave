'use client'

import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900 flex items-center justify-center">
      <div className="space-y-8 text-center px-4">
        <div>
          <h1 className="text-5xl font-bold text-white mb-4">
            ThreatWeave
          </h1>
          <p className="text-xl text-gray-400 mb-2">
            AI-Powered Security Log Intelligence Platform
          </p>
          <p className="text-gray-500">Real-time threat detection and analysis</p>
        </div>

        <div className="space-y-4">
          <Link 
            href="/login" 
            className="inline-block px-8 py-3 bg-threat-critical hover:bg-red-700 text-white font-semibold rounded-lg transition"
          >
            Login
          </Link>
          <p className="text-gray-400 text-sm">
            Or explore the <Link href="/dashboard" className="text-threat-critical hover:underline">dashboard</Link>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="bg-dark-800 p-6 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Real-time Detection</h3>
            <p className="text-gray-400 text-sm">Detect anomalies in milliseconds</p>
          </div>
          <div className="bg-dark-800 p-6 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Graph Analysis</h3>
            <p className="text-gray-400 text-sm">Reconstruct attack paths</p>
          </div>
          <div className="bg-dark-800 p-6 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Explainable AI</h3>
            <p className="text-gray-400 text-sm">Understand threat intelligence</p>
          </div>
        </div>
      </div>
    </div>
  )
}
