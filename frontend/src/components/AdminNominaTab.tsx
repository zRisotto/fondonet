import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Loader2,
  Search,
} from 'lucide-react'
import { api, formatCurrency } from '../services/api'
import type {
  CajaAhorroResumenDto,
  IncidenciaNominaDto,
  ResultadoImportacionNomina,
} from '../types'

interface QuincenaOption {
  value: string
  label: string
}

const MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
]

function generarQuincenasAnio(anio: number): QuincenaOption[] {
  const opciones: QuincenaOption[] = []
  for (let mes = 1; mes <= 12; mes++) {
    const mm = String(mes).padStart(2, '0')
    const ultimoDia = new Date(anio, mes, 0).getDate()
    const nombreMes = MESES_CORTOS[mes - 1]
    opciones.push({
      value: `${anio}-${mm}-15`,
      label: `${anio}-${mm}-15 · 1ª quincena ${nombreMes}`,
    })
    opciones.push({
      value: `${anio}-${mm}-${ultimoDia}`,
      label: `${anio}-${mm}-${ultimoDia} · 2ª quincena ${nombreMes}`,
    })
  }
  return opciones
}

function obtenerQuincenaInicial(anio: number): string {
  const opciones = generarQuincenasAnio(anio)
  const hoyIso = new Date().toISOString().slice(0, 10)
  const pasadas = opciones.filter((q) => q.value <= hoyIso)
  if (pasadas.length > 0) {
    return pasadas[pasadas.length - 1].value
  }
  return opciones[0].value
}

