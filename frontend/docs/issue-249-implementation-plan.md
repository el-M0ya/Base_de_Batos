# Issue #249: REP-01 Redesign — Corrected Implementation Plan

---

## 0. Actual Repository State (from `feat/issue-248-shared-reports-foundation` branch)

Issue #248 is implemented on branch `feat/issue-248-shared-reports-foundation`. The following shared components **already exist** with these exact interfaces:

| Component | Status | Key Interface Details |
|---|---|---|
| `ReportView` | ✅ | `ReportViewState = 'coming-soon' \| 'idle' \| 'loading' \| 'error' \| 'empty' \| 'insufficient' \| 'ready'`; hides filters for `idle` |
| `ReportFilters` | ✅ | CSS Grid: `minmax(14rem, 2fr) repeat(2, minmax(10rem, 1fr)) auto`; no card styling; no spacer divs |
| `ReportResultsHeader` | ✅ | `SortOption = { value: string; label: string }`; `onSortChange(value)`, `onDirectionChange()`; `activeSort: string` |
| `ReportCardList` | ✅ | `renderItem({ item, key })`; semantic `<ul>`; `ariaLabel` required |
| `SegmentedBar` | ✅ | `Segment = { key: string; label: string; value: number; color: string }`; legend shows raw `value`; uses `color` (CSS variable), not `tone` |
| `useReportSort` | ✅ | `getSortValue(item, accessor)` for semantic sorting; returns `{ sortedRows, accessor, direction, setAccessor, setDirection, toggleDirection }` |
| `ReportDetailView` | ✅ | Generic config-driven view used by REP-01/02/03; handles auth, filters, query, state, sorting, export, auto-apply |

**Missing from #248 (must be done in #249):**
- REP-01 adapter: `toRate()` for ratios (backend sends Decimal strings)
- REP-01 adapter: `routine_name` → `routineName` mapping (optional backend field)
- Mock data: ratios as fractions (`0.3`), consistent program IDs

---

## 1. Dependency Management

**#249 assumes #248 is merged.** The shared components above are available. #249 only implements REP-01-specific pieces:

| #249 Task | Depends On |
|---|---|
| REP-01 `toRate()` in adapter | #248 merged |
| REP-01 `routineName` mapping | #248 merged |
| REP-01 mock data fixes | #248 merged |
| New REP-01 card layout (replacing `ReportDetailView` + `ReportSectionPanel`) | #248 merged (uses `ReportView`, `ReportFilters`, `ReportResultsHeader`, `ReportCardList`, `SegmentedBar`, `useReportSort`) |

---

## 2. Corrected State Logic for REP-01

The state machine must distinguish **filter options loading** from **report query loading**:

```
Options loading → Options error → Options loaded (0 programs) → idle
                                          ↓
                              Options loaded (≥1 program) → Auto-apply first program → Query loading
                                                                                      ↓
                                                                            Query error → error
                                                                                      ↓
                                                                            Query empty → empty
                                                                                      ↓
                                                                            Query ready → ready
```

**State derivation rules:**
- `idle`: `applied === null` AND options loaded successfully AND `availablePrograms.length === 0`
- `loading`: `applied !== null` AND `query.isLoading`
- `error`: `applied !== null` AND `query.isError`
- `empty`: `applied !== null` AND `!query.isLoading` AND `!query.isError` AND `rows.length === 0`
- `ready`: `applied !== null` AND `!query.isLoading` AND `!query.isError` AND `rows.length > 0`

**Auto-preselection:** Runs once after options load successfully (no loading/error) and programs exist. Selects first program alphabetically by name (`es-ES` locale). Uses `setTimeout` to defer state update (avoids synchronous setState in effect).

**No idle flash:** Auto-apply effect waits for `!isLoading && !isError` before checking program count.

---

## 3. Phase 0: Backend Adapter Fix (REP-01 only)

**File:** `features/reports/api/reportsApi.ts`

