import { useLayoutEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from './store'
import Guide from './components/Guide'
import Home from './pages/Home'
import Docs from './pages/Docs'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Alerts from './pages/Alerts'

function PageTransition() {
  const { pathname, hash, key } = useLocation()
  useLayoutEffect(() => {
    const target = document.getElementById(hash.slice(1))
    if (target) target.scrollIntoView({ behavior: 'auto' })
    else if (hash !== '#sample-42') window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash, key])
  return <Guide key={pathname} />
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
        <Route path="/docs" element={<Docs />} />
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
