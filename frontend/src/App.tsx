import { useEffect, useState } from 'react'
import { AdminDashboard } from './pages/AdminDashboard'
import { AhorradorDashboard } from './pages/AhorradorDashboard'
import { LoginPage } from './pages/LoginPage'
import { clearSession, getSession, saveSession } from './services/api'
import type { LoginResponse } from './types'

export default function App() {
  const [session, setSession] = useState<LoginResponse | null>(() => getSession())

  useEffect(() => {
    function handleUnauthorized() {
      setSession(null)
    }
    window.addEventListener('fondonet:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('fondonet:unauthorized', handleUnauthorized)
  }, [])

  useEffect(() => {
    if (!session) {
      if (window.location.hash !== '#/login') {
        window.history.replaceState(null, '', '#/login')
      }
      return
    }

    const expectedHash = session.rol === 'Admin' ? '#/admin' : '#/ahorrador'
    if (!window.location.hash.startsWith(expectedHash)) {
      window.history.replaceState(null, '', expectedHash)
    }
  }, [session])

  function handleLoginSuccess(newSession: LoginResponse) {
    saveSession(newSession)
    setSession(newSession)
  }

  function handleLogout() {
    clearSession()
    setSession(null)
  }

  if (!session) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />
  }

  if (session.rol === 'Admin') {
    return <AdminDashboard session={session} onLogout={handleLogout} />
  }

  return <AhorradorDashboard session={session} onLogout={handleLogout} />
}