```typescript
// RawRep01Result - add optional routine_name from backend
interface RawRep01Result {
  id_routine: number;
  status: string;
  id_trainer_creator: number;
  trainer_name: string;
  creation_date: string;
  total_exercises: number;
  intensity_level: string;
  cardio_ratio: DecimalValue;      // CHANGED: was number, now DecimalValue
  strength_ratio: DecimalValue;
  flexibility_ratio: DecimalValue;
  covered_muscle_group_ids: number[];
  routine_name?: string | null;    // NEW: optional backend field
}

// In getRep01 mapping:
return rows.map((row): Rep01Result => ({
  idRoutine: row.id_routine,
  status: row.status,
  idTrainerCreator: row.id_trainer_creator,
  trainerName: row.trainer_name,
  creationDate: row.creation_date,
  totalExercises: row.total_exercises,
  intensityLevel: row.intensity_level,
  cardioRatio: toRate(row.cardio_ratio),      // APPLY toRate()
  strengthRatio: toRate(row.strength_ratio),  // APPLY toRate()
  flexibilityRatio: toRate(row.flexibility_ratio), // APPLY toRate()
  coveredMuscleGroupIds: row.covered_muscle_group_ids,
  routineName: row.routine_name ?? null,      // NEW: map to camelCase
}));
```

**File:** `features/reports/api/types.ts`

```typescript
export interface Rep01Result {
  idRoutine: number;
  status: string;
  idTrainerCreator: number;
  trainerName: string;
  creationDate: string;
  totalExercises: number;
  intensityLevel: string;
  cardioRatio: number;          // toRate returns number (not null for ratios)
  strengthRatio: number;
  flexibilityRatio: number;
  coveredMuscleGroupIds: number[];
  routineName?: string | null;  // NEW: optional camelCase domain field
}
```

**File:** `features/reports/api/reportsApi.mock.ts`

```typescript
// Fix ratios to fractions (0–1), consistent programId = 1
const rep01Rows: readonly MockRep01Row[] = [
  {
    programId: 1,
    idRoutine: 1001,
    status: 'APPROVED',
    // ...
    cardioRatio: 0.3,
    strengthRatio: 0.5,
    flexibilityRatio: 0.2,
    // ...
    routineName: 'Fuerza tren superior',  // NEW
  },
  // ...
];
```

**Test:** `reportsApi.test.ts` - verify `toRate` applied, `routineName` present, mock ratios are fractions.

---

## 4. Phase 1: REP-01 Data Layer (Pure Functions)

**File:** `features/reports/program-routines/programRoutinesData.ts` (NEW)

