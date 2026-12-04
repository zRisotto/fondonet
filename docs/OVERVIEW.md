# FondoNet — Guía Rápida del Proyecto

FondoNet es un sistema de **Caja de Ahorro y Préstamos Multiempresa** pensado para operar con múltiples compañías y cajas de ahorro en una misma plataforma, separando la operación diaria (**MariaDB**) de la capa analítica distribuida (**Trino**).

---

## 1. ¿Cómo funciona el negocio? (El ciclo anual)

El sistema opera en **ciclos anuales del 1 de enero al 31 de diciembre**:

1. **Ahorro quincenal:** Cada quincena (día 15 y último del mes) el trabajador aporta y acumula en tres conceptos:
   - **Ordinario:** Un porcentaje fijo de su salario quincenal (`(salario_base / 2) × porcentaje_ahorro` de su caja).
   - **Patronal:** La empresa aporta **1:1** exactamente la misma cantidad que el ahorro ordinario.
   - **Voluntario:** Una cantidad fija quincenal que el trabajador decide aportar por su cuenta. **No** recibe aportación patronal, pero **sí** genera rendimientos al final del año y cuenta para pedir préstamos.
2. **Liquidación de fin de año (31 de diciembre):** Al cerrar el año se deposita al trabajador activo el **100% de su saldo** (`ordinario + patronal + voluntario + rendimientos`) mediante dispersión bancaria **SPEI**. El **1 de enero** el saldo de ahorro arranca nuevamente en **\$0.00**.

---

## 2. Préstamos internos

Como el ahorro no se puede retirar libremente antes del 31 de diciembre, el préstamo permite al trabajador obtener **liquidez en cualquier momento del año** usando su propio ahorro como respaldo:

- **Límite sin aval (80%):** Puede pedir hasta el **80%** de su ahorro **ordinario + voluntario** acumulado en el año vigente (la aportación patronal no entra en este tope).
- **Con aval:** Si necesita más del 80%, debe indicar un **aval** activo de su misma caja de ahorro.
- **Tasa y pagos:** La tasa es parametrizable por caja entre **1% y 2% mensual**. Se cobra en **cuotas fijas quincenales** calculando el interés sobre **saldo insoluto** (es decir, el interés baja en cada quincena conforme disminuye la deuda, aunque la cuota total sea fija).
- **Cruzan el año:** Si un préstamo se pide en octubre y termina de pagarse al año siguiente, sus cuotas siguen corriendo normalmente aunque el ahorro se haya liquidado en diciembre.

---

## 3. Rendimientos y Cierre Anual

Al final del año, los intereses que pagaron todos los empleados con préstamo en una caja forman la **Bolsa de Excedentes** de esa caja. Esa bolsa se reparte entre los ahorradores de forma proporcional a **cuánto dinero tuvieron ahorrado y durante cuántos días**:

$$\text{Factor} = \frac{\sum (\text{Saldo Diario} \times \text{Días de Permanencia})}{365} \qquad \text{Rendimiento} = \left(\frac{\text{Factor Individual}}{\text{Suma de Factores}}\right) \times \text{Bolsa}$$

- **Simulación:** Permite proyectar en cualquier momento cuánto tocaría de rendimiento y retiro sin modificar la base de datos.
- **Cierre definitivo:** Solo se permite para años ya concluidos (`año < año actual`). Se puede ejecutar manualmente desde el panel Admin o automáticamente mediante un servicio en segundo plano que revisa cada 12 horas si hay años terminados sin cerrar.

---

## 4. Conexión con Nómina (RH) y Banco

FondoNet se comunica con Recursos Humanos y el banco mediante archivos planos en un ciclo quincenal:

- **Entrada (RH → FondoNet, `.csv` o `.xlsx`):** RH sube las incidencias de la quincena (`ClaveEmpleado`, `Fecha`, `TipoMovimiento`, `SalarioBase`):
  - `ALTA`: Reactiva al trabajador (`ACTIVO`) y actualiza su salario.
  - `INCAPACIDAD` / `LICENCIA`: Lo pasa a `LICENCIA`; mientras esté así no se le descuentan aportaciones en nómina ni puede pedir préstamos.
  - `BAJA`: Lo pasa a `INACTIVO` y **calcula automáticamente su saldo acumulado hasta ese día** para generar un `RETIRO` por el 100% de su dinero (no pierde lo ahorrado, solo ya no participa en los rendimientos de fin de año).
- **Salida a RH (FondoNet → RH, `.csv`):** Archivo quincenal con `ClaveEmpleado`, `DescuentoAhorroOrdinario`, `DescuentoAhorroVoluntario`, `CuotaAmortizacionPrestamo` y `TotalDeduccion` para que RH aplique los descuentos en la nómina.
- **Salida al Banco (FondoNet → Banco, `.txt` SPEI):** Archivo delimitado por `|` (`CuentaRetiro|CLABE_Destino|MontoTotal|NombreBeneficiario|Concepto`) para dispersar los retiros del cierre anual.

---

## 5. Arquitectura Técnica y Rol de Trino

Todo corre en **Docker Compose** sobre una misma red (`fondonet-net`):

| Servicio | Tecnología | Rol en el sistema |
| :--- | :--- | :--- |
| **Base transaccional (OLTP)** | MariaDB 11 | Guarda empresas, cajas, ahorradores, movimientos, préstamos, amortizaciones y usuarios. |
| **Motor analítico (OLAP)** | Trino 440 | Se conecta a MariaDB por JDBC (`trino/etc/catalog/mariadb.properties`) para ejecutar consultas analíticas sin cargar la operación diaria y dejando la arquitectura lista para federar múltiples bases de datos heterogéneas sin ETL. |
| **Backend** | ASP.NET Core 8 (Clean Architecture) | Expone la API REST con JWT (`Admin` y `Ahorrador`), reglas financieras en `decimal` y servicio de cierre anual. |
| **Frontend** | React 18 + TypeScript + Tailwind | Interfaz web para login y panel de administración (préstamos, nómina, rendimientos y SPEI). |

### Las 5 consultas analíticas en Trino (`db/queries/`)
Son scripts SQL pensados para ejecutarse directamente sobre Trino (`mariadb.fondonet.*`) desde DBeaver o el CLI de Trino:
1. `01_censo_ahorradores.sql`: Listado global de ahorradores, estatus, caja y empresa.
2. `02_bajas_ciclo.sql`: Ahorradores dados de baja y monto liquidado en su retiro.
3. `03_edades_ahorradores.sql`: Edad calculada de cada ahorrador a partir de su fecha de nacimiento.
4. `04_prestamos_por_anio.sql`: Préstamos otorgados en un año fiscal, incluyendo su aval si aplica.
5. `05_utilidades_y_balances.sql`: Balance anual por ahorrador activo (aportaciones, amortizaciones pagadas, rendimientos y retiros).

---

## 6. Accesos rápidos para probar

- **Levantar todo:** `docker compose up -d --build`
- **Frontend:** `http://localhost:5173`
- **Swagger (API):** `http://localhost:5000/swagger`
- **Trino:** `http://localhost:8080`
- **Cuentas demo:** `admin` / `Admin123!` · Ahorradores (`ana`, `carlos`, `lucia`, `jorge`, `sofia`) / `Ahorrador123!`
