# Kaanlo

Kaanlo es un MVP académico de gestión veterinaria para una clínica. Los propietarios gestionan sus mascotas y solicitan citas. La clínica administra la agenda y registra consultas, vacunas, tratamientos y pagos. Los registros quedan disponibles en ambos portales según el rol y la mascota.

## Arquitectura

```text
Navegador → React + TypeScript + CSS y Tailwind CSS
                      ↓   JSON por /api (proxy de Vite)
                 FastAPI + Uvicorn
                      ↓   SQLAlchemy
                 SQLite · backend/data/kaanlo.sqlite3
```

FastAPI valida las entradas y comprueba el rol y el propietario de cada mascota. La sesión se guarda en una cookie HTTP-only y caduca en 12 horas. Las contraseñas de demostración se almacenan como hashes. SQLite conserva los datos y la carga inicial es transaccional e idempotente. Las citas usan la hora de Ciudad de México y los montos se almacenan en centavos de MXN.

| Ruta | Contenido |
| --- | --- |
| `auxiliares/` | Prototipos originales de propietario y clínica |
| `frontend/src/` | Portales, componentes, formularios y cliente de la API |
| `frontend/public/` | Fotografías de referencia y fuentes locales con sus licencias |
| `backend/` | API, modelos, validación, acceso, servicios y precarga |
| `backend/routes/` | Endpoints de agenda, expediente y operación de clínica |
| `backend/tests/` | Pruebas automatizadas con SQLite temporal |
| `start-dev.ps1` | Inicio conjunto desde Windows |

## Instalación en Windows

Usa PowerShell desde la carpeta raíz del proyecto. Instala Python oficial 3.13 y Node.js 22.12 o posterior. La verificación se hizo con Python 3.13.11 y Node.js 24.13.0.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements-dev.txt
npm.cmd --prefix frontend ci
```

Si instalaste Python sin el lanzador `py`, usa `python -m venv .venv` después de comprobar con `python --version` que estás usando CPython 3.13. Las dependencias de `requirements-dev.txt` incluyen las del servidor y las de pruebas.

En la copia usada para la verificación, el entorno ya instalado está en `.venv-win`. El script de inicio lo detecta. Para comandos manuales en esa copia, usa `.\.venv-win\Scripts\python.exe`.

### Iniciar ambos servicios

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-dev.ps1
```

Mantén abierta la terminal. Pulsa Ctrl+C para detener ambos servicios. Los registros de inicio y errores quedan en `.run/`.

### Iniciar en terminales separadas

Backend

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Frontend

```powershell
npm.cmd --prefix frontend run dev
```

| Vista | URL |
| --- | --- |
| Acceso | http://localhost:5173/ |
| Portal de propietario | http://localhost:5173/propietario |
| Portal de clínica | http://localhost:5173/clinica |
| Swagger de FastAPI | http://localhost:8000/docs |
| Esquema OpenAPI | http://localhost:8000/openapi.json |

Al iniciar por primera vez, el backend crea la base y precarga los datos de demostración. Para una demostración desde cero que conserve la base anterior, inicia el backend con otro archivo. Por ejemplo, configura `$env:KAANLO_DB_PATH = Join-Path (Get-Location) 'backend/data/demo-reporte.sqlite3'` en la terminal de arranque.

### Cuentas de demostración

Los botones del acceso rellenan el formulario. La contraseña es `KaanloDemo2026!` para las tres cuentas.

| Rol | Correo | Mascotas iniciales |
| --- | --- | --- |
| Propietaria Ana Martínez | `ana@kaanlo.test` | Milo y Luna |
| Clínica Kaanlo Condesa | `clinica@kaanlo.test` | Acceso al directorio clínico |
| Propietaria Daniela Ruiz | `daniela@kaanlo.test` | Coco |

## Funcionalidades y alcance

- **Propietario.** Panel por mascota con perfil editable, citas y reprogramación, historial clínico, cartilla de vacunación, tratamientos, recordatorios, gastos y comprobantes internos.
- **Clínica.** Panel diario, agenda por fecha y tipo, bandeja de solicitudes, alta y edición de propietarios y pacientes, expediente, inventario básico, catálogo de servicios, registro de pagos y reportes de actividad.
- **Datos compartidos.** Una solicitud pasa a la agenda de la clínica. Las confirmaciones y los registros clínicos y de pago aparecen en el portal de la mascota al actualizar, volver a enfocar la ventana o recargar.
- El alcance académico comprende una clínica y cuentas precargadas. Los propietarios nuevos del directorio son fichas de contacto. La agenda admite citas simultáneas. Los recordatorios se consultan dentro del sistema y los comprobantes son de uso interno. Las fotos y fuentes de los portales se sirven localmente. Swagger usa los recursos web predeterminados de FastAPI.