```typescript
import type { Rep01Result } from '../../api/types';
import { intensityKey, intensityName } from '../../../shared/i18n/intensityName';
import { formatPercent } from '../../../shared/i18n/formatPercent';

/** Summary tiles for report header. */
export interface SummaryData {
  total: number;
  distinctTrainers: number;
  avgExercises: number;        // 1 decimal, Spanish format
  approved: number;            // count of status === 'APPROVED'
  approvedLabel: string;       // "12 / 15 aprobadas"
}

/** Segment for SegmentedBar (intensity distribution). */
export interface IntensitySegment {
  key: 'HIGH' | 'MEDIUM' | 'LOW';
  label: string;               // 'Alta', 'Media', 'Baja'
  value: number;               // count
  color: string;               // CSS variable: --color-intensity-high/medium/low
}

/** Sort option for ReportResultsHeader (string-based). */
export interface Rep01SortOption {
  value: string;               // matches accessor key
  label: string;               // display label
}

/** Computes summary numbers. */
export function computeSummary(rows: readonly Rep01Result[]): SummaryData {
  const total = rows.length;
  const distinctTrainers = new Set(rows.map(r => r.idTrainerCreator)).size;
  const avgExercises = total > 0
    ? Math.round((rows.reduce((sum, r) => sum + r.totalExercises, 0) / total) * 10) / 10
    : 0;
  const approved = rows.filter(r => r.status === 'APPROVED').length;
  return { total, distinctTrainers, avgExercises, approved, approvedLabel: `${approved} / ${total} aprobadas` };
}

/** Intensity segments for SegmentedBar (order: HIGH, MEDIUM, LOW). */
export function intensitySegments(rows: readonly Rep01Result[]): IntensitySegment[] {
  const counts = { HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const row of rows) {
    const key = intensityKey(row.intensityLevel);
    if (key) counts[key]++;
  }
  return [
    { key: 'HIGH', label: 'Alta', value: counts.HIGH, color: 'var(--color-intensity-high)' },
    { key: 'MEDIUM', label: 'Media', value: counts.MEDIUM, color: 'var(--color-intensity-medium)' },
    { key: 'LOW', label: 'Baja', value: counts.LOW, color: 'var(--color-intensity-low)' },
  ];
}

/** 8 sort options for REP-01 (string-based for ReportResultsHeader). */
export const rep01SortOptions: Rep01SortOption[] = [
  { value: 'creationDate', label: 'Fecha (más reciente)' },
  { value: 'trainerName', label: 'Entrenador (A–Z)' },
  { value: 'status', label: 'Estado' },
  { value: 'intensityLevel', label: 'Intensidad (Baja → Alta)' },
  { value: 'totalExercises', label: 'Nº ejercicios' },
  { value: 'strengthRatio', label: '% Fuerza' },
  { value: 'cardioRatio', label: '% Cardio' },
  { value: 'flexibilityRatio', label: '% Flexibilidad' },
];

/** getSortValue for useReportSort - handles semantic intensity ordering. */
export function getRep01SortValue(item: Rep01Result, accessor: keyof Rep01Result): string | number {
  if (accessor === 'intensityLevel') {
    const key = intensityKey(item.intensityLevel);
    const order = { LOW: 1, MEDIUM: 2, HIGH: 3 };
    return order[key ?? ''] ?? 0;
  }
  if (accessor === 'status') {
    // APPROVED first, then others
    return item.status === 'APPROVED' ? 0 : 1;
  }
  // Default: return the raw value for sortRows to handle
  return item[accessor] ?? '';
}

/** PDF table rows with resolved muscle group names. */
export interface PdfRow {
  routine: string;
  trainer: string;
  date: string;
  status: string;      // translated
  intensity: string;   // translated
  exercises: number;
  strength: string;    // formatPercent
  cardio: string;
  flexibility: string;
  muscleGroups: string; // names joined, or '—'
}

export function toPdfRows(
  rows: readonly Rep01Result[],
  muscleGroupMap: Map<number, string>,
  programName: string,
  dateRange: { start?: string; end?: string }
): PdfRow[] {
  return rows.map(row => ({
    routine: row.routineName ?? `Rutina #${row.idRoutine}`,
    trainer: row.trainerName,
    date: row.creationDate, // will be formatted by buildPdfTable
    status: row.status,     // will be translated in column render
    intensity: intensityName(row.intensityLevel),
    exercises: row.totalExercises,
    strength: formatPercent(row.strengthRatio),
    cardio: formatPercent(row.cardioRatio),
    flexibility: formatPercent(row.flexibilityRatio),
    muscleGroups: row.coveredMuscleGroupIds.length > 0
      ? row.coveredMuscleGroupIds.map(id => muscleGroupMap.get(id) ?? `#${id}`).join(', ')
      : '—',
  }));
}
```

---

## 5. Phase 2: REP-01 Presentational Components

### 2.1 `CompositionBar.tsx` (report-local, only REP-01)

**File:** `features/reports/program-routines/CompositionBar.tsx` (NEW)

```typescript
interface CompositionBarProps {
  strength: number;    // 0–1 fraction
  cardio: number;      // 0–1 fraction
  flexibility: number; // 0–1 fraction
}

/** Fixed segment order: Fuerza → Cardio → Flexibilidad.
 * Colors from ExerciseTypeLabel tokens:
 *   --color-exercise-fuerza (purple/primary)
 *   --color-exercise-cardio (blue/link)
 *   --color-exercise-flexibilidad (green/success)
 * Never normalizes - draws ratios as received.
 * Legend below: "Fuerza 50 % · Cardio 30 % · Flexibilidad 20 %" using formatPercent
 * Height: 8px, --radius-pill
 */
```

### 2.2 `ProgramRoutineCard.tsx`

**File:** `features/reports/program-routines/ProgramRoutineCard.tsx` (NEW)

```typescript
interface ProgramRoutineCardProps {
  routine: Rep01Result & { routineName?: string | null };
  programName: string;
  programId: number;
  muscleGroupNames: string[];  // resolved via useMuscleGroups in container
}

