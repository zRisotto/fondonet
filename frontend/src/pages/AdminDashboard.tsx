import { useState } from 'react'
import { CreditCard, FileSpreadsheet, TrendingUp } from 'lucide-react'
import { AppShell, type NavTab } from '../components/AppShell'
import { AdminNominaTab } from '../components/AdminNominaTab'
import { AdminPrestamosTab } from '../components/AdminPrestamosTab'
import { AdminRendimientosTab } from '../components/AdminRendimientosTab'
import type { LoginResponse } from '../types'

type AdminTabId = 'prestamos' | 'nomina' | 'rendimientos'

interface AdminDashboardProps {
  session: LoginResponse
  onLogout: () => void
}

const ADMIN_TABS: NavTab<AdminTabId>[] = [
  {
    id: 'prestamos',
    label: 'Préstamos',
    icon: <CreditCard className="w-4 h-4" strokeWidth={1.75} />,
  },
  {
    id: 'nomina',
    label: 'Incidencias y Nómina',
    icon: <FileSpreadsheet className="w-4 h-4" strokeWidth={1.75} />,
  },
  {
    id: 'rendimientos',
    label: 'Rendimientos y SPEI',
    icon: <TrendingUp className="w-4 h-4" strokeWidth={1.75} />,
  },
]

export function AdminDashboard({ session, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTabId>('prestamos')

  return (
    <AppShell
      session={session}
      tabs={ADMIN_TABS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={onLogout}
    >
      {activeTab === 'prestamos' && <AdminPrestamosTab />}
      {activeTab === 'nomina' && <AdminNominaTab />}
      {activeTab === 'rendimientos' && <AdminRendimientosTab />}
    </AppShell>
  )
}
