import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Wallet,
  X,
} from 'lucide-react'
import { api, formatCurrency, formatPercent } from '../services/api'
import type {
  EstadoCuentaDto,
  MovimientoAhorroDto,
  PrestamoDetalleDto,
} from '../types'

interface AhorradorEstadoCuentaTabProps {
  ahorradorId: number
}

function badgeMovimiento(tipo: MovimientoAhorroDto['tipo']) {
  switch (tipo) {
    case 'ORDINARIO':
      return 'bg-slate-100 text-slate-800 border-slate-200'
    case 'PATRONAL':
      return 'bg-blue-50 text-blue-800 border-blue-200'
    case 'VOLUNTARIO':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200'
    case 'RENDIMIENTO':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200'
    case 'RETIRO':
      return 'bg-amber-50 text-amber-800 border-amber-200'
  }
}

export function AhorradorEstadoCuentaTab({ ahorradorId }: AhorradorEstadoCuentaTabProps) {
  const anioActual = new Date().getFullYear()
  const [anio, setAnio] = useState<number>(anioActual)
  const [estado, setEstado] = useState<EstadoCuentaDto | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const [detallePrestamo, setDetallePrestamo] = useState<PrestamoDetalleDto | null>(null)
  const [isLoadingDetalle, setIsLoadingDetalle] = useState<boolean>(false)
  const [errorDetalle, setErrorDetalle] = useState<string | null>(null)

  async function cargarEstadoCuenta(anioConsulta: number) {
    setIsLoading(true)
    setError(null)
    try {
      const data = await api.obtenerEstadoCuenta(ahorradorId, anioConsulta)
      setEstado(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No fue posible cargar el estado de cuenta.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void cargarEstadoCuenta(anio)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ahorradorId, anio])

  async function abrirAmortizaciones(prestamoId: number) {
    setIsLoadingDetalle(true)
    setErrorDetalle(null)
    setDetallePrestamo(null)
    try {
      const data = await api.obtenerPrestamo(prestamoId)
      setDetallePrestamo(data)
    } catch (err) {
      setErrorDetalle(
        err instanceof Error ? err.message : 'Error al consultar la tabla de amortización.',
      )
    } finally {
      setIsLoadingDetalle(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado y selector de ejercicio */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              {estado ? estado.ahorrador.nombre : 'Estado de Cuenta Individual'}
            </h2>
            {estado && (
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${
                  estado.ahorrador.estatus === 'ACTIVO'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {estado.ahorrador.estatus}
              </span>
            )}
          </div>
          {estado ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
              <span>
                Clave: <strong className="font-mono text-slate-700">{estado.ahorrador.claveEmpleado}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                {estado.ahorrador.cajaAhorroNombre} ({estado.ahorrador.empresaNombre})
              </span>
              <span>
                CLABE: <strong className="font-mono text-slate-700">{estado.ahorrador.clabe}</strong>
              </span>
              <span>
                Ingreso: <strong className="font-mono text-slate-700">{estado.ahorrador.fechaIngreso}</strong>
              </span>
            </div>
          ) : (
            <p className="text-xs text-slate-500 mt-0.5">
              Resumen de aportaciones, rendimientos anuales y préstamos asociados.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="anio-estado-cuenta" className="text-xs font-medium text-slate-600">
            Ejercicio:
          </label>
          <select
            id="anio-estado-cuenta"
            value={anio}
            onChange={(e) => setAnio(Number(e.target.value))}
            disabled={isLoading}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md shadow-sm text-slate-800 focus:outline-none focus:border-slate-400"
          >
            {[anioActual, anioActual - 1].map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void cargarEstadoCuenta(anio)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
            />
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
          <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="bg-white border border-slate-200 shadow-sm rounded-md p-8 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
          <span>Consultando estado de cuenta...</span>
        </div>
      ) : estado ? (
        <>
          {/* Resumen de saldos del ejercicio */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="bg-white border border-slate-200 shadow-sm rounded-md p-3.5">
              <span className="text-xs text-slate-500 block">Saldo Neto ({estado.anio})</span>
              <span className="text-base font-semibold font-mono text-slate-900 mt-1 block">
                {formatCurrency(estado.saldoNeto)}
              </span>
            </div>
            <div className="bg-white border border-slate-200 shadow-sm rounded-md p-3.5">
              <span className="text-xs text-slate-500 block">Ahorro Ordinario</span>
              <span className="text-sm font-semibold font-mono text-slate-800 mt-1 block">
                {formatCurrency(estado.totalOrdinario)}
              </span>
            </div>
            <div className="bg-white border border-slate-200 shadow-sm rounded-md p-3.5">
              <span className="text-xs text-slate-500 block">Aportación Patronal</span>
              <span className="text-sm font-semibold font-mono text-slate-800 mt-1 block">
                {formatCurrency(estado.totalPatronal)}
              </span>
            </div>
            <div className="bg-white border border-slate-200 shadow-sm rounded-md p-3.5">
              <span className="text-xs text-slate-500 block">Ahorro Voluntario</span>
              <span className="text-sm font-semibold font-mono text-slate-800 mt-1 block">
                {formatCurrency(estado.totalVoluntario)}
              </span>
            </div>
            <div className="bg-white border border-slate-200 shadow-sm rounded-md p-3.5">
              <span className="text-xs text-slate-500 block">Rendimientos</span>
              <span className="text-sm font-semibold font-mono text-emerald-700 mt-1 block">
                {formatCurrency(estado.totalRendimientos)}
              </span>
            </div>
            <div className="bg-white border border-slate-200 shadow-sm rounded-md p-3.5">
              <span className="text-xs text-slate-500 block">Retiros / Liquidación</span>
              <span className="text-sm font-semibold font-mono text-slate-700 mt-1 block">
                {formatCurrency(estado.totalRetiros)}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 shadow-sm rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <Wallet className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
              <span>
                Tope de préstamo automático sin aval (80% de ordinario + voluntario del ciclo):
              </span>
            </div>
            <span className="font-mono font-semibold text-slate-900">
              {formatCurrency(estado.capacidadPrestamoSinAval)}
            </span>
          </div>

          {/* Tabla de Movimientos de Ahorro */}
          <section className="bg-white border border-slate-200 shadow-sm rounded-md overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Movimientos del Ejercicio {estado.anio}
                </h3>
                <p className="text-xs text-slate-500">
                  Detalle cronológico de aportaciones quincenales, rendimientos y liquidaciones.
                </p>
              </div>
              <span className="text-xs text-slate-500 font-mono">
                {estado.movimientos.length} registros
              </span>
            </div>

            {estado.movimientos.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No se encontraron movimientos registrados en el ejercicio {estado.anio}.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 w-32">
                        Fecha
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 w-36">
                        Tipo
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                        Concepto
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right w-40">
                        Monto
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                    {estado.movimientos.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 font-mono text-slate-600">{m.fecha}</td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${badgeMovimiento(
                              m.tipo,
                            )}`}
                          >
                            {m.tipo}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-slate-800">{m.concepto}</td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono font-medium ${
                            m.tipo === 'RETIRO'
                              ? 'text-amber-800'
                              : m.tipo === 'RENDIMIENTO'
                                ? 'text-emerald-700'
                                : 'text-slate-900'
                          }`}
                        >
                          {formatCurrency(m.monto)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Tabla de Préstamos del Ahorrador */}
          <section className="bg-white border border-slate-200 shadow-sm rounded-md overflow-hidden">
            <div className="p-4 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">Mis Préstamos</h3>
              <p className="text-xs text-slate-500">
                Créditos activos e históricos asociados a su cuenta.
              </p>
            </div>

            {estado.prestamos.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No tiene préstamos registrados actualmente.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                        ID
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                        Otorgamiento
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                        Monto
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                        Tasa Mensual
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-center">
                        Plazo
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                        Saldo Insoluto
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                        Aval
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                        Estatus
                      </th>
                      <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                        Tabla
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                    {estado.prestamos.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 font-mono text-slate-500">#{p.id}</td>
                        <td className="py-2.5 px-4 font-mono">{p.fechaOtorgamiento}</td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {formatCurrency(p.monto)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {formatPercent(p.tasaInteresMensual)}
                        </td>
                        <td className="py-2.5 px-4 text-center">{p.plazoQuincenas} qnas</td>
                        <td className="py-2.5 px-4 text-right font-mono font-medium text-slate-900">
                          {formatCurrency(p.saldoInsoluto)}
                        </td>
                        <td className="py-2.5 px-4">
                          {p.requiereAval ? (
                            <span className="inline-flex items-center gap-1 text-amber-700">
                              <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.75} />
                              {p.nombreAval ?? 'Con aval'}
                            </span>
                          ) : (
                            <span className="text-slate-400">No requerido</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4">
                          {p.estatus === 'ACTIVO' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                              <Clock className="w-3 h-3" strokeWidth={1.75} />
                              ACTIVO
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" strokeWidth={1.75} />
                              LIQUIDADO
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => void abrirAmortizaciones(p.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md shadow-sm hover:bg-slate-50"
                          >
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Amortizaciones
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Detalle de Amortizaciones */}
          {(isLoadingDetalle || errorDetalle || detallePrestamo) && (
            <section className="bg-white border border-slate-200 shadow-sm rounded-md overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-slate-700" strokeWidth={1.75} />
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    {detallePrestamo
                      ? `Tabla de Amortización · Préstamo #${detallePrestamo.prestamo.id}`
                      : 'Tabla de Amortización'}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDetallePrestamo(null)
                    setErrorDetalle(null)
                  }}
                  className="p-1 text-slate-500 hover:text-slate-800 rounded-md hover:bg-slate-200/60"
                  aria-label="Cerrar tabla de amortización"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              {isLoadingDetalle ? (
                <div className="p-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                  <span>Cargando pagos programados...</span>
                </div>
              ) : errorDetalle ? (
                <div className="p-4 text-xs text-red-700 bg-red-50 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>{errorDetalle}</span>
                </div>
              ) : detallePrestamo ? (
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                          Pago
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                          Vencimiento
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Saldo Inicial
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Capital
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Interés
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Cuota Fija
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Saldo Final
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-center">
                          Estado
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                      {detallePrestamo.amortizaciones.map((a) => (
                        <tr key={a.numeroPago} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-4 font-mono text-slate-500">{a.numeroPago}</td>
                          <td className="py-2.5 px-4 font-mono">{a.fechaVencimiento}</td>
                          <td className="py-2.5 px-4 text-right font-mono">
                            {formatCurrency(a.saldoInicial)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono">
                            {formatCurrency(a.capital)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono">
                            {formatCurrency(a.interes)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-medium text-slate-900">
                            {formatCurrency(a.cuota)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono">
                            {formatCurrency(a.saldoFinal)}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            {a.pagada ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Pagada
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                                Pendiente
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>
          )}
        </>
      ) : null}
    </div>
  )
}