/** Card Structure (vertical list, single column, calm colors): */
| Line | Content | Component |
|---|---|---|
| 1 (leading) | Program icon | `ProgramIcon programId={programId} size="small"` |
| 1 (title) | Routine name | `routineName(routine.routineName, routine.idRoutine)` |
| 1 (trailing) | Status | `RoutineStatusBadge status={routine.status}` (translated) |
| 2 | "Creada por {trainer} · {date}" | `formatDate(routine.creationDate)` |
| 3 | Intensity + exercise count | `IntensityLabel intensity={routine.intensityLevel}` + `plural(routine.totalExercises, { one: 'ejercicio', other: 'ejercicios' })` |
| 4 | Composition bar + legend | `CompositionBar` + text |
| 5 | Muscle groups (max 3 + "+n") | `Badge tone="info" dot={false}` each |
```

### 2.3 `ProgramRoutinesResults.tsx`

**File:** `features/reports/program-routines/ProgramRoutinesResults.tsx` (NEW)

```typescript
interface ProgramRoutinesResultsProps {
  rows: Rep01Result[];
  programName: string;
  programId: number;
  muscleGroupMap: Map<number, string>;
  sort: { accessor: string; direction: 'asc' | 'desc' };  // string-based for ReportResultsHeader
  onSortChange: (value: string) => void;                    // matches ReportResultsHeader
  onDirectionChange: () => void;
  summary: SummaryData;
  intensitySegments: IntensitySegment[];
}

/** Renders:
 * 1. Summary tiles (4 DashboardStat-like cards)
 * 2. SegmentedBar with intensitySegments
 * 3. ReportResultsHeader with 8 sort options (string-based)
 * 4. ReportCardList of ProgramRoutineCard
 */
```

---

## 6. Phase 3: REP-01 Container (New Implementation)

**File:** `features/reports/program-routines/ProgramRoutinesReport.tsx` (NEW)

**Architecture:** Separate administrator and trainer containers to avoid conditional hooks.

```typescript
// Shared logic extracted to avoid duplication
function useProgramRoutinesLogic({
  user,
  programOptionsQuery,
  routineQuery,
  muscleGroupsQuery,
}: {
  user: { role: 'administrator' | 'trainer'; id: string } | null;
  programOptionsQuery: { data: { programs?: { id: string; name: string }[]; trainers?: any[] } | undefined; isLoading: boolean; isError: boolean };
  routineQuery: { data: Rep01Result[] | undefined; isLoading: boolean; isError: boolean; refetch: () => void };
  muscleGroupsQuery: { data: MuscleGroup[] | undefined; isLoading: boolean; isError: boolean };
}) {
  // ... shared state, auto-apply, sort, PDF logic
}

// Administrator container
export function ProgramRoutinesReportAdmin() {
  const { user } = useAuth();
  const programOptionsQuery = useAdminReportOptions();
  const routineQuery = useRep01({ programId: applied?.programId ?? null, ... });
  const muscleGroupsQuery = useMuscleGroups();
  return <ProgramRoutinesReportCore user={user} programOptionsQuery={programOptionsQuery} routineQuery={routineQuery} muscleGroupsQuery={muscleGroupsQuery} />;
}

// Trainer container
export function ProgramRoutinesReportTrainer() {
  const { user } = useAuth();
  const programOptionsQuery = useTrainerReportPrograms();
  const routineQuery = useRep01({ programId: applied?.programId ?? null, ... });
  const muscleGroupsQuery = useMuscleGroups();
  return <ProgramRoutinesReportCore user={user} programOptionsQuery={programOptionsQuery} routineQuery={routineQuery} muscleGroupsQuery={muscleGroupsQuery} />;
}

