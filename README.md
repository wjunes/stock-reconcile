# StockReconcile

**Aplicación de escritorio para reconciliación y comparación de inventarios.**

StockReconcile permite comparar dos archivos Excel de inventario (período anterior y período actual), identificar automáticamente todas las diferencias en cantidades de productos y generar un informe de diferencias listo para usar.

Diseñada inicialmente para operaciones de free shop, con arquitectura preparada para escalar a cientos de locales en múltiples países.

---

## Índice

1. [Objetivo del proyecto](#objetivo-del-proyecto)
2. [Arquitectura](#arquitectura)
3. [Tecnologías](#tecnologías)
4. [Estructura de directorios](#estructura-de-directorios)
5. [Instalación](#instalación)
6. [Ejecución en desarrollo](#ejecución-en-desarrollo)
7. [Construcción de la aplicación](#construcción-de-la-aplicación)
8. [Estado actual](#estado-actual)
9. [Roadmap](#roadmap)

---

## Objetivo del proyecto

Dado dos archivos Excel de inventario:

- **Inventario anterior** — período de referencia
- **Inventario actual** — período a comparar

StockReconcile identifica qué productos cambiaron su cantidad disponible y genera un tercer archivo Excel conteniendo exclusivamente las diferencias.

### Flujo principal

```
Inventario anterior (Excel)  ─┐
                               ├──▶  Motor de comparación  ──▶  Diferencias (Excel)
Inventario actual   (Excel)  ─┘
```

---

## Arquitectura

La aplicación está diseñada con separación estricta de responsabilidades:

```
┌─────────────────────────────────────────┐
│              UI (Renderer)              │  HTML + CSS + JS (ES Modules)
│  index.html · app.js · i18n.js         │
└──────────────────┬──────────────────────┘
                   │  contextBridge / IPC
┌──────────────────▼──────────────────────┐
│          Application Layer              │  Node.js (Electron Main)
│  main.js · fileHandlers · appHandlers   │
│  processingService · logger             │
└──────────────────┬──────────────────────┘
                   │  child_process.spawn (Stage 2)
┌──────────────────▼──────────────────────┐
│         Python Processing Engine        │
│  engine.py · ExcelReader               │
│  Comparator · ExcelExporter            │
└─────────────────────────────────────────┘
```

### Principios de diseño

- **Context Isolation** — el renderer no tiene acceso a Node.js. Toda comunicación pasa por `preload.js` y el `contextBridge`.
- **IPC controlado** — los canales permitidos están en lista blanca. No hay acceso arbitrario desde el renderer.
- **Motor desacoplado** — el motor Python puede evolucionar o reemplazarse sin modificar la interfaz.
- **Configuración externa** — los nombres de columnas, idioma y formato están en `config/`, no en el código.
- **i18n desde el inicio** — todos los textos visibles pasan por `t('clave')`. Los archivos de traducción están en `locales/`.

---

## Tecnologías

| Capa | Tecnología |
|---|---|
| Interfaz de escritorio | [Electron](https://www.electronjs.org/) |
| Renderer | HTML5, CSS3, JavaScript (ES Modules) |
| Main process | Node.js |
| Motor de procesamiento | Python 3.10+ *(Stage 2)* |
| Archivos de inventario | Excel (.xlsx, .xls, .xlsm) |
| Logging | [electron-log](https://github.com/megahertz/electron-log) |

---

## Estructura de directorios

```
stock-reconcile/
│
├── src/
│   ├── main/                    # Proceso principal de Electron
│   │   ├── main.js              # Entry point, ciclo de vida de la app
│   │   ├── preload.js           # Puente seguro (contextBridge)
│   │   ├── windows/             # Gestión de ventanas adicionales (futuro)
│   │   ├── ipc/
│   │   │   ├── fileHandlers.js  # Selección y validación de archivos
│   │   │   └── appHandlers.js   # Versión, locale
│   │   └── services/
│   │       ├── logger.js        # Logging centralizado
│   │       └── processingService.js  # Orquesta el motor Python
│   │
│   ├── renderer/                # Proceso renderer (interfaz)
│   │   ├── index.html           # Documento principal
│   │   ├── css/
│   │   │   └── main.css         # Design system completo
│   │   └── js/
│   │       ├── app.js           # Lógica principal del renderer
│   │       ├── i18n.js          # Módulo de internacionalización
│   │       └── errorHandler.js  # Errores amigables al usuario
│   │
│   └── shared/                  # Código compartido entre procesos
│       ├── constants/
│       │   ├── appConstants.js
│       │   └── fileConstants.js
│       ├── utils/
│       │   └── errors.js        # ErrorCode y AppError
│       └── models/
│           └── InventoryFile.js
│
├── engine/                      # Motor de procesamiento Python
│   ├── python/
│   │   ├── core/
│   │   │   └── engine.py        # Orquestador del pipeline
│   │   ├── readers/
│   │   │   └── excel_reader.py  # Lectura de archivos Excel
│   │   ├── comparison/
│   │   │   └── comparator.py    # Lógica de comparación
│   │   ├── exporters/
│   │   │   └── excel_exporter.py # Generación del archivo de diferencias
│   │   └── utils/
│   │       └── logger.py        # Logging del engine
│   └── requirements.txt
│
├── locales/                     # Traducciones
│   ├── es.json                  # Español (default)
│   ├── en.json                  # Inglés
│   └── pt.json                  # Portugués
│
├── config/
│   ├── default.json             # Configuración base
│   └── environments/
│       └── development.json
│
├── tests/
│   ├── unit/
│   └── integration/
│
├── docs/
├── assets/
├── package.json
├── .gitignore
└── README.md
```

---

## Instalación

### Requisitos previos

- [Node.js](https://nodejs.org/) 18 o superior
- [Python](https://www.python.org/) 3.10 o superior *(necesario para Stage 2)*
- npm 9 o superior

### Pasos

```bash
# 1. Clonar el repositorio
git clone <repo-url>
cd stock-reconcile

# 2. Instalar dependencias de Node.js
npm install

# 3. (Stage 2) Instalar dependencias de Python
cd engine
pip install -r requirements.txt
cd ..
```

---

## Ejecución en desarrollo

```bash
# Iniciar la aplicación en modo desarrollo
npm run dev
```

En modo desarrollo:
- Las DevTools de Electron se abren automáticamente.
- El logging está en nivel `debug`.
- El servidor de archivos sirve desde `src/renderer/`.

---

## Construcción de la aplicación

```bash
# Todas las plataformas
npm run build

# Solo Windows
npm run build:win

# Solo macOS
npm run build:mac

# Solo Linux
npm run build:linux
```

Los artefactos se generan en el directorio `dist/`.

---

## Estado actual

**Etapa 1 — Base del proyecto** ✅

| Componente | Estado |
|---|---|
| Estructura de directorios | ✅ Completa |
| Configuración Electron (main.js, preload.js) | ✅ Implementada |
| Seguridad Electron (CSP, context isolation) | ✅ Implementada |
| IPC controlado (file:select, file:validate) | ✅ Implementado |
| Sistema i18n (es/en/pt) | ✅ Implementado |
| Interfaz principal | ✅ Implementada |
| Selección y validación de archivos | ✅ Funcional |
| Manejo de errores (codes → mensajes amigables) | ✅ Implementado |
| Logging (electron-log) | ✅ Implementado |
| Estructura del motor Python | ✅ Scaffolded |
| README + .gitignore | ✅ Completos |
| **Motor de comparación (Python)** | ⏳ Stage 2 |
| **Generación de Excel de diferencias** | ⏳ Stage 2 |
| **Configuración por país/cliente** | ⏳ Stage 3 |
| **Internacionalización automática** | ⏳ Stage 3 |

---

## Roadmap

### Stage 2 — Motor de comparación
- Implementar `ExcelReader` con soporte para `.xlsx`, `.xls`, `.xlsm`
- Implementar `Comparator` (diferencias de cantidades, productos nuevos, eliminados)
- Implementar `ExcelExporter` con formato profesional
- Conectar `processingService.js` con el proceso Python
- Barra de progreso real durante el procesamiento

### Stage 3 — Configuración y Localización
- Sistema de configuración por país y por cliente
- Detección automática del idioma del sistema operativo
- Soporte para formatos regionales de números y fechas
- Configuración de columnas por plantilla de Excel

### Stage 4 — Funcionalidades corporativas
- Historial de comparaciones
- Reportes y estadísticas
- Sistema de logging y auditoría completo
- Actualizaciones automáticas de la aplicación

### Stage 5 — Escala corporativa
- Soporte multinacional (70+ países)
- Integración con sistemas ERP
- Administración centralizada de configuraciones
- Telemetría y monitoreo

---

> **Nota de seguridad:** Los archivos de inventario reales de clientes nunca deben commitearse al repositorio. El `.gitignore` excluye extensiones `.xlsx`, `.xls`, `.xlsm` y `.csv` por defecto.
