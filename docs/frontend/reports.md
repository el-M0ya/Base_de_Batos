# Reports and PDF export

How the reporting foundation is organized (E3-09, #71), how to connect a real report once its backend query exists, and the known limitations.

**Status:** REP-05 and REP-06 are connected to their real/mock data queries and available from the catalog. REP-01 to REP-04 remain **Próximamente**. REP-06b still displays its documented pending-definition state because exercise-level abandonment is not defined by the session data. PDF export works today and is used by the exercise list and reports.

## 1. Pieces

| Piece            | File                                                     | Job                                                                                              |
| ---------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Registry         | `features/reports/reportsRegistry.ts`                    | Single source of every report: id, code, title, requirements, roles, status, icon, sections.     |
| Catalog page     | `features/reports/ReportsIndexPage.tsx` (+ `ReportCard`) | `/reports`: cards for the reports the user's role may see, search and status tabs.               |
| Catalog search   | `features/reports/filterReports.ts`                      | Pure filter by text (accent- and case-insensitive; code, RF and section titles too) and status.  |
| Detail container | `features/reports/components/ReportContainer.tsx`        | `/reports/:id`: finds the report, checks the role, dispatches connected report views and renders `ReportView`. |
| Detail view      | `features/reports/components/ReportView.tsx`             | Presentational skeleton: header, filters slot, export button and the body for each state.        |
| Result block     | `features/reports/components/ReportSectionPanel.tsx`     | One "chart + sortable table" block (RF-43). REP-06 renders three.                                |
| Chart wrapper    | `features/reports/components/ChartPanel.tsx`             | Thin wrapper over Recharts; supports a single or comparison series, fixed domains and reference lines. |
| PDF table        | `shared/export/buildPdfTable.ts`                         | Pure: columns + visible rows → plain-text `{ head, body }`, formatted like the screen.           |
| PDF document     | `shared/export/exportToPdf.ts`                           | Draws title, optional subtitle, generation date and table with jsPDF, then downloads it.         |
| Export button    | `shared/components/ExportPdfButton.tsx`                  | Reusable button: busy state, no double clicks, error alert.                                      |
| Shared sorting   | `shared/components/DataTable/sortRows.ts`                | The sort used by `DataTable`; callers reuse it so the PDF keeps the on-screen order.             |

## 2. Report ↔ requirement map

| Report | Requirements          | Title                                  | Roles (assumption)                 |
| ------ | --------------------- | -------------------------------------- | ---------------------------------- |
| REP-01 | RF-35                 | Rutinas generadas por programa         | administrator, trainer             |
| REP-02 | RF-36                 | Ejercicios más utilizados              | administrator, trainer             |
| REP-03 | RF-37                 | Rutinas validadas por revisor          | administrator, trainer             |
| REP-04 | RF-38                 | Desempeño de clientes en una rutina    | administrator, trainer, **client** |
| REP-05 | RF-39                 | Comparación de rutinas entre programas | administrator, trainer             |
| REP-06 | RF-40 + RF-41 + RF-42 | Análisis de rendimiento y abandono     | administrator, trainer             |

REP-06 has three independently loaded sections (intensity/performance correlation, highest abandonment, adjustments vs. site average) because the original item groups three queries. REP-06a charts calculated Pearson correlations only and keeps unavailable calculation statuses in its table. REP-06b shows a localized pending-definition state without fabricating ranking rows. REP-06c compares adjustment-client completion with the same program's site average. Each data section has its own table export, matching the sort order shown on screen.

> **To confirm with the team:** the requirements do not say which role may see each report. The split above is an assumption: reports about routines, programs and validations are for staff; REP-04 also includes clients because the functional requirements let clients consult their progress reports. Changing it only means editing `roles` in the registry.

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

1. Create the data hook in `features/reports/` (TanStack Query, same pattern as the other features), with the report filters as its parameters.
2. In `ReportContainer`, for that report id: keep the filter state, call the hook and map it to a `ReportViewState` (`isLoading` → `loading`, error → `error`, no rows → `empty`, below the minimum sample → `insufficient`, otherwise `ready`).
3. Render the filters in the `filters` slot and one `ReportSectionPanel` per query as `children`. Keep the active sort with `onSortChange`.
4. Pass `getExport` returning `{ title, fileName, subtitle, table }`, where `table = buildPdfTable(columns, sortRows(rows, sort.accessor, sort.direction))` and `subtitle` describes the active filters.
5. Set `status: 'available'` in the registry. The card then links to `/reports/<id>`.
6. Add tests for the hook and for the container states.

REP-05 follows this pattern in `components/ProgramDistributionReport.tsx`: it
loads all program distribution rows, groups exercise counts by program and
muscle group for the chart, uses the shared sortable table for the detailed
intensity rows, and exports that same table order to PDF. The backend currently
returns `balance_criteria_met = NULL` because the project's balance criteria
are unspecified; the screen labels this as pending instead of claiming a pass
or failure.

REP-06 follows the same pattern in `components/ProgramPerformanceReport.tsx`.
Its three query states are independent, so an unavailable REP-06b ranking does
not hide the correlation or adjustment results. Exports are per section because
the PDF helper accepts one table per file.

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
- Reuse the same `ColumnDef` list as the table, so headers and formatting match. Mark visual-only columns with `exportable: false`.
- The file is named `<fileName>-YYYY-MM-DD.pdf`; the document is landscape, with the FORJA purple table header.
- The exercise list (`features/exercises/ExercisesView.tsx`) is the reference implementation.

## 6. Known limitations

- **The PDF does not include the chart.** The issue makes it optional; only the table, title, subtitle and generation date are exported. The same data is always in the table.
- **One table per export.** `exportToPdf` draws one table. REP-06 exports each data section separately.
- **Lazy loading.** jsPDF and its table plugin are loaded with `import()` only when the user exports (verified in the build: they are separate chunks). Recharts is lazy-loaded through `ChartPanel` and is used by REP-05 and REP-06.
- **Standard PDF font.** jsPDF's built-in Helvetica covers Spanish characters (accents, ñ, —, …), which was checked with a generated file; characters outside Latin-1 would need an embedded font.