// Core presentational + logic
function ProgramRoutinesReportCore({ user, programOptionsQuery, routineQuery, muscleGroupsQuery }) {
  const [applied, setApplied] = useState<AppliedFilters | null>(null);
  const [hasAutoApplied, setHasAutoApplied] = useState(false);

  // Normalize program options from both query shapes
  const availablePrograms = useMemo(() => {
    if (user?.role === 'administrator') {
      return programOptionsQuery.data?.programs?.map(p => ({ id: p.id, name: p.name })) ?? [];
    }
    return programOptionsQuery.data?.map(p => ({ id: String(p.id), name: p.name })) ?? [];
  }, [user?.role, programOptionsQuery.data]);

  // Muscle group map
  const muscleGroupMap = useMemo(() => {
    const map = new Map<number, string>();
    muscleGroupsQuery.data?.forEach(mg => map.set(mg.id, mg.name));
    return map;
  }, [muscleGroupsQuery.data]);

  // Auto-apply effect (runs once after options load)
  useEffect(() => {
    if (hasAutoApplied) return;
    if (programOptionsQuery.isLoading || programOptionsQuery.isError) return;
    if (availablePrograms.length === 0) return;

    const first = [...availablePrograms].sort((a, b) =>
      a.name.localeCompare(b.name, 'es-ES', { sensitivity: 'base' })
    )[0];

    setTimeout(() => {
      setApplied({ programId: Number(first.id), startDate: undefined, endDate: undefined });
      setHasAutoApplied(true);
    }, 0);
  }, [hasAutoApplied, programOptionsQuery.isLoading, programOptionsQuery.isError, availablePrograms]);

  // useReportSort with semantic intensity ordering
  const { sortedRows, accessor, direction, setAccessor, setDirection, toggleDirection } = useReportSort(
    routineQuery.data ?? [],
    {
      initialAccessor: 'creationDate',
      initialDirection: 'desc',
      getSortValue: getRep01SortValue,
    }
  );

  // State derivation for ReportView
  let state: ReportViewState;
  if (programOptionsQuery.isLoading) state = 'loading'; // options loading
  else if (programOptionsQuery.isError) state = 'error'; // options error
  else if (availablePrograms.length === 0) state = 'idle'; // no programs
  else if (routineQuery.isLoading) state = 'loading'; // query loading
  else if (routineQuery.isError) state = 'error'; // query error
  else if (applied === null) state = 'idle'; // shouldn't happen after auto-apply
  else if (!routineQuery.data?.length) state = 'empty';
  else state = 'ready';

  // PDF export - uses EXACT same sortedRows
  const chartWrapperRef = useRef<HTMLDivElement>(null);
  async function getExport(): Promise<PdfExportOptions> {
    const subtitleParts = [`${t.pdfProgramLabel}: ${programName}`];
    if (applied?.startDate) subtitleParts.push(`Del ${formatDate(applied.startDate)}`);
    if (applied?.endDate) subtitleParts.push(`al ${formatDate(applied.endDate)}`);
    const options: PdfExportOptions = {
      title: reportTitle,
      fileName: t.pdfFileName,
      subtitle: subtitleParts.join(' · '),
      table: buildPdfTable(pdfColumns, toPdfRows(sortedRows, muscleGroupMap, programName, applied)),
    };
    if (chartWrapperRef.current) {
      options.chartImage = await captureChartAsPng(chartWrapperRef.current);
    }
    return options;
  }

  return (
    <ReportView
      report={report}
      state={state}
      filters={<ProgramReportFilters onApply={setApplied} />}
      getExport={getExport}
      getExportWithoutChart={...}
      onRetry={() => void routineQuery.refetch()}
    >
      {state === 'ready' && (
        <div ref={chartWrapperRef}>
          <ProgramRoutinesResults
            rows={sortedRows}
            programName={programName}
            programId={applied!.programId}
            muscleGroupMap={muscleGroupMap}
            sort={{ accessor, direction }}
            onSortChange={setAccessor}
            onDirectionChange={toggleDirection}
            summary={computeSummary(sortedRows)}
            intensitySegments={intensitySegments(sortedRows)}
          />
        </div>
      )}
    </ReportView>
  );
}
```

**Key fixes:**
- No conditional hooks (separate admin/trainer containers)
- Normalized program options shape before logic
- Auto-apply effect deps: `[hasAutoApplied, isLoading, isError, availablePrograms]`
- `useReportSort` with `getSortValue` for intensity ordering
- PDF uses `sortedRows` from `useReportSort` (same as visible cards)
- Chart capture uses wrapper `ref`, not `SegmentedBar` ref
- State checks options loading first, then programs count, then query

---

## 7. Phase 4: Integration & Routing

**File:** `features/reports/detail/ReportContainer.tsx` - replace `Rep01View` import:

```typescript
import { ProgramRoutinesReportAdmin, ProgramRoutinesReportTrainer } from '../program-routines/ProgramRoutinesReport';

