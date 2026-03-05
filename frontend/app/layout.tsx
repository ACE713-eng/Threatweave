import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'ThreatWeave - Security Intelligence Platform',
  description: 'AI-Powered Security Log Intelligence Platform',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-dark-900 text-gray-100">
        {children}
      </body>
    </html>
  )
}
