# FondoNet — Caja de Ahorro Multiempresa

Sistema integral de administración de cajas de ahorro y préstamos internos multiempresa, con cierre anual por saldo promedio diario ponderado, generación de layouts de nómina/SPEI y motor de consultas analíticas distribuidas con Trino.

## Stack Tecnológico

- **Backend:** ASP.NET Core 8 Web API, Entity Framework Core + Pomelo, autenticación JWT (`Admin` / `Ahorrador`).
- **Base de Datos Transaccional:** MariaDB 11 (esquema relacional multiempresa y datos semilla de los ciclos 2025 cerrado y 2026 activo).
- **Motor Analítico (OLAP):** Trino 440 conectado vía catálogo JDBC (`mariadb.fondonet`).
- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + `lucide-react`.
- **Infraestructura:** Docker Compose sobre una red bridge común (`fondonet-net`).

## Despliegue Rápido

Requisitos: **Docker** y **Docker Compose**.

```bash
# Construir imágenes y levantar todos los contenedores en segundo plano
docker compose up -d --build

# Verificar que los 4 servicios estén en estado "healthy"
docker compose ps
```

> Si desea reiniciar la base de datos desde cero con los scripts de `db/`:
> ```bash
> docker compose down -v && docker compose up -d --build
> ```

## Servicios y Puertos Expuestos

| Servicio | Contenedor | URL Local (Host) | Resolución Interna (Docker) |
| :--- | :--- | :--- | :--- |
| **Frontend Web** | `fondonet-frontend` | `http://localhost:5173` | `frontend:5173` |
| **Backend API / Swagger** | `fondonet-backend` | `http://localhost:5000/swagger` | `backend:5000` |
| **Trino Coordinator** | `fondonet-trino` | `http://localhost:8080` | `trino:8080` |
| **MariaDB 11** | `fondonet-mariadb` | `localhost:3307` | `mariadb:3306` |

## Credenciales de Demostración

| Usuario | Contraseña | Rol | Caja / Estatus en Seed |
| :--- | :--- | :--- | :--- |
| `admin` | `Admin123!` | `Admin` | Acceso global a todas las empresas y cajas |
| `ana` | `Ahorrador123!` | `Ahorrador` | Caja de Ahorro Bajío (`EMP-001`, Activo) |
| `carlos` | `Ahorrador123!` | `Ahorrador` | Caja de Ahorro Bajío (`EMP-002`, Activo) |
| `lucia` | `Ahorrador123!` | `Ahorrador` | Caja de Ahorro Bajío (`EMP-003`, Activo) |
| `jorge` | `Ahorrador123!` | `Ahorrador` | Caja de Ahorro Norte (`EMP-101`, Activo) |
| `sofia` | `Ahorrador123!` | `Ahorrador` | Caja de Ahorro Norte (`EMP-102`, Activo) |

Para probar la **importación de incidencias de nómina** desde el panel `Admin`, puede subir el archivo de prueba incluido en `docs/ejemplos/nomina_ejemplo.csv` (contiene una incapacidad válida y un renglón con error de validación).

## Ejecución de las 5 Consultas Analíticas en Trino

Las consultas requeridas se encuentran en `db/queries/` apuntando al catálogo `mariadb.fondonet`:

1. `db/queries/01_censo_ahorradores.sql` — Censo global de ahorradores, estatus actual, caja y empresa.
2. `db/queries/02_bajas_ciclo.sql` — Ahorradores dados de baja laboral y monto liquidado.
3. `db/queries/03_edades_ahorradores.sql` — Ahorradores con edad calculada a partir de `fecha_nacimiento`.
4. `db/queries/04_prestamos_por_anio.sql` — Préstamos registrados en un año fiscal `X` (editable en el CTE `params` al inicio del archivo).
5. `db/queries/05_utilidades_y_balances.sql` — Balance anual de aportaciones, amortizaciones y utilidad neta por rendimientos en un año `X` (editable en el CTE `params`).

### Ejecutar una consulta individual por CLI

```bash
docker exec -i fondonet-trino trino --catalog mariadb --schema fondonet --output-format ALIGNED < db/queries/01_censo_ahorradores.sql
```

### Ejecutar las 5 consultas en lote

```bash
for f in db/queries/*.sql; do
  echo "=== $f ==="
  docker exec -i fondonet-trino trino --catalog mariadb --schema fondonet --output-format ALIGNED < "$f"
done
```

### Abrir consola interactiva de Trino

```bash
docker exec -it fondonet-trino trino --catalog mariadb --schema fondonet
```

## Pruebas Unitarias (Backend)

```bash
docker run --rm -v "$PWD/backend:/src" -w /src mcr.microsoft.com/dotnet/sdk:8.0 dotnet test
```
