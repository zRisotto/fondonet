import { useEffect, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calculator,
  CheckCircle2,
  Download,
  Lock,
  Loader2,
  Search,
  Send,
  TrendingUp,
} from 'lucide-react'
import { api, formatCurrency } from '../services/api'
import type {
  CajaAhorroResumenDto,
  DispersionSpeiDto,
  EstatusCierreDto,
  ResultadoCierreAnualDto,
} from '../types'

export function AdminRendimientosTab() {
  const anioActual = new Date().getFullYear()

  const [cajas, setCajas] = useState<CajaAhorroResumenDto[]>([])
  const [isLoadingCajas, setIsLoadingCajas] = useState<boolean>(true)
  const [errorCajas, setErrorCajas] = useState<string | null>(null)

  // Estado de cierre anual y simulación de rendimientos
  const [anioCierre, setAnioCierre] = useState<number>(anioActual)
  const [estatusCierre, setEstatusCierre] = useState<EstatusCierreDto | null>(null)
  const [isLoadingEstatus, setIsLoadingEstatus] = useState<boolean>(true)
  const [isSimulating, setIsSimulating] = useState<boolean>(false)
  const [isExecutingClose, setIsExecutingClose] = useState<boolean>(false)
  const [confirmandoCierre, setConfirmandoCierre] = useState<boolean>(false)
  const [errorCierre, setErrorCierre] = useState<string | null>(null)
  const [resultadoCierre, setResultadoCierre] = useState<ResultadoCierreAnualDto | null>(null)

  // Estado de layout bancario SPEI
  const [cajaSpeiId, setCajaSpeiId] = useState<string>('')
  const [anioSpei, setAnioSpei] = useState<number>(anioActual - 1)
  const [dispersiones, setDispersiones] = useState<DispersionSpeiDto[] | null>(null)
  const [isLoadingSpei, setIsLoadingSpei] = useState<boolean>(false)
  const [isDownloadingSpei, setIsDownloadingSpei] = useState<boolean>(false)
  const [errorSpei, setErrorSpei] = useState<string | null>(null)
  const [archivoSpeiDescargado, setArchivoSpeiDescargado] = useState<string | null>(null)

  useEffect(() => {
    let cancelado = false
    async function cargarCajas() {
      setIsLoadingCajas(true)
      setErrorCajas(null)
      try {
        const lista = await api.listarCajas()
        if (cancelado) return
        setCajas(lista)
        if (lista.length > 0) {
          setCajaSpeiId(String(lista[0].id))
        }
      } catch (err) {
        if (!cancelado) {
          setErrorCajas(
            err instanceof Error ? err.message : 'No se pudieron cargar las cajas de ahorro.',
          )
        }
      } finally {
        if (!cancelado) {
          setIsLoadingCajas(false)
        }
      }
    }
    void cargarCajas()
    return () => {
      cancelado = true
    }
  }, [])

  useEffect(() => {
    let cancelado = false
    async function consultarEstatus() {
      setIsLoadingEstatus(true)
      setErrorCierre(null)
      setConfirmandoCierre(false)
      setResultadoCierre(null)
      try {
        const est = await api.obtenerEstatusCierre(anioCierre)
        if (!cancelado) {
          setEstatusCierre(est)
        }
      } catch (err) {
        if (!cancelado) {
          setErrorCierre(
            err instanceof Error
              ? err.message
              : 'No se pudo verificar el estatus del ejercicio.',
          )
        }
      } finally {
        if (!cancelado) {
          setIsLoadingEstatus(false)
        }
      }
    }
    void consultarEstatus()
    return () => {
      cancelado = true
    }
  }, [anioCierre])

  async function handleSimular() {
    setIsSimulating(true)
    setErrorCierre(null)
    setConfirmandoCierre(false)
    try {
      const res = await api.ejecutarCierre(anioCierre, true)
      setResultadoCierre(res)
    } catch (err) {
      setErrorCierre(
        err instanceof Error ? err.message : 'Error al simular el reparto de rendimientos.',
      )
    } finally {
      setIsSimulating(false)
    }
  }

  async function handleEjecutarCierreDefinitivo() {
    setIsExecutingClose(true)
    setErrorCierre(null)
    try {
      const res = await api.ejecutarCierre(anioCierre, false)
      setResultadoCierre(res)
      setEstatusCierre({ anio: anioCierre, cerrado: true })
      setConfirmandoCierre(false)
      setAnioSpei(anioCierre)
      setDispersiones(null)
    } catch (err) {
      setErrorCierre(
        err instanceof Error ? err.message : 'Error al ejecutar el cierre anual definitivo.',
      )
    } finally {
      setIsExecutingClose(false)
    }
  }

  async function handleConsultarSpei() {
    if (!cajaSpeiId) {
      setErrorSpei('Seleccione una caja de ahorro.')
      return
    }

    setIsLoadingSpei(true)
    setErrorSpei(null)
    setArchivoSpeiDescargado(null)
    try {
      const data = await api.obtenerDispersionSpei(Number(cajaSpeiId), anioSpei)
      setDispersiones(data)
    } catch (err) {
      setErrorSpei(
        err instanceof Error ? err.message : 'Error al consultar la dispersión SPEI.',
      )
    } finally {
      setIsLoadingSpei(false)
    }
  }

  async function handleDescargarSpei() {
    if (!cajaSpeiId) {
      setErrorSpei('Seleccione una caja de ahorro.')
      return
    }

    setIsDownloadingSpei(true)
    setErrorSpei(null)
    setArchivoSpeiDescargado(null)
    try {
      const filename = await api.descargarDispersionSpei(Number(cajaSpeiId), anioSpei)
      setArchivoSpeiDescargado(filename)
    } catch (err) {
      setErrorSpei(
        err instanceof Error ? err.message : 'Error al descargar el layout SPEI.',
      )
    } finally {
      setIsDownloadingSpei(false)
    }
  }

  const esAnioEnCursoOFuturo = anioCierre >= anioActual
  const yaCerrado = Boolean(estatusCierre?.cerrado || resultadoCierre?.yaCerrado)
  const simulacionVigente = resultadoCierre !== null && resultadoCierre.anio === anioCierre
  const puedeEjecutarCierreReal =
    !esAnioEnCursoOFuturo &&
    !yaCerrado &&
    simulacionVigente &&
    !isLoadingEstatus &&
    !isSimulating &&
    !isExecutingClose

  return (
    <div className="space-y-6">
      {/* Sección 1: Simulación y Cierre Anual de Rendimientos */}
      <section className="bg-white border border-slate-200 shadow-sm rounded-md overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-slate-700" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold text-slate-900">
                Distribución de Rendimientos y Cierre Anual
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Reparto proporcional por saldo promedio diario ponderado sobre la bolsa de
              intereses cobrados en el ejercicio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="anio-cierre" className="text-xs font-medium text-slate-600">
              Ejercicio:
            </label>
            <select
              id="anio-cierre"
              value={anioCierre}
              onChange={(e) => setAnioCierre(Number(e.target.value))}
              disabled={isSimulating || isExecutingClose}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md shadow-sm text-slate-800 focus:outline-none focus:border-slate-400"
            >
              {[anioActual, anioActual - 1, anioActual - 2].map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            {isLoadingEstatus ? (
              <span className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                Verificando...
              </span>
            ) : yaCerrado ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                <Lock className="w-3 h-3" strokeWidth={1.75} />
                Ejercicio cerrado
              </span>
            ) : esAnioEnCursoOFuturo ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                Ciclo en curso
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                Abierto para cierre
              </span>
            )}
          </div>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-md p-3">
            <div className="text-xs text-slate-600">
              {esAnioEnCursoOFuturo ? (
                <span>
                  El ejercicio <strong>{anioCierre}</strong> sigue en curso: puede ejecutar la{' '}
                  <strong>simulación</strong> en cualquier momento, pero el cierre definitivo
                  permanece deshabilitado hasta que concluya el año.
                </span>
              ) : yaCerrado ? (
                <span>
                  El ejercicio <strong>{anioCierre}</strong> ya fue cerrado y liquidado. Puede
                  ejecutar la simulación para consultar el desglose histórico.
                </span>
              ) : !simulacionVigente ? (
                <span>
                  Ejecute primero la <strong>simulación</strong> del ejercicio{' '}
                  <strong>{anioCierre}</strong> para revisar las cifras antes de habilitar el
                  cierre definitivo.
                </span>
              ) : (
                <span>
                  Simulación verificada. Ya puede proceder con el cierre anual definitivo si
                  los montos son correctos.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleSimular()}
                disabled={isSimulating || isExecutingClose || isLoadingEstatus}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md shadow-sm hover:bg-slate-50 disabled:opacity-50"
              >
                {isSimulating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                    Simulando...
                  </>
                ) : (
                  <>
                    <Calculator className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Simular rendimientos
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setConfirmandoCierre(true)}
                disabled={!puedeEjecutarCierreReal}
                title={
                  esAnioEnCursoOFuturo
                    ? 'No se puede cerrar un ejercicio en curso'
                    : yaCerrado
                      ? 'El ejercicio ya está cerrado'
                      : !simulacionVigente
                        ? 'Ejecute primero la simulación del ejercicio'
                        : 'Ejecutar cierre anual definitivo'
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-md shadow-sm hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                Ejecutar cierre definitivo
              </button>
            </div>
          </div>

          {confirmandoCierre && puedeEjecutarCierreReal && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-md space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
                <div className="text-xs text-amber-900 space-y-1">
                  <p className="font-semibold">
                    Confirmación requerida · Cierre definitivo del ejercicio {anioCierre}
                  </p>
                  <p className="text-amber-800">
                    Esta operación registrará los movimientos de{' '}
                    <strong>RENDIMIENTO</strong> y <strong>RETIRO</strong> al{' '}
                    <span className="font-mono">{anioCierre}-12-31</span> para todos los
                    ahorradores activos, dejando el saldo del ciclo en{' '}
                    <span className="font-mono">{formatCurrency(0)}</span> y habilitando el
                    layout de dispersión SPEI. Esta acción no se puede revertir.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmandoCierre(false)}
                  disabled={isExecutingClose}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md shadow-sm hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleEjecutarCierreDefinitivo()}
                  disabled={isExecutingClose}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-amber-700 rounded-md shadow-sm hover:bg-amber-800 disabled:opacity-50"
                >
                  {isExecutingClose ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                      Aplicando cierre...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Confirmar cierre {anioCierre}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {errorCierre && (
            <div className="flex items-start gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{errorCierre}</span>
            </div>
          )}

          {resultadoCierre && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                  <span className="text-xs text-slate-500 block">Modo de ejecución</span>
                  <span className="text-xs font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-1.5">
                    {resultadoCierre.simulacion ? (
                      <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-800">
                        Simulación (sin persistir)
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                        Cierre definitivo aplicado
                      </span>
                    )}
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                  <span className="text-xs text-slate-500 block">
                    Bolsa global de intereses ({resultadoCierre.anio})
                  </span>
                  <span className="text-sm font-semibold font-mono text-slate-900 mt-0.5 block">
                    {formatCurrency(resultadoCierre.totalBolsa)}
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                  <span className="text-xs text-slate-500 block">
                    Total rendimientos distribuidos
                  </span>
                  <span className="text-sm font-semibold font-mono text-emerald-700 mt-0.5 block">
                    {formatCurrency(resultadoCierre.totalRendimientos)}
                  </span>
                </div>
              </div>

              {resultadoCierre.cajas.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-slate-200 rounded-md">
                  No se encontraron cajas de ahorro para calcular rendimientos.
                </div>
              ) : (
                <div className="space-y-4">
                  {resultadoCierre.cajas.map((caja) => (
                    <div
                      key={caja.cajaAhorroId}
                      className="border border-slate-200 rounded-md overflow-hidden"
                    >
                      <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-slate-600" strokeWidth={1.75} />
                          <h3 className="text-xs font-semibold text-slate-900">
                            {caja.nombreCaja}
                          </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <span className="text-slate-600">
                            Bolsa:{' '}
                            <strong className="font-mono text-slate-900">
                              {formatCurrency(caja.bolsa)}
                            </strong>
                          </span>
                          <span className="text-slate-600">
                            Suma factores:{' '}
                            <strong className="font-mono text-slate-900">
                              {formatCurrency(caja.sumaFactores)}
                            </strong>
                          </span>
                          <span className="text-slate-600">
                            Rendimientos:{' '}
                            <strong className="font-mono text-emerald-700">
                              {formatCurrency(caja.totalRendimientos)}
                            </strong>
                          </span>
                          <span className="text-slate-600">
                            Liquidación total:{' '}
                            <strong className="font-mono text-slate-900">
                              {formatCurrency(caja.totalRetiros)}
                            </strong>
                          </span>
                        </div>
                      </div>

                      {caja.ahorradores.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500">
                          Esta caja no cuenta con ahorradores registrados.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-slate-200 bg-white">
                                <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 w-20">
                                  ID
                                </th>
                                <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                                  Ahorrador
                                </th>
                                <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                                  Factor Ponderado
                                </th>
                                <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                                  Rendimiento Asignado
                                </th>
                                <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                                  Retiro de Cierre
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                              {caja.ahorradores.map((ah) => (
                                <tr key={ah.ahorradorId} className="hover:bg-slate-50/80">
                                  <td className="py-2.5 px-4 font-mono text-slate-500">
                                    #{ah.ahorradorId}
                                  </td>
                                  <td className="py-2.5 px-4 font-medium text-slate-900">
                                    {ah.nombre}
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-mono">
                                    {formatCurrency(ah.factor)}
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-mono font-medium text-emerald-700">
                                    {formatCurrency(ah.rendimiento)}
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900">
                                    {formatCurrency(ah.retiro)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Sección 2: Layout Bancario de Dispersión SPEI */}
      <section className="bg-white border border-slate-200 shadow-sm rounded-md overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-slate-700" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-slate-900">
              Layout Bancario de Dispersión SPEI
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Genere y descargue el archivo delimitado por pipes (<code className="text-slate-700">|</code>)
            con la dispersión anual de ahorro y rendimientos para ejercicios cerrados.
          </p>
        </div>

        <div className="p-4 space-y-4">
          {isLoadingCajas ? (
            <div className="p-4 flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
              <span>Cargando cajas de ahorro...</span>
            </div>
          ) : errorCajas ? (
            <div className="flex items-center gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{errorCajas}</span>
            </div>
          ) : cajas.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">No hay cajas de ahorro disponibles.</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label
                    htmlFor="caja-spei"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Caja de Ahorro
                  </label>
                  <select
                    id="caja-spei"
                    value={cajaSpeiId}
                    onChange={(e) => {
                      setCajaSpeiId(e.target.value)
                      setDispersiones(null)
                      setArchivoSpeiDescargado(null)
                    }}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md shadow-sm text-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    {cajas.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} ({c.empresaNombre})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="anio-spei"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Ejercicio liquidado
                  </label>
                  <select
                    id="anio-spei"
                    value={anioSpei}
                    onChange={(e) => {
                      setAnioSpei(Number(e.target.value))
                      setDispersiones(null)
                      setArchivoSpeiDescargado(null)
                    }}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md shadow-sm text-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    {[anioActual - 1, anioActual, anioActual - 2].map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleConsultarSpei()}
                    disabled={isLoadingSpei || isDownloadingSpei}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md shadow-sm hover:bg-slate-50 disabled:opacity-50"
                  >
                    {isLoadingSpei ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                    ) : (
                      <Search className="w-3.5 h-3.5" strokeWidth={1.75} />
                    )}
                    Vista previa
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDescargarSpei()}
                    disabled={isDownloadingSpei || isLoadingSpei}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-md shadow-sm hover:bg-slate-800 disabled:opacity-50"
                  >
                    {isDownloadingSpei ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                    ) : (
                      <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                    )}
                    Descargar SPEI
                  </button>
                </div>
              </div>

              {errorSpei && (
                <div className="flex items-start gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>{errorSpei}</span>
                </div>
              )}

              {archivoSpeiDescargado && (
                <div className="flex items-center gap-2 p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md">
                  <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>
                    Layout SPEI descargado correctamente:{' '}
                    <strong className="font-mono">{archivoSpeiDescargado}</strong>
                  </span>
                </div>
              )}

              {isLoadingSpei ? (
                <div className="p-6 flex items-center justify-center gap-2 text-xs text-slate-500 border border-slate-200 rounded-md">
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                  <span>Consultando movimientos de dispersión SPEI...</span>
                </div>
              ) : dispersiones !== null ? (
                dispersiones.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 border border-slate-200 rounded-md">
                    No existen movimientos de liquidación anual para la caja seleccionada en el
                    ejercicio {anioSpei} (verifique que el ejercicio haya sido cerrado).
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-md overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50">
                            <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                              Cuenta Retiro
                            </th>
                            <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                              CLABE Destino
                            </th>
                            <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                              Beneficiario
                            </th>
                            <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                              Concepto
                            </th>
                            <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                              Monto Total
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                          {dispersiones.map((fila) => (
                            <tr key={fila.clabeDestino} className="hover:bg-slate-50/80">
                              <td className="py-2.5 px-4 font-mono text-slate-600">
                                {fila.cuentaRetiro}
                              </td>
                              <td className="py-2.5 px-4 font-mono font-medium text-slate-900">
                                {fila.clabeDestino}
                              </td>
                              <td className="py-2.5 px-4 font-medium text-slate-900">
                                {fila.nombreBeneficiario}
                              </td>
                              <td className="py-2.5 px-4 text-slate-600">{fila.concepto}</td>
                              <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900">
                                {formatCurrency(fila.montoTotal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              ) : null}
            </>
          )}
        </div>
      </section>
    </div>
  )
}