## Pruebas y resultados

Ejecuta estos comandos desde la raíz del proyecto.

```powershell
.\.venv\Scripts\python.exe -m pytest -q backend/tests
npm.cmd --prefix frontend run build
```

| Caso ejecutado | Resultado esperado | Resultado obtenido |
| --- | --- | --- |
| Acceso, cierre de sesión y OpenAPI | Cada cuenta recibe su rol. La API revoca la sesión anterior y expone el esquema. | Pytest verificó ambos roles, respuestas 401 tras la revocación y respuestas válidas de Swagger y OpenAPI. |
| Alta y edición de mascotas y separación de propietarios | La clínica ve el alta. El segundo propietario no puede leer ni editar registros ajenos. | Pytest verificó el alta y la edición, y recibió 404 para mascota y expediente ajenos y 403 para rutas administrativas. |
| Solicitud y reprogramación de citas | La clínica recibe la solicitud y puede cambiar su estado. Reprogramar devuelve la cita a «Por confirmar». | Pytest verificó ambas agendas, la reprogramación y el ciclo hasta «Completada». |
| Consulta, vacuna, tratamiento y pago | El propietario recibe los registros de su mascota, sus recordatorios y el importe exacto. | Pytest verificó los cuatro registros, los recordatorios y el total de ingresos en centavos. |
| Directorio, inventario y catálogo | La clínica puede dar de alta y editar registros. Los SKU duplicados se rechazan. | Pytest verificó las altas y ediciones y el estado 409 para un SKU duplicado. |
| Persistencia e inicialización | Una nueva instancia de la aplicación conserva los datos y evita repetir la precarga. | Pytest reabrió la misma SQLite y comprobó los registros, totales, cantidad de propietarios y sesión. |
| Flujo entre los portales | Una cita y sus registros posteriores se ven desde ambos roles, incluidos el gasto y el comprobante. | Chrome verificó la solicitud y confirmación, consulta, vacuna, tratamiento, recordatorios y pago de $459.90 MXN. Ambos portales conservaron la información tras recargar. |
| Operación de clínica y navegación móvil | Los formularios guardan cambios. Los menús funcionan y el contenido cabe en ambos tamaños. | Chrome verificó el alta de servicios y propietarios, búsqueda, inventario, reportes, y ambos menús a 390 px. Se revisaron las vistas de ambos portales a 1440 px y 390 px. |
| Reinicio del servidor y Swagger | El arranque conjunto encuentra los datos guardados y Swagger carga en el navegador. | Tras reiniciar Uvicorn usando la misma SQLite, Chrome volvió a mostrar la cita, la consulta, la vacuna, el tratamiento y el pago. También cargó Swagger. |
| Compilación | TypeScript comprueba tipos y Vite genera `frontend/dist/`. | `npm.cmd --prefix frontend run build` terminó con código 0. |

Pytest aprobó las seis pruebas. Starlette emitió una advertencia de deprecación relacionada con el adaptador HTTP del cliente de pruebas.

Las capturas de la verificación local quedaron en `.qa/evidencias/`. La prueba del navegador usó una SQLite de verificación separada de la base predeterminada.

### Recorrido para el reporte académico

1. Abre dos perfiles de navegador o una ventana normal y otra privada. Ingresa como Ana en una y como clínica en la otra.
2. Registra una mascota como Ana y solicita una cita futura. Captura el estado «Por confirmar». En la clínica, abre **Agenda → Solicitudes pendientes**, selecciona la cita y confírmala. Regresa al portal de Ana y pulsa **Actualizar** para capturar el nuevo estado.
3. Desde la cita, abre **Ver expediente** y registra una consulta, una vacuna con próxima dosis y un tratamiento con fecha de revisión. Captura su aparición en **Expediente**, **Vacunación** e **Indicaciones** del portal de Ana.
4. En la clínica, abre **Facturación → Registrar pago** y vincúlalo con esa mascota. En el portal de Ana, captura el importe en **Costos** y abre el comprobante en **Facturación**.
5. Recarga ambos portales y reinicia el backend manteniendo el mismo archivo SQLite. Comprueba los registros otra vez. Ingresa como Daniela para verificar que su lista de mascotas se limita a Coco.
