import { useState } from 'react'
import { AlertCircle, Calculator, Wallet } from 'lucide-react'
import { AhorradorEstadoCuentaTab } from '../components/AhorradorEstadoCuentaTab'
import { AhorradorSimuladorTab } from '../components/AhorradorSimuladorTab'
import { AppShell, type NavTab } from '../components/AppShell'
import type { LoginResponse } from '../types'

type AhorradorTabId = 'estado-cuenta' | 'simulador'

interface AhorradorDashboardProps {
  session: LoginResponse
  onLogout: () => void
}

const AHORRADOR_TABS: NavTab<AhorradorTabId>[] = [
  {
    id: 'estado-cuenta',
    label: 'Estado de Cuenta',
    icon: <Wallet className="w-4 h-4" strokeWidth={1.75} />,
  },
  {
    id: 'simulador',
    label: 'Simulador de Crédito',
    icon: <Calculator className="w-4 h-4" strokeWidth={1.75} />,
  },
]

export function AhorradorDashboard({ session, onLogout }: AhorradorDashboardProps) {
  const [activeTab, setActiveTab] = useState<AhorradorTabId>('estado-cuenta')
  const [refreshKey, setRefreshKey] = useState<number>(0)

  if (!session.ahorradorId) {
    return (
      <AppShell session={session} onLogout={onLogout}>
        <div className="flex items-center gap-2 p-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
          <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>La sesión actual no tiene un expediente de ahorrador vinculado.</span>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell
      session={session}
      tabs={AHORRADOR_TABS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={onLogout}
    >
      {activeTab === 'estado-cuenta' && (
        <AhorradorEstadoCuentaTab
          key={`ec-${refreshKey}`}
          ahorradorId={session.ahorradorId}
        />
      )}
      {activeTab === 'simulador' && (
        <AhorradorSimuladorTab
          ahorradorId={session.ahorradorId}
          onPrestamoCreado={() => setRefreshKey((prev) => prev + 1)}
        />
      )}
    </AppShell>
  )
}