// In ReportContainer:
if (report.id === 'rep-01') {
  return user?.role === 'administrator' ? <ProgramRoutinesReportAdmin /> : <ProgramRoutinesReportTrainer />;
}
```

**File:** `features/reports/components/reportsRegistry.ts` - keep `format: 'tableAndChart'`.

---

## 8. Phase 5: Migration & Cleanup

**Remove obsolete files (no longer referenced after migration):**

| File | Reason |
|---|---|
| `features/reports/components/Rep01View.tsx` | Replaced by `ProgramRoutinesReport` |
| `features/reports/components/Rep01View.test.tsx` | Replaced by new tests |
| `features/reports/components/Rep01View.module.css` | No longer used |
| `features/reports/components/rep01Data.ts` | Replaced by `programRoutinesData.ts` |
| `features/reports/components/rep01Data.test.ts` | Replaced by new tests |
| `features/reports/components/ReportDetailView.tsx` | **Keep** - still used by REP-02/03 |
| `features/reports/components/ReportSectionPanel.tsx` | **Keep** - still used by REP-02/03/04/05/06 |

**Update documentation:**
- `docs/frontend/reports.md` - Update REP-01 section with new folder structure, card layout, sort options, segmented bar.

---

## 9. Phase 6: Tests

| File | Tests |
|---|---|
| `programRoutinesData.test.ts` | Summary numbers, intensity segments (HIGH→MEDIUM→LOW order), all 8 sort options, PDF rows (muscle group names, order), distinct trainer counting, Spanish decimal formatting (1 decimal), `getRep01SortValue` intensity mapping |
| `ProgramRoutineCard.test.tsx` | Renders name/fallback (`routineName` utility), status badge (translated), intensity label, composition bar with correct exercise-type colors, muscle group badges (max 3 + "+n"), handles missing `routineName` |
| `ProgramRoutinesReport.test.tsx` | Admin/trainer containers, auto-preselection (alphabetical es-ES), idle when no programs, options loading/error states, empty after filter, all 8 sort options change order, PDF uses `sortedRows`, subtitle includes program name + date range, muscle group names resolved (no numeric IDs), chart capture via wrapper ref |
| `CompositionBar.test.tsx` | Segment order fixed (Fuerza→Cardio→Flexibilidad), legend percentages via `formatPercent`, no normalization, colors match ExerciseTypeLabel tokens |
| `useReportSort` integration test | Semantic intensity ordering (LOW=1, MEDIUM=2, HIGH=3), stable sort, direction toggle, `getSortValue` called correctly |

---

## 10. Shared Component Contracts (Verified from #248 Branch)

### `SegmentedBar`
```typescript
interface Segment { key: string; label: string; value: number; color: string; }  // color = CSS variable
interface SegmentedBarProps { ariaLabel: string; segments: readonly Segment[]; }
```
**Legend:** Shows `label + " " + value` (raw count). REP-01 passes intensity counts.

### `ReportResultsHeader`
```typescript
interface SortOption { value: string; label: string; }
interface ReportResultsHeaderProps {
  count: number;
  sortOptions: readonly SortOption[];
  activeSort: string;              // value string
  direction: 'asc' | 'desc';
  onSortChange: (value: string) => void;
  onDirectionChange: () => void;
}
```

### `ReportCardList`
```typescript
interface ReportCardListItemProps<T> { key: string; item: T; }
interface ReportCardListProps<T> {
  items: readonly T[];
  renderItem: (props: ReportCardListItemProps<T>) => ReactNode;
  ariaLabel: string;
}
```

### `useReportSort`
```typescript
interface UseReportSortOptions<T> {
  initialAccessor: keyof T;
  initialDirection?: 'asc' | 'desc';
  getSortValue?: (item: T, accessor: keyof T) => string | number;
}
interface UseReportSortReturn<T> {
  sortedRows: T[];
  accessor: keyof T;
  direction: 'asc' | 'desc';
  setAccessor: (accessor: keyof T) => void;
  setDirection: (direction: 'asc' | 'desc') => void;
  toggleDirection: () => void;
}
```

---

## 11. Design Tokens (Verified)

| Purpose | Token | Value |
|---|---|---|
| Exercise: Fuerza | `--color-exercise-fuerza` | `var(--color-primary)` |
| Exercise: Cardio | `--color-exercise-cardio` | `var(--color-link)` |
| Exercise: Flexibilidad | `--color-exercise-flexibilidad` | `var(--color-success)` |
| Intensity: Low | `--color-intensity-low` | `#67e8f9` (cyan-300) |
| Intensity: Medium | `--color-intensity-medium` | `#fcd34d` (amber-300) |
| Intensity: High | `--color-intensity-high` | `#fda4af` (rose-300) |
| Radius pill | `--radius-pill` | existing |

