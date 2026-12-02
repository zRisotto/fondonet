import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Loader2,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { api, formatCurrency, formatPercent } from '../services/api'
import type {
  AvalDisponibleDto,
  CajaAhorroResumenDto,
  CapacidadCreditoDto,
  PrestamoDetalleDto,
  SimulacionPrestamoDto,
} from '../types'

interface AhorradorSimuladorTabProps {
  ahorradorId: number
  onPrestamoCreado?: () => void
}

const TASAS_OPCIONES: Array<{ value: string; label: string }> = [
  { value: '0.01', label: '1.00% mensual' },
  { value: '0.012', label: '1.20% mensual' },
  { value: '0.015', label: '1.50% mensual' },
  { value: '0.0175', label: '1.75% mensual' },
  { value: '0.02', label: '2.00% mensual' },
]

export function AhorradorSimuladorTab({
  ahorradorId,
  onPrestamoCreado,
}: AhorradorSimuladorTabProps) {
  const [caja, setCaja] = useState<CajaAhorroResumenDto | null>(null)
  const [capacidad, setCapacidad] = useState<CapacidadCreditoDto | null>(null)
  const [avales, setAvales] = useState<AvalDisponibleDto[]>([])
  const [isLoadingInit, setIsLoadingInit] = useState<boolean>(true)
  const [errorInit, setErrorInit] = useState<string | null>(null)

  // Parámetros del simulador
  const [montoStr, setMontoStr] = useState<string>('5000')
  const [plazoStr, setPlazoStr] = useState<string>('12')
  const [tasaSeleccionada, setTasaSeleccionada] = useState<string>('')

  const [simulacion, setSimulacion] = useState<SimulacionPrestamoDto | null>(null)
  const [isSimulating, setIsSimulating] = useState<boolean>(false)
  const [errorSimulacion, setErrorSimulacion] = useState<string | null>(null)

  // Solicitud formal de préstamo
  const [avalId, setAvalId] = useState<string>('')
  const [confirmandoSolicitud, setConfirmandoSolicitud] = useState<boolean>(false)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [errorSubmit, setErrorSubmit] = useState<string | null>(null)
  const [prestamoCreado, setPrestamoCreado] = useState<PrestamoDetalleDto | null>(null)

  async function cargarContexto() {
    setIsLoadingInit(true)
    setErrorInit(null)
    try {
      const [cajasRes, capRes, avalesRes] = await Promise.all([
        api.listarCajas(),
        api.obtenerCapacidadCredito(ahorradorId),
        api.listarAvalesDisponibles(),
      ])
      setCaja(cajasRes[0] ?? null)
      setCapacidad(capRes)
      setAvales(avalesRes)
      if (avalesRes.length > 0) {
        setAvalId(String(avalesRes[0].id))
      }
    } catch (err) {
      setErrorInit(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la información de capacidad crediticia.',
      )
    } finally {
      setIsLoadingInit(false)
    }
  }

  useEffect(() => {
    void cargarContexto()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ahorradorId])

  function limpiarSimulacionPrevia() {
    setSimulacion(null)
    setConfirmandoSolicitud(false)
    setErrorSimulacion(null)
    setErrorSubmit(null)
  }

  async function handleSimular(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const monto = Number(montoStr)
    const plazoQuincenas = Number(plazoStr)

    if (!Number.isFinite(monto) || monto <= 0) {
      setErrorSimulacion('Ingrese un monto mayor a cero.')
      return
    }
    if (!Number.isInteger(plazoQuincenas) || plazoQuincenas <= 0) {
      setErrorSimulacion('Ingrese un plazo válido en número entero de quincenas.')
      return
    }

    setIsSimulating(true)
    setErrorSimulacion(null)
    setErrorSubmit(null)
    setConfirmandoSolicitud(false)
    setPrestamoCreado(null)

    try {
      const tasaInteresMensual = tasaSeleccionada ? Number(tasaSeleccionada) : null
      const res = await api.simularPrestamo({
        ahorradorId,
        monto,
        plazoQuincenas,
        tasaInteresMensual,
      })
      setSimulacion(res)
      setCapacidad(res.capacidad)
    } catch (err) {
      setErrorSimulacion(
        err instanceof Error ? err.message : 'Error al simular el préstamo.',
      )
    } finally {
      setIsSimulating(false)
    }
  }

  async function handleConfirmarSolicitud() {
    if (!simulacion) return

    if (simulacion.requiereAval && !avalId) {
      setErrorSubmit('Debe seleccionar un aval activo de su caja para continuar.')
      return
    }

    setIsSubmitting(true)
    setErrorSubmit(null)
    try {
      const creado = await api.solicitarPrestamo({
        ahorradorId,
        monto: simulacion.monto,
        plazoQuincenas: simulacion.plazoQuincenas,
        tasaInteresMensual: simulacion.tasaInteresMensual,
        avalAhorradorId: simulacion.requiereAval ? Number(avalId) : null,
      })
      setPrestamoCreado(creado)
      setConfirmandoSolicitud(false)
      setSimulacion(null)
      const nuevaCapacidad = await api.obtenerCapacidadCredito(ahorradorId)
      setCapacidad(nuevaCapacidad)
      onPrestamoCreado?.()
    } catch (err) {
      setErrorSubmit(
        err instanceof Error ? err.message : 'No fue posible registrar la solicitud.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoadingInit) {
    return (
      <div className="bg-white border border-slate-200 shadow-sm rounded-md p-8 flex items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
        <span>Cargando simulador y capacidad de crédito...</span>
      </div>
    )
  }

  if (errorInit) {
    return (
      <div className="flex items-center gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
        <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
        <span>{errorInit}</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Tarjetas de capacidad de crédito (Regla 80%) */}
      {capacidad && (
        <section className="bg-white border border-slate-200 shadow-sm rounded-md p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Capacidad de Crédito Personal
              </h2>
              <p className="text-xs text-slate-500">
                El préstamo automático sin aval corresponde hasta al 80% de su ahorro ordinario
                más voluntario del ciclo vigente (corte al{' '}
                <span className="font-mono">{capacidad.fechaCorte}</span>).
              </p>
            </div>
            {caja && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                Tasa base {caja.nombre}: {formatPercent(caja.tasaInteresMensual)} mensual
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <span className="text-xs text-slate-500 block">Ahorro Ordinario</span>
              <span className="text-sm font-semibold font-mono text-slate-900 mt-0.5 block">
                {formatCurrency(capacidad.ahorroOrdinario)}
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <span className="text-xs text-slate-500 block">Ahorro Voluntario</span>
              <span className="text-sm font-semibold font-mono text-slate-900 mt-0.5 block">
                {formatCurrency(capacidad.ahorroVoluntario)}
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <span className="text-xs text-slate-500 block">Ahorro Base Acumulado</span>
              <span className="text-sm font-semibold font-mono text-slate-900 mt-0.5 block">
                {formatCurrency(capacidad.ahorroBase)}
              </span>
            </div>
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-md p-3">
              <span className="text-xs text-emerald-800 block">Máximo sin Aval (80%)</span>
              <span className="text-sm font-semibold font-mono text-emerald-900 mt-0.5 block">
                {formatCurrency(capacidad.montoMaximoSinAval)}
              </span>
            </div>
          </div>
        </section>
      )}

      {prestamoCreado && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-md flex items-start gap-2.5 text-xs text-emerald-900">
          <CheckCircle2
            className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
            strokeWidth={1.75}
          />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Préstamo #{prestamoCreado.prestamo.id} otorgado exitosamente
            </p>
            <p className="text-emerald-800">
              Monto: <strong className="font-mono">{formatCurrency(prestamoCreado.prestamo.monto)}</strong>{' '}
              a <strong>{prestamoCreado.prestamo.plazoQuincenas} quincenas</strong> (tasa{' '}
              <span className="font-mono">
                {formatPercent(prestamoCreado.prestamo.tasaInteresMensual)}
              </span>
              ). Puede consultar el calendario de pagos en la pestaña{' '}
              <strong>Estado de Cuenta</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Formulario del Simulador */}
      <section className="bg-white border border-slate-200 shadow-sm rounded-md overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-slate-700" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-slate-900">
              Simulador de Préstamo sobre Saldos Insolutos
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Calcule su cuota fija quincenal y revise la tabla de amortización antes de enviar su
            solicitud.
          </p>
        </div>

        <form onSubmit={handleSimular} className="p-4 space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label
                htmlFor="monto-prestamo"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Monto a solicitar (MXN)
              </label>
              <input
                id="monto-prestamo"
                type="number"
                min="100"
                step="100"
                value={montoStr}
                disabled={isSimulating || isSubmitting}
                onChange={(e) => {
                  setMontoStr(e.target.value)
                  limpiarSimulacionPrevia()
                }}
                placeholder="Ej. 6000"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-md shadow-sm text-slate-900 focus:outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="plazo-quincenas"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Plazo (quincenas)
              </label>
              <input
                id="plazo-quincenas"
                type="number"
                min="1"
                max="48"
                step="1"
                value={plazoStr}
                disabled={isSimulating || isSubmitting}
                onChange={(e) => {
                  setPlazoStr(e.target.value)
                  limpiarSimulacionPrevia()
                }}
                placeholder="Ej. 12"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-md shadow-sm text-slate-900 focus:outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="tasa-mensual"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Tasa de interés mensual
              </label>
              <select
                id="tasa-mensual"
                value={tasaSeleccionada}
                disabled={isSimulating || isSubmitting}
                onChange={(e) => {
                  setTasaSeleccionada(e.target.value)
                  limpiarSimulacionPrevia()
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md shadow-sm text-slate-800 focus:outline-none focus:border-slate-400"
              >
                <option value="">
                  Por defecto de caja ({caja ? formatPercent(caja.tasaInteresMensual) : 'vigente'})
                </option>
                {TASAS_OPCIONES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <button
                type="submit"
                disabled={isSimulating || isSubmitting}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md shadow-sm hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {isSimulating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                    Calculando...
                  </>
                ) : (
                  <>
                    <Calculator className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Simular crédito
                  </>
                )}
              </button>
            </div>
          </div>

          {errorSimulacion && (
            <div className="flex items-start gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{errorSimulacion}</span>
            </div>
          )}
        </form>

        {/* Resultado de simulación y formalización */}
        {simulacion && (
          <div className="border-t border-slate-200 p-4 bg-slate-50/40 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-md p-3">
                <span className="text-xs text-slate-500 block">Monto Solicitado</span>
                <span className="text-sm font-semibold font-mono text-slate-900 mt-0.5 block">
                  {formatCurrency(simulacion.monto)}
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-md p-3">
                <span className="text-xs text-slate-500 block">Cuota Fija Quincenal</span>
                <span className="text-sm font-semibold font-mono text-slate-900 mt-0.5 block">
                  {formatCurrency(simulacion.cuotaQuincenal)}
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-md p-3">
                <span className="text-xs text-slate-500 block">Intereses Totales</span>
                <span className="text-sm font-semibold font-mono text-slate-900 mt-0.5 block">
                  {formatCurrency(simulacion.totalIntereses)}
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-md p-3">
                <span className="text-xs text-slate-500 block">Validación de Tope (80%)</span>
                {simulacion.requiereAval ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 mt-1">
                    <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Excede tope · Requiere aval
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 mt-1">
                    <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Dentro del 80% · Sin aval
                  </span>
                )}
              </div>
            </div>

            {simulacion.requiereAval && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-md space-y-3">
                <div className="flex items-start gap-2">
                  <ShieldAlert
                    className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                    strokeWidth={1.75}
                  />
                  <div className="text-xs text-amber-900">
                    <p className="font-semibold">Selección obligatoria de aval solidario</p>
                    <p className="text-amber-800 mt-0.5">
                      El monto simulado ({formatCurrency(simulacion.monto)}) supera su límite
                      automático del 80% ({formatCurrency(simulacion.capacidad.montoMaximoSinAval)}
                      ). Seleccione un compañero activo de su misma caja de ahorro como aval.
                    </p>
                  </div>
                </div>

                {avales.length === 0 ? (
                  <p className="text-xs text-red-700 font-medium">
                    No existen otros ahorradores activos disponibles en su caja para fungir como
                    aval.
                  </p>
                ) : (
                  <div className="max-w-md">
                    <label
                      htmlFor="selector-aval"
                      className="block text-xs font-medium text-amber-900 mb-1"
                    >
                      Aval disponible en su caja
                    </label>
                    <select
                      id="selector-aval"
                      value={avalId}
                      disabled={isSubmitting}
                      onChange={(e) => setAvalId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-amber-300 rounded-md shadow-sm text-slate-900 focus:outline-none focus:border-amber-500"
                    >
                      {avales.map((av) => (
                        <option key={av.id} value={av.id}>
                          {av.claveEmpleado} · {av.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {errorSubmit && (
              <div className="flex items-start gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>{errorSubmit}</span>
              </div>
            )}

            {/* Barra de acción para formalizar solicitud */}
            <div className="bg-white border border-slate-200 rounded-md p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <span className="text-xs text-slate-600">
                Plazo de <strong>{simulacion.plazoQuincenas} quincenas</strong> a tasa mensual de{' '}
                <strong className="font-mono">{formatPercent(simulacion.tasaInteresMensual)}</strong>{' '}
                con descuento automático vía nómina.
              </span>

              {!confirmandoSolicitud ? (
                <button
                  type="button"
                  onClick={() => setConfirmandoSolicitud(true)}
                  disabled={isSubmitting || (simulacion.requiereAval && avales.length === 0)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md shadow-sm hover:bg-slate-800 disabled:opacity-50 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Solicitar este préstamo
                </button>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmandoSolicitud(false)}
                    disabled={isSubmitting}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md shadow-sm hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleConfirmarSolicitud()}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-md shadow-sm hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                        Registrando...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Confirmar solicitud
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Tabla de Amortización Simulada */}
            <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Tabla de Amortización Proyectada
                </h3>
                <span className="text-xs text-slate-500 font-mono">
                  {simulacion.amortizaciones.length} pagos quincenales
                </span>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-white border-b border-slate-200">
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
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                    {simulacion.amortizaciones.map((a) => (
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