export function AdminNominaTab() {
  const anioActual = new Date().getFullYear()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [cajas, setCajas] = useState<CajaAhorroResumenDto[]>([])
  const [isLoadingCajas, setIsLoadingCajas] = useState<boolean>(true)
  const [errorCajas, setErrorCajas] = useState<string | null>(null)

  // Estado para importación de incidencias (.csv / .xlsx)
  const [cajaImportId, setCajaImportId] = useState<string>('')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [isImporting, setIsImporting] = useState<boolean>(false)
  const [errorImport, setErrorImport] = useState<string | null>(null)
  const [resultadoImport, setResultadoImport] = useState<ResultadoImportacionNomina | null>(null)

  // Estado para layout de descuentos de nómina
  const [cajaLayoutId, setCajaLayoutId] = useState<string>('')
  const [anioQuincena, setAnioQuincena] = useState<number>(anioActual)
  const [quincena, setQuincena] = useState<string>(() => obtenerQuincenaInicial(anioActual))
  const [incidencias, setIncidencias] = useState<IncidenciaNominaDto[] | null>(null)
  const [isLoadingLayout, setIsLoadingLayout] = useState<boolean>(false)
  const [isDownloadingLayout, setIsDownloadingLayout] = useState<boolean>(false)
  const [errorLayout, setErrorLayout] = useState<string | null>(null)
  const [archivoDescargado, setArchivoDescargado] = useState<string | null>(null)

  const quincenasDisponibles = useMemo(
    () => generarQuincenasAnio(anioQuincena),
    [anioQuincena],
  )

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
          const primera = String(lista[0].id)
          setCajaImportId(primera)
          setCajaLayoutId(primera)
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

  function handleAnioQuincenaChange(nuevoAnio: number) {
    setAnioQuincena(nuevoAnio)
    const nuevasOpciones = generarQuincenasAnio(nuevoAnio)
    setQuincena(nuevasOpciones[nuevasOpciones.length - 1].value)
    setIncidencias(null)
    setArchivoDescargado(null)
    setErrorLayout(null)
  }

  async function handleImportSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!cajaImportId) {
      setErrorImport('Seleccione una caja de ahorro.')
      return
    }
    if (!archivo) {
      setErrorImport('Seleccione un archivo .csv o .xlsx para importar.')
      return
    }

    setIsImporting(true)
    setErrorImport(null)
    setResultadoImport(null)
    try {
      const res = await api.importarNomina(Number(cajaImportId), archivo)
      setResultadoImport(res)
      setArchivo(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (err) {
      setErrorImport(
        err instanceof Error ? err.message : 'Error al procesar el archivo de nómina.',
      )
    } finally {
      setIsImporting(false)
    }
  }

  async function handleConsultarLayout() {
    if (!cajaLayoutId || !quincena) {
      setErrorLayout('Seleccione una caja de ahorro y una quincena.')
      return
    }

    setIsLoadingLayout(true)
    setErrorLayout(null)
    setArchivoDescargado(null)
    try {
      const data = await api.obtenerIncidenciasNomina(Number(cajaLayoutId), quincena)
      setIncidencias(data)
    } catch (err) {
      setErrorLayout(
        err instanceof Error ? err.message : 'Error al consultar el layout de nómina.',
      )
    } finally {
      setIsLoadingLayout(false)
    }
  }

  async function handleDescargarLayout() {
    if (!cajaLayoutId || !quincena) {
      setErrorLayout('Seleccione una caja de ahorro y una quincena.')
      return
    }

    setIsDownloadingLayout(true)
    setErrorLayout(null)
    setArchivoDescargado(null)
    try {
      const filename = await api.descargarIncidenciasNomina(Number(cajaLayoutId), quincena)
      setArchivoDescargado(filename)
    } catch (err) {
      setErrorLayout(
        err instanceof Error ? err.message : 'Error al descargar el archivo de nómina.',
      )
    } finally {
      setIsDownloadingLayout(false)
    }
  }

  if (isLoadingCajas) {
    return (
      <div className="bg-white border border-slate-200 shadow-sm rounded-md p-8 flex items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
        <span>Cargando catálogo de cajas de ahorro...</span>
      </div>
    )
  }

  if (errorCajas) {
    return (
      <div className="flex items-center gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
        <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
        <span>{errorCajas}</span>
      </div>
    )
  }

  if (cajas.length === 0) {
    return (
      <div className="bg-white border border-slate-200 shadow-sm rounded-md p-8 text-center text-xs text-slate-500">
        No hay cajas de ahorro activas registradas.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Sección 1: Importación de Altas, Bajas e Incidencias */}
      <section className="bg-white border border-slate-200 shadow-sm rounded-md overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <FileUp className="w-4 h-4 text-slate-700" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-slate-900">
              Importación de Incidencias de Nómina
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Sincronice movimientos de personal (<code className="text-slate-700">.csv</code> o{' '}
            <code className="text-slate-700">.xlsx</code>) con columnas:{' '}
            <code className="text-slate-700">
              ClaveEmpleado, Fecha, TipoMovimiento, SalarioBase
            </code>
            .
          </p>
        </div>

        <form onSubmit={handleImportSubmit} className="p-4 space-y-4" noValidate>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label
                htmlFor="caja-import"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Caja de Ahorro
              </label>
              <select
                id="caja-import"
                value={cajaImportId}
                onChange={(e) => setCajaImportId(e.target.value)}
                disabled={isImporting}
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
                htmlFor="archivo-nomina"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Archivo (.csv o .xlsx)
              </label>
              <input
                ref={fileInputRef}
                id="archivo-nomina"
                type="file"
                accept=".csv,.xlsx"
                disabled={isImporting}
                onChange={(e) => {
                  const selected = e.target.files?.[0] ?? null
                  setArchivo(selected)
                  setErrorImport(null)
                }}
                className="w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
              />
            </div>

            <div className="flex md:justify-end">
              <button
                type="submit"
                disabled={isImporting || !archivo}
                className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md shadow-sm hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                    Procesando...
                  </>
                ) : (
                  <>
                    <FileUp className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Procesar archivo
                  </>
                )}
              </button>
            </div>
          </div>

          {errorImport && (
            <div className="flex items-start gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{errorImport}</span>
            </div>
          )}
        </form>

        {resultadoImport && (
          <div className="border-t border-slate-200 p-4 bg-slate-50/50 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-md p-3">
                <span className="text-xs text-slate-500 block">Archivo procesado</span>
                <span className="text-xs font-medium text-slate-900 truncate block mt-0.5">
                  {resultadoImport.nombreArchivo}
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-md p-3">
                <span className="text-xs text-slate-500 block">Renglones leídos</span>
                <span className="text-sm font-semibold font-mono text-slate-900 mt-0.5 block">
                  {resultadoImport.renglonesLeidos}
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-md p-3">
                <span className="text-xs text-slate-500 block">Cambios aplicados</span>
                <span className="text-sm font-semibold font-mono text-emerald-700 mt-0.5 block">
                  {resultadoImport.renglonesAplicados}
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-md p-3">
                <span className="text-xs text-slate-500 block">Renglones con error</span>
                <span
                  className={`text-sm font-semibold font-mono mt-0.5 block ${
                    resultadoImport.errores.length > 0 ? 'text-red-700' : 'text-slate-700'
                  }`}
                >
                  {resultadoImport.errores.length}
                </span>
              </div>
            </div>

            {resultadoImport.errores.length > 0 && (
              <div className="bg-white border border-red-200 rounded-md overflow-hidden">
                <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-700" strokeWidth={1.75} />
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-red-800">
                    Errores por renglón
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50">
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 w-28">
                          Renglón
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                          Detalle del error
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs">
                      {resultadoImport.errores.map((err, idx) => (
                        <tr key={`${err.renglon}-${idx}`} className="hover:bg-red-50/30">
                          <td className="py-2.5 px-4 font-mono font-medium text-red-700">
                            Línea {err.renglon}
                          </td>
                          <td className="py-2.5 px-4 text-slate-800">{err.mensaje}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" strokeWidth={1.75} />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Actualizaciones aplicadas a ahorradores
                </h3>
              </div>
              {resultadoImport.cambios.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Ningún registro válido aplicó cambios en esta importación.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50">
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                          Renglón
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                          Clave Empleado
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                          Movimiento
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                          Transición de Estatus
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Salario Base Mensual
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                      {resultadoImport.cambios.map((c) => (
                        <tr key={`${c.renglon}-${c.ahorradorId}`} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-4 font-mono text-slate-500">Línea {c.renglon}</td>
                          <td className="py-2.5 px-4 font-mono font-medium text-slate-900">
                            {c.claveEmpleado}
                          </td>
                          <td className="py-2.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                              {c.tipoMovimiento}
                            </span>
                          </td>
                          <td className="py-2.5 px-4">
                            <span className="inline-flex items-center gap-1.5 font-mono">
                              <span className="text-slate-500">{c.estatusAnterior}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                              <span className="font-semibold text-slate-900">{c.estatusNuevo}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono text-slate-900">
                            {formatCurrency(c.salarioBase)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Sección 2: Layout de Salida de Descuentos Quincenales para Nómina */}
      <section className="bg-white border border-slate-200 shadow-sm rounded-md overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-slate-700" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-slate-900">
              Layout de Descuentos para Nómina
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Genere y descargue el archivo plano de deducciones quincenales (ahorro ordinario,
            voluntario y amortización de préstamos).
          </p>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div>
              <label
                htmlFor="caja-layout-nomina"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Caja de Ahorro
              </label>
              <select
                id="caja-layout-nomina"
                value={cajaLayoutId}
                onChange={(e) => {
                  setCajaLayoutId(e.target.value)
                  setIncidencias(null)
                  setArchivoDescargado(null)
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md shadow-sm text-slate-800 focus:outline-none focus:border-slate-400"
              >
                {cajas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="anio-quincena"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Ejercicio
              </label>
              <select
                id="anio-quincena"
                value={anioQuincena}
                onChange={(e) => handleAnioQuincenaChange(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md shadow-sm text-slate-800 focus:outline-none focus:border-slate-400"
              >
                {[anioActual - 1, anioActual, anioActual + 1].map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="selector-quincena"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Quincena de corte
              </label>
              <select
                id="selector-quincena"
                value={quincena}
                onChange={(e) => {
                  setQuincena(e.target.value)
                  setIncidencias(null)
                  setArchivoDescargado(null)
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md shadow-sm text-slate-800 focus:outline-none focus:border-slate-400"
              >
                {quincenasDisponibles.map((q) => (
                  <option key={q.value} value={q.value}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleConsultarLayout()}
                disabled={isLoadingLayout || isDownloadingLayout}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md shadow-sm hover:bg-slate-50 disabled:opacity-50"
              >
                {isLoadingLayout ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Search className="w-3.5 h-3.5" strokeWidth={1.75} />
                )}
                Vista previa
              </button>

              <button
                type="button"
                onClick={() => void handleDescargarLayout()}
                disabled={isDownloadingLayout || isLoadingLayout}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-md shadow-sm hover:bg-slate-800 disabled:opacity-50"
              >
                {isDownloadingLayout ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                )}
                Descargar CSV
              </button>
            </div>
          </div>

          {errorLayout && (
            <div className="flex items-start gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{errorLayout}</span>
            </div>
          )}

          {archivoDescargado && (
            <div className="flex items-center gap-2 p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>
                Archivo descargado correctamente:{' '}
                <strong className="font-mono">{archivoDescargado}</strong>
              </span>
            </div>
          )}

          {isLoadingLayout ? (
            <div className="p-6 flex items-center justify-center gap-2 text-xs text-slate-500 border border-slate-200 rounded-md">
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
              <span>Generando vista previa de deducciones...</span>
            </div>
          ) : incidencias !== null ? (
            incidencias.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 border border-slate-200 rounded-md">
                No existen ahorradores activos con deducciones para la caja y quincena
                seleccionadas.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50">
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500">
                          Clave Empleado
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Ahorro Ordinario
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Ahorro Voluntario
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Cuota Préstamo
                        </th>
                        <th className="py-2.5 px-4 text-xs uppercase font-medium text-slate-500 text-right">
                          Total Deducción
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                      {incidencias.map((fila) => (
                        <tr key={fila.claveEmpleado} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-4 font-mono font-medium text-slate-900">
                            {fila.claveEmpleado}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono">
                            {formatCurrency(fila.descuentoAhorroOrdinario)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono">
                            {formatCurrency(fila.descuentoAhorroVoluntario)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono">
                            {formatCurrency(fila.cuotaAmortizacionPrestamo)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900">
                            {formatCurrency(fila.totalDeduccion)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          ) : null}
        </div>
      </section>
    </div>
  )
}