---

## 12. Muscle Groups Loading/Error Behavior

```typescript
const muscleGroupsQuery = useMuscleGroups();
const muscleGroupMap = useMemo(() => {
  const map = new Map<number, string>();
  muscleGroupsQuery.data?.forEach(mg => map.set(mg.id, mg.name));
  return map;
}, [muscleGroupsQuery.data]);
// If loading/error: map empty → PDF/cards show '—' or '#id' fallback
// Never show raw numeric IDs in UI
```

---

## 13. Summary Calculations (Explicit)

| Metric | Formula |
|---|---|
| Total routines | `rows.length` |
| Distinct trainers | `new Set(rows.map(r => r.idTrainerCreator)).size` |
| Avg exercises | `Math.round((sum(totalExercises) / total) * 10) / 10` (1 decimal) |
| Approved | `rows.filter(r => r.status === 'APPROVED').length` |
| Approved label | `${approved} / ${total} aprobadas` |

---

## 14. File Tree Summary (New Files for #249)

```
features/reports/
├── program-routines/                    (NEW FOLDER)
│   ├── ProgramRoutinesReport.tsx        (NEW - admin + trainer containers + core)
│   ├── ProgramRoutinesReport.test.tsx   (NEW)
│   ├── ProgramRoutinesResults.tsx       (NEW - presentational)
│   ├── ProgramRoutinesResults.module.css (NEW)
│   ├── ProgramRoutinesResults.test.tsx  (NEW)
│   ├── ProgramRoutineCard.tsx           (NEW)
│   ├── ProgramRoutineCard.module.css    (NEW)
│   ├── ProgramRoutineCard.test.tsx      (NEW)
│   ├── CompositionBar.tsx               (NEW)
│   ├── CompositionBar.module.css        (NEW)
│   ├── CompositionBar.test.tsx          (NEW)
│   └── programRoutinesData.ts           (NEW - pure functions)
│   └── programRoutinesData.test.ts      (NEW)
├── detail/
│   └── ReportContainer.tsx              (MODIFIED: import new report)
├── api/
│   ├── reportsApi.ts                    (MODIFIED: toRate + routineName + DecimalValue ratios)
│   ├── reportsApi.mock.ts               (MODIFIED: mock ratios as fractions + routineName + programId=1)
│   └── types.ts                         (MODIFIED: Rep01Result adds routineName)
└── components/
    ├── Rep01View.tsx                    (REMOVED)
    ├── Rep01View.test.tsx               (REMOVED)
    ├── Rep01View.module.css             (REMOVED)
    ├── rep01Data.ts                     (REMOVED)
    └── rep01Data.test.ts                (REMOVED)
```

---

## 15. Verification Commands

```bash
# From frontend directory (verify actual package.json scripts first)
npm run lint && npm run typecheck && npm run test

# Specific test files
npm run test -- features/reports/program-routines/
npm run test -- features/reports/api/reportsApi.test.ts

# Build check
npm run build
```

**Note:** Verify `package.json` for exact script names (`test`, `test:run`, `lint`, `typecheck`, `build`).

---

## 16. Checklist for #248 Prerequisites (Must Be Merged)

Before starting #249, verify these exist in target branch:

- [ ] `ReportView` has `'idle'` state and hides filters for `idle`
- [ ] `ReportFilters` uses CSS Grid `minmax(14rem, 2fr) repeat(2, minmax(10rem, 1fr)) auto`, no card styling, no spacer divs
- [ ] `ReportResultsHeader` exists with string-based `SortOption`, `onSortChange(value)`, `onDirectionChange()`
- [ ] `ReportCardList` exists with `renderItem({ item, key })`, semantic `<ul>`
- [ ] `SegmentedBar` exists with `Segment = { key, label, value, color }`, legend shows raw values
- [ ] `useReportSort` exists with `getSortValue` for semantic sorting
- [ ] `ReportDetailView` exists (used by REP-02/03)

---

This plan uses the actual #248 branch interfaces, fixes state logic with proper options/query separation, avoids conditional hooks via separate containers, integrates with real `useReportSort` via `getSortValue`, ensures PDF uses exact `sortedRows`, adds required adapter fixes, and includes complete migration/cleanup.