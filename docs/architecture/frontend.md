# Arquitectura del frontend

**Status:** **Complete** — All features implemented and tested (E10-04 acceptance tests). Static demo deployed to GitHub Pages with simulated data and visible disclaimer.

## Estructura de carpetas

```
frontend/src/
├── app/          # Enrutamiento, layouts y providers globales
├── features/     # Módulos por funcionalidad (auth, exercises, reports, …)
└── shared/       # Componentes, hooks, utils, tipos y API reutilizables
```

## Regla de dependencias

- `features/*` puede importar de `shared/*`.
- `features/*` **no** puede importar de otra feature.
- `app/*` puede importar de `features/*` y `shared/*`.
- `shared/*` no depende de `features/*` ni de `app/*`.

## Separación de responsabilidades

Cada feature separa:

- **Tipos de dominio** (`types.ts`) mapeados desde los esquemas de la API.
- **Capa de datos** (`*Api.ts` + `*Api.mock.ts`) detrás de una interfaz común.
- **Hooks** (`use*.ts`) que consumen la capa de datos y gestionan estado de servidor.
- **Páginas/componentes presentacionales** que solo reciben props y emiten eventos.

## Organización dentro de cada feature

```
features/<feature>/
├── api/          # types.ts, adaptador real, mock, selector y hooks de TanStack Query
├── components/   # solo piezas que usan dos o más pantallas de la feature
├── dashboard/    # la tarjeta de la feature en el panel de inicio, si tiene
└── <pantalla>/   # una carpeta por pantalla cuando hay varias (p. ej. list/, detail/)
```

- Si la feature tiene **una sola pantalla**, sus archivos (Page, View, Form, Table…) quedan
  en la raíz de la feature, junto a `api/` (p. ej. `users/`).
- Si otra feature necesita los mismos datos, la capa de datos se mueve a `shared/`
  (`shared/types`, `shared/api` y `shared/hooks`) en vez de importar de la otra feature. Así
  están los grupos musculares, los nombres de cuentas y las sedes: `sites/` solo conserva su
  pantalla y el formulario de Usuarios usa `useSites` para elegir la sede de un cliente.
- Un flujo grande dentro de una pantalla puede tener su propia carpeta
  (p. ej. `routine-assignment/assign/` para el diálogo "Asignar rutina").
- Referencias: `adjustments/` (varias pantallas), `reports/` (catálogo, detalle y un informe
  por carpeta) y `users/` (una pantalla).

## Componentes compartidos

`shared/components/` agrupa los componentes por su función:

| Carpeta      | Contenido                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `forms/`     | `Button`, `TextField`, `TextArea`, `SelectField`, `ClientPicker`, `ChoiceChips`                                              |
| `feedback/`  | `Alert`, `EmptyState`, `ErrorState`, `LoadingState`, `Modal`                                                                 |
| `badges/`    | `Badge`, `BadgeList`, `StatusBadge`, `RoutineStatusBadge`, `IntensityLabel`, `ExerciseTypeLabel`                             |
| `actions/`   | `ActionsMenu`, `RowActions`, `ExportPdfButton`                                                                               |
| `dashboard/` | `DashboardCard`, `DashboardStat`, `dashboardCardStatus`, `SummaryCards`                                                      |
| `identity/`  | `Avatar`, `ProgramIcon`, `RoundIcon` (círculo con cualquier icono), `roleIcon`, `RoleName`                                   |
| `lists/`     | `ListCard` (tarjeta clicable que abre un detalle), `RecordList` y `RecordCard` (lista de registros en tarjetas con menú "⋯") |
| `DataTable/` | La tabla ordenable y sus columnas                                                                                            |

### Listas en tarjetas

Las pantallas de gestión muestran sus registros como una columna de tarjetas, una debajo de
otra, con el mismo diseño en escritorio y en el teléfono: Usuarios, Sedes, Programas de
entrenamiento, Grupos musculares, Ejercicios, Autorizaciones, Inscripciones, Asignaciones y Ajustes.
Las tablas (`DataTable`) quedan para los informes y otras vistas de datos.

- `RecordList` pone el contador ("3 sedes") sobre la lista; los estados de carga y vacío
  los decide cada pantalla.
- `RecordCard` tiene icono o avatar, texto principal con el secundario en gris debajo, el
  menú "⋯" o una insignia a la derecha, una nota gris (normalmente una fecha) en la esquina
  inferior derecha y una fila opcional de detalles (chips, rol).
- Editar y Eliminar usan `RowActions`; el orden alfabético usa
  `shared/utils/sortAlphabetically` (español, sin distinguir mayúsculas ni tildes).

## Capa de API

Toda feature accede a los datos a través de una interfaz tipada con dos implementaciones
intercambiables seleccionadas al arranque según `VITE_API_MODE` (`real` o `mock`). Esto
permite la demo estática sin backend (ver ADR-003).

## Enrutamiento

`app/router.tsx` usa `BrowserRouter`; en modo mock (`VITE_API_MODE=mock`) usa `HashRouter`
para que las rutas de la demo estática sobrevivan a una recarga en GitHub Pages. Las rutas
y las entradas de navegación se declaran en un único archivo, `app/routes.tsx`, con los roles
y capacidades permitidos y, para el menú, su grupo e icono.

Las rutas con sesión se muestran dentro de `app/AppLayout.tsx`, la estructura de la app:
barra lateral y barra superior en escritorio; barra superior, menú lateral y barra inferior
en teléfonos. Sus piezas viven en `app/shell/` (ver `docs/frontend/app-shell.md`).

## Almacenamiento en el navegador

- La sesión (token y usuario) se guarda solo en `sessionStorage` (`shared/auth/sessionStore.ts`):
  no debe sobrevivir a la pestaña (E3-06).
- Las preferencias de visualización (tamaño del texto) se guardan en `localStorage`
  (`shared/preferences/`), porque son inofensivas y deben recordarse entre visitas. Todo acceso
  va en try/catch y, si el almacenamiento está bloqueado, se usan los valores por defecto
  (ver `docs/frontend/settings.md`).
