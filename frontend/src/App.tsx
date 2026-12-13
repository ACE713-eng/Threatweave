import { useLayoutEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from './store'
import Starfield from './components/Starfield'
import Home from './pages/Home'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Alerts from './pages/Alerts'

function PageTransition() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1))
    window.scrollTo({ top: target?.offsetTop ?? 0, behavior: 'instant' })
  }, [pathname])
  return pathname === '/' || pathname === '/login' ? null : <Starfield />
}

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />
}

export default function App() {
  return (
    <BrowserRouter>
      <PageTransition />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/demo/alerts" element={<Alerts demo />} />
        <Route path="/demo/dashboard" element={<Dashboard demo />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/alerts"
          element={
            <PrivateRoute>
              <Alerts />
            </PrivateRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
