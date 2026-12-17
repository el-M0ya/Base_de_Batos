# Reports and PDF export

How the reporting foundation is organized (E3-09, #71), how to connect a real report once its backend query exists, and the known limitations.

**Status:** all six reports (REP-01 to REP-06) are connected to their real/mock data queries and available from the catalog. REP-01 to REP-03 use `ReportView`, `ReportSectionPanel` and `DataTable` and support PDF export. REP-06b still displays its documented pending-definition state because exercise-level abandonment is not defined by the session data. PDF export works today and is used by the exercise list and all reports that present a result table.

## 1. Pieces

The feature follows the same layout as `features/adjustments`:

```
features/reports/
├── api/                    types.ts, reportsApi.ts (real), reportsApi.mock.ts, reportsApiSelector.ts, useReportsData.ts
├── components/             pieces shared by the screens: ReportView, ReportSectionPanel, ChartPanel, ReportCardList, reportsRegistry
├── catalog/                /reports: ReportsIndexPage, ReportCard, filterReports
├── detail/                 /reports/:id: ReportContainer, which renders the screen of each connected report
├── routine-performance/    REP-04
├── program-distribution/   REP-05
└── program-performance/    REP-06
```

| Piece            | File                                                             | Job                                                                                                            |
| ---------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Registry         | `features/reports/components/reportsRegistry.ts`                 | Single source of every report: id, code, title, requirements, roles, status, icon, sections.                   |
| Catalog page     | `features/reports/catalog/ReportsIndexPage.tsx` (+ `ReportCard`) | `/reports`: cards for the reports the user's role may see, search and status tabs.                             |
| Catalog search   | `features/reports/catalog/filterReports.ts`                      | Pure filter by text (accent- and case-insensitive; code, RF and section titles too) and status.                |
| Detail container | `features/reports/detail/ReportContainer.tsx`                    | `/reports/:id`: finds the report, checks the role, dispatches connected report views and renders `ReportView`. |
| Detail view      | `features/reports/components/ReportView.tsx`                     | Presentational skeleton: header, filters slot, export button and the body for each state.                      |
| Result block     | `features/reports/components/ReportSectionPanel.tsx`             | One "chart + sortable table" block (RF-43) for reports built on a table.                                       |
| Chart wrapper    | `features/reports/components/ChartPanel.tsx`                     | Thin wrapper over Recharts (single series, lazy-loaded); used by REP-05.                                       |
| PDF table        | `shared/export/buildPdfTable.ts`                                 | Pure: columns + visible rows → plain-text `{ head, body }`, formatted like the screen.                         |
| PDF document     | `shared/export/exportToPdf.ts`                                   | Draws title, optional subtitle, generation date and table with jsPDF, then downloads it.                       |
| Export button    | `shared/components/actions/ExportPdfButton.tsx`                  | Reusable button: busy state, no double clicks, error alert.                                                    |
| Shared sorting   | `shared/components/DataTable/sortRows.ts`                        | The sort used by `DataTable`; callers reuse it so the PDF keeps the on-screen order.                           |

## 2. Report ↔ requirement map

| Report | Requirements          | Title                                  | Roles (assumption)                 |
| ------ | --------------------- | -------------------------------------- | ---------------------------------- |
| REP-01 | RF-35                 | Rutinas generadas por programa         | administrator, trainer             |
| REP-02 | RF-36                 | Ejercicios más utilizados              | administrator, trainer             |
| REP-03 | RF-37                 | Rutinas validadas por revisor          | administrator, trainer             |
| REP-04 | RF-38                 | Desempeño de clientes en una rutina    | administrator, trainer, **client** |
| REP-05 | RF-39                 | Comparación de rutinas entre programas | administrator, trainer             |
| REP-06 | RF-40 + RF-41 + RF-42 | Análisis de rendimiento y abandono     | administrator, trainer             |

The "room chief" is not a separate persistent role: it is a trainer with
`can_validate = true`, so it accesses exactly the reports a trainer may open.
Client data stays restricted to the authenticated client (e.g. REP-04 shows only
the client's own routine). PDF export and dynamic column sorting are available
on every report the user's role may open.

REP-06 groups three queries (intensity/performance correlation, highest abandonment, adjustments vs. site average), shown as three tabs; see section 10.

The backend enforces the same split (`GetInformationalReportsUseCase`, issue #293), so the
registry's `roles` only decide which cards a user sees:

| Report              | Administrator | Trainer                                                        | Client             |
| ------------------- | ------------- | -------------------------------------------------------------- | ------------------ |
| REP-01, REP-02      | every program | programs with an active `can_generate` or `can_validate` grant | 403                |
| REP-03              | any reviewer  | any reviewer                                                   | 403                |
| REP-04              | any routine   | routines of those programs                                     | only their own row |
| REP-05, REP-06a/b/c | yes           | yes                                                            | 403                |

REP-04 answers 404 when the routine does not exist. A routine nobody has assigned still
returns one row with `id_client = null`, which the screen uses for the exercise names.

> **Assumption:** the requirements do not say which role may see each report. Reports about
> routines, programs and validations are for staff; REP-04 also includes clients because the
> functional requirements let clients consult their progress. Changing it means editing both
> `roles` in the registry and the checks in the use case.

## 3. Report states

`ReportView` receives a `state` and shows:

| State          | Shown                                                         |
| -------------- | ------------------------------------------------------------- |
| `coming-soon`  | "Próximamente" (backend query not available yet).             |
| `loading`      | Loading text.                                                 |
| `error`        | Error message with **Reintentar**.                            |
| `empty`        | "No hay datos para los filtros seleccionados".                |
| `insufficient` | "No hay datos suficientes para este análisis" (too few rows). |
| `ready`        | Filters, the export button and the results (`children`).      |

## 4. Connecting a real report

1. Add the query to `api/` (domain type in `types.ts`, the call in `reportsApi.ts` and `reportsApi.mock.ts`) and its TanStack Query hook in `api/useReportsData.ts`, with the report filters as its parameters.
2. Create a folder for the report screen (e.g. `routine-performance/`) and, in `detail/ReportContainer`, render it for that report id. In the screen: keep the filter state, call the hook and map it to a `ReportViewState` (`isLoading` → `loading`, error → `error`, no rows → `empty`, below the minimum sample → `insufficient`, otherwise `ready`).
3. Render the filters in the `filters` slot and one `ReportSectionPanel` per query as `children`. Keep the active sort with `onSortChange`.
4. Pass `getExport` returning `{ title, fileName, subtitle, table }`, where `table = buildPdfTable(columns, sortRows(rows, sort.accessor, sort.direction))` and `subtitle` describes the active filters.
5. Set `status: 'available'` in the registry. The card then links to `/reports/<id>`.
6. Add tests for the hook and for the container states.

REP-04 is described in section 8.

REP-05 is described in section 9.

REP-06 is described in section 10.

Exports are per section because the PDF helper accepts one table per file.

Backend `Decimal` fields (completion rates) arrive as JSON strings; the real
adapter (`api/reportsApi.ts`) converts them to numbers with `toRate`.

## 5. Using the PDF export elsewhere

```tsx
<ExportPdfButton
  disabled={rows.length === 0}
  getExport={() => ({
    title: messages.exercises.title,
    fileName: messages.exercises.pdfFileName,
    table: buildPdfTable(
      columns,
      sortRows(rows, sort.accessor, sort.direction),
    ),
  })}
/>
```

- `getExport` runs **at click time**, so the PDF contains exactly what is on screen (active filters and order).
- `getExport` may be asynchronous: when a report shows a chart, it captures the chart image before returning the export options. The export button stays busy during capture and generation.
- Reuse the same `ColumnDef` list as the table, so headers and formatting match. Mark visual-only columns with `exportable: false`.
- The file is named `<fileName>-YYYY-MM-DD.pdf`; the document is landscape, with the FORJA purple table header.
- The exercise list (`features/exercises/ExercisesView.tsx`) is the reference implementation.
- When a chart is included, it is drawn between the generation date and the table, respecting its aspect ratio and limited in height. If there is not enough room, the table starts on a new page.
- If chart capture fails, the user can retry or export **only the table** through clearly identified actions.

## 6. Known limitations

- **One table per export.** `exportToPdf` draws one table. REP-06 exports the active tab only, with an image of its cards.
- **REP-06b has no exportable chart.** Exercise abandonment is not defined by the session data, so it shows a localized pending-definition state without fabricating rows or a chart.
- **Lazy loading.** jsPDF and its table plugin are loaded with `import()` only when the user exports (verified in the build: they are separate chunks). `html2canvas` is also loaded lazily only when a chart needs to be captured. Recharts is lazy-loaded through `ChartPanel`.
- **Standard PDF font.** jsPDF's built-in Helvetica covers Spanish characters (accents, ñ, —, …), which was checked with a generated file; characters outside Latin-1 would need an embedded font.

## 7. REP-02 "Ejercicios más utilizados" — rebuilt design (issue #250)

### Structure

- **Folder:** `features/reports/exercise-usage/`
- **Components:**
  - `ExerciseUsageReport.tsx` — container: server filters (program/date), client-side muscle group chips, sort, PDF export
  - `ExerciseUsageResults.tsx` — presentational layout: desktop 2 columns (ranking + distribution), mobile 1 column (distribution first)
  - `UsageRankingItem.tsx` — one ranking row: rank (display font, top 3 in primary), exercise name, badges (muscle group info + intensity), "n usos", proportional bar
  - `UsageDistributionPanel.tsx` — RF-43 chart: `SegmentedBar` intensity (Alta/Media/Baja) + 3 tiles (% + "n usos") + "Por grupo muscular" bars (max 6 + "Otros")
  - `exerciseUsageData.ts` — pure logic: filter, sort (Usos/Ejercicio/Grupo/Intensidad with custom LOW<MEDIUM<HIGH), ranks, totals, percentages, chips with counters, PDF rows

### Behavior

- Opens with first authorized program preselected (same as REP-01)
- Default sort: Usos descending (most used first)
- Muscle group `ChoiceChips` filter instantly without new request (chips built from returned rows)
- Distribution panel recalculates percentages when chip changes
- Desktop (≥64rem): two-column grid 2fr/1fr; Mobile (<40rem): single column, distribution first
- "Ver los N resultados" expands ranking beyond first 10 items (no pagination)
- PDF export: table (Nº, Ejercicio, Grupo muscular, Intensidad, Usos) + distribution panel image; respects active sort + chip filter; subtitle includes program, date range, and active muscle group

### Removed

- `features/reports/components/Rep02View.tsx` and `rep02Data.ts` (old Recharts-based single-bar-per-row chart)
- `BarChartCanvas` + `ChartPanel` no longer used for REP-02

## 8. REP-04 "Desempeño de clientes en una rutina" — rebuilt design (issue #252)

### Structure

- **Folder:** `features/reports/routine-performance/`
- `RoutinePerformanceReport.tsx` — role switch only: clients → `ClientRoutinePerformance`; trainers → authorized programs (`useAuthorizedRoutinePrograms`); administrators → every program (`useAdminReportOptions`, `GET /training-programs`), both into `StaffRoutinePerformance`.
- `StaffRoutinePerformance.tsx` — program and routine `SelectField`s, `useRoutineOptions` (one REP-01 request for the selected program), `useRoutinePerformance`, sort and PDF.
- `ClientRoutinePerformance.tsx` — `useActiveRoutine` + `useRoutinePerformance`; title "Tu desempeño en la rutina".
- `RoutineSummaryCard.tsx`, `CompletionComparison.tsx`, `ClientPerformanceCard.tsx` — presentational.
- `routinePerformanceData.ts` — pure: approved options newest first, client rows, summary, average, sort (no-session clients last), comparison rows, PDF rows, `getRoutineCompletionTone` (success from 80 %, warning from 50 %, error below).

### Behavior

- One `ReportView` whose filter bar never moves: loading, errors and empty lists of programs, routines and results show in the results area or as the select's disabled placeholder.
- The first program and its newest **approved** routine are preselected and load on arrival; picking a routine loads it at once (no dates, so no "Aplicar"). Only approved routines are offered: they are the only ones assigned to clients. A program without approved routines disables the routine select ("Este programa no tiene rutinas aprobadas") and shows the matching empty state.
- Routine card: program eyebrow, routine name, intensity, exercise count and the first 6 exercises as chips (+n).
- Tiles: Clientes, Sesiones, Finalización media (mean of the clients with sessions), Sin sesiones.
- Comparison (RF-43): plain CSS bars, one per client with sessions, highest first, colored by tone, with the mean as a dashed line. On phones the name goes above its bar.
- Client cards: avatar, name, "n sesiones · n completadas", rate badge and bar; clients without sessions read "Sin sesiones todavía" and always go last.
- Sort (RF-45): Finalización (default, highest first), Cliente (A–Z), Sesiones, Completadas.
- PDF: Cliente, Sesiones, Completadas, Finalización in the on-screen order; subtitle "program · routine · intensity"; chart image of the comparison.
- Clients: their active routine card with their own completion and "n de m sesiones completadas"; no selector, comparison or sort. Without an active routine they keep the "no active routine" state.

### Backend notes

- `GET /reports/rep-04/routine-performance` answers one row per client. A routine nobody has assigned comes back as **one row with `id_client: null`**; the screen uses it only for the exercise names and shows "Nadie tiene asignada esta rutina".
- REP-01 (`routine_name`, `status`) feeds the routine select; REP-01 and REP-03 return `routine_name` since this change, so real mode no longer shows "Rutina #id".

### Removed

- `RoutinePerformanceResults.tsx`, `RoutineCompletionChart.tsx`, `routinePerformancePresentation.ts` and the old table, native `<select>` and per-program routine loading (`useRoutineOptionsForPrograms`).

## 9. REP-05 "Comparación de rutinas entre programas" — rebuilt design (issue #291)

### Structure

- **Folder:** `features/reports/program-distribution/`
- `ProgramDistributionReport.tsx` — container: `useProgramDistributions`, selection, sort and PDF.
- `ProgramPicker.tsx` — filter bar: one green chip per compared program with a remove button, and an "Añadir programa" select.
- `ProgramDistributionCard.tsx` — presentational card of one program.
- `programDistributionData.ts` — pure: rows grouped by program, default selection, add/remove with the limit, sort, visible muscle groups (+n), bar widths, PDF rows.

### Behavior

- Two to four programs are compared. The first two by name that have approved routines are preselected; the picker is rendered from the first frame and is only disabled while loading, so it never moves.
- One card per program, two columns on desktop and one on phones: program icon and name, "n rutinas aprobadas · n ejercicios", **Ejercicios por intensidad** (`SegmentedBar`, Alta / Media / Baja) and **Grupos musculares** (bars against the most used group, the top five, then "+n más"). A program without approved routines keeps its card with "Sin rutinas aprobadas".
- Balance: one line at the bottom of each card. While the backend answers `CRITERIA_UNSPECIFIED` it reads "Criterio de equilibrio pendiente de definir" in gray; a `true`/`false` would show it in green or red.
- Sort (RF-45): Programa (A–Z, default), Rutinas aprobadas, Ejercicios.
- PDF: Programa, Grupo muscular, Intensidad, Ejercicios, Rutinas for the compared programs in the card order; the subtitle names them; the image is the card grid.

### Backend notes

- `REP05_SQL` counts only **approved** routines (the filter sits in the `LEFT JOIN`, so programs without them still come back as one row with `null` group and intensity).
- Each row carries `program_routine_count`, the approved routines of the whole program. The per-row `routine_count` counts routines per muscle group and intensity, so adding it up would count a routine once per group it trains.
- RF-39 does not define the balance criteria; until the team does (e.g. "no muscle group above 40 % of the exercises"), the backend keeps `CRITERIA_UNSPECIFIED`.

### Removed

- The chip per program (dozens on a real database), the Recharts chart and the table of REP-05.

## 10. REP-06 "Análisis de rendimiento y abandono" — rebuilt design (issue #292)

### Structure

- **Folder:** `features/reports/program-performance/`
- `ProgramPerformanceReport.tsx` — tab switch only: reads `?section=correlation|abandonment|adjustments` (`sections.ts`, unknown values fall back to Correlación) and renders one section. Only the active section mounts, so only its query runs.
- `SectionTabs.tsx` — segmented control "Correlación · Abandono · Ajustes" (buttons with `aria-pressed`). Changing tab replaces the query string, so a section can be linked.
- `CorrelationSection.tsx` + `CorrelationCard.tsx`, `AbandonmentSection.tsx`, `AdjustmentSection.tsx` + `AdjustmentCard.tsx`. Each section renders the whole `ReportView` with the tabs (and its own filters) in the filter slot, so the tabs never move and the header's PDF button exports the section on screen.
- `correlationData.ts`, `adjustmentData.ts` — pure: summary, readings, sort, filters, differences, PDF rows. `sections.module.css` holds the layout shared by the three sections.

### Behavior

- **Correlación (RF-40):** tiles Correlación más fuerte (r and program), Programas con datos ("3 de 9"), Sin datos suficientes. One card per program with a calculated coefficient: r as a dot on a −1…0…+1 track (green positive, red negative), the value, its reading ("Débil / Moderada / Fuerte" below 0.3 / 0.7, plus the sign) and the observations. Programs without a coefficient wait behind "Mostrar programas sin datos suficientes (n)" with their status. Sort: fuerza de la correlación (|r|, default), programa, observaciones. PDF: every program (calculated first) with r, reading, observations and status.
- **Abandono (RF-41):** the pending-definition state. Sessions store one completion flag for the whole session, not per exercise; the text says so. No PDF.
- **Ajustes (RF-42):** Sede and Programa selects next to the tabs (disabled while loading). One card per site and program: "Clientes con ajuste (n)" and "Promedio de la sede" as bars with their percentages, and the difference in points (green when the cohort is at or above the average, red below, gray when a rate is missing). Sort: diferencia (default, lowest first; missing ones last), sede, programa. PDF: Sede, Programa, Clientes con ajuste, Finalización con ajuste, Promedio de la sede, Diferencia; the subtitle names the filters.

### Open question (RF-41)

Abandonment per exercise needs data the schema does not store. Options: (a) record completion per exercise in a session, (b) approximate it as "sessions not completed of routines that contain the exercise", or (c) document REP-06b as not computable with this model. The screen keeps the pending state until the team decides.

### Removed

- The three stacked sections with their tables and hand-made charts, and `components/ToggleChips.tsx` (no longer used).
