# Plan de Implementación: Reconstrucción de REP-02 "Ejercicios más utilizados"

## Resumen del Issue #250

El issue solicita rediseñar completamente el informe REP-02 para mostrar un **ranking de ejercicios más utilizados** con **paneles de distribución** (por intensidad y grupo muscular), siguiendo el prototipo visual en `frontend_models/detalle_de_informe_RE_02_y_variante_de_estado/screen.png`.

---

## Cambios Principales

### 1. Nueva Estructura de Archivos
Crear carpeta: `frontend/src/features/reports/exercise-usage/`

| Archivo | Responsabilidad |
|---------|----------------|
| `ExerciseUsageReport.tsx` | Contenedor principal: filtros, hook `useRep02`, chips de grupo muscular, ordenación, PDF |
| `ExerciseUsageResults.tsx` | Presentacional: layout de dos columnas (desktop) / una columna (móvil) |
| `UsageRankingItem.tsx` | Una fila del ranking: nº, nombre, badges, "n usos", barra proporcional |
| `UsageDistributionPanel.tsx` | Panel derecho: `SegmentedBar` intensidad + 3 tiles + barras "Por grupo muscular" |
| `exerciseUsageData.ts` | Lógica pura: totales, porcentajes, ranking, opciones de chips, filas PDF |

### 2. Componentes Existentes a Reutilizar
- `ProgramReportFilters` (filtros servidor: programa, desde, hasta)
- `ChoiceChips` (filtro pantalla: grupo muscular con contadores)
- `SegmentedBar` (distribución por intensidad)
- `IntensityLabel` (badge de intensidad)
- `Badge` (badge grupo muscular, tone="info", dot={false})
- `exportToPdf`, `captureChartAsPng`, `buildPdfTable` (exportación PDF)
- `useRep02` (hook de datos existente)

### 3. Componentes a Eliminar/Deprecar
- `Rep02View.tsx` → reemplazar por `ExerciseUsageReport.tsx`
- `rep02Data.ts` (función `rep02ChartData`) → lógica migrada a `exerciseUsageData.ts`
- `BarChartCanvas` + `ChartPanel` para REP-02 → ya no se usan (el gráfico ahora es el panel de distribución)

---

## Especificaciones Detalladas

### 3.1 `exerciseUsageData.ts` (Lógica Pura)

**Entrada**: `rows: Rep02Result[]`, `selectedMuscleGroup: string` (`'all'` o `idMuscleGroup`), `sort: { accessor, direction }`

**Salidas**:
```typescript
interface ExerciseUsageComputed {
  // Ranking ya ordenado y con rank (1-based)
  rankedRows: Array<Rep02Result & { rank: number }>;
  // Totales para el panel de distribución (filtrados por grupo muscular)
  totals: {
    byIntensity: Record<'LOW' | 'MEDIUM' | 'HIGH', number>;
    byMuscleGroup: Record<number, { name: string; count: number }>;
    grandTotal: number;
  };
  // Porcentajes calculados sobre totals.grandTotal
  percentages: {
    byIntensity: Record<'LOW' | 'MEDIUM' | 'HIGH', number>;
    byMuscleGroup: Record<number, number>;
  };
  // Opciones para ChoiceChips (con contadores)
  muscleGroupChips: ChoiceChipOption[];
  // Filas para PDF (mismo orden y filtro que pantalla)
  pdfRows: PdfTableRow[];
}
```

**Funciones exportadas**:
- `computeExerciseUsage(rows, selectedMuscleGroup, sort)` → `ExerciseUsageComputed`
- `getMuscleGroupChips(rows)` → `ChoiceChipOption[]`
- `sortRows(rows, accessor, direction)` → ya existe en shared

**Reglas de "Otros"**: En distribución por grupo muscular, mostrar máx. 6 grupos; el resto agrupar como "Otros" con suma de sus conteos.

### 3.2 `UsageRankingItem.tsx`

**Props**: `{ item: Rep02Result & { rank: number }, maxUsageCount: number, isTop3: boolean }`

**Visual**:
```
[1]  Press de banca plano           142 usos
     [Pecho] [Alta]   ████████████████████  (barra 6px, radius-pill, gradiente primary)
```

- Rank: fuente display, gris (`--color-text-subtle`); top 3 usan `--color-primary`
- Nombre: semibold
- "n usos": número en bold
- Badges bajo el nombre: `Badge tone="info" dot={false}` (grupo muscular) + `IntensityLabel`
- Barra proporcional: `width = (usageCount / maxUsageCount) * 100%`, 6px altura, `--radius-pill`, gradiente primary

### 3.3 `UsageDistributionPanel.tsx`

**Props**: `{ totals, percentages, chartRef: RefObject<HTMLDivElement> }`

**Estructura**:
```
┌ Distribución por intensidad ────────────────┐
│ ██████████████▓▓▓▓▓▓▓▓░░░░░░  ← SegmentedBar  │
│ ● Alta   ● Media   ● Baja                     │
│ 48 %     34 %      18 %                       │
│ 355 usos 251 usos  133 usos                   │
├──────────────────────────────────────────────┤
│ Por grupo muscular                            │
│ Pecho          32 %  ██████                   │
│ Piernas        29 %  █████                    │
│ Espalda        23 %  ████                     │
│ Brazos         16 %  ███                      │
└──────────────────────────────────────────────┘
```

- `SegmentedBar` con colores `--color-intensity-high/medium/low`
- 3 tiles: dot + nivel + % grande + "n usos"
- "Por grupo muscular": una línea por grupo (máx 6 + "Otros"), ordenados por share
- Cada línea: nombre, %, barra fina (mismo estilo que ranking item)
- `ref` en el contenedor para `captureChartAsPng` en PDF

### 3.4 `ExerciseUsageResults.tsx`

**Props**: `{ computed: ExerciseUsageComputed, onSortChange, chartRef, onExpandAll }`

**Layout Desktop (≥64rem = 1024px)**:
- Grid 2 columnas: `2fr` (ranking) / `1fr` (distribución)
- Ranking: header "12 resultados · Ordenar [Usos ▾] [↓]", lista items, botón "Ver los 42 resultados"
- Distribución: panel fijo a la derecha

**Layout Móvil (<40rem = 640px)**:
- Columna única: filtros → distribución (resumen) → ranking
- Chips envueltos bajo el nombre en cada item

### 3.5 `ExerciseUsageReport.tsx` (Contenedor)

**Estado local**:
- `appliedFilters` (programa, desde, hasta) — del formulario
- `selectedMuscleGroup` — `'all'` por defecto, actualizado por `ChoiceChips`
- `sort` — `{ accessor: 'usageCount', direction: 'desc' }` por defecto
- `expanded` — boolean para "Ver todos"

**Flujo**:
1. `ProgramReportFilters` → `onApply` setea `appliedFilters`
2. `useRep02(appliedFilters)` → `rows`
3. `computeExerciseUsage(rows, selectedMuscleGroup, sort)` → `computed`
4. `ChoiceChips` con `computed.muscleGroupChips` → `onChange` setea `selectedMuscleGroup`
5. Sort selector → `onSortChange` setea `sort`
6. PDF: usa `computed.pdfRows` + `chartRef.current` (distribution panel)

**Preselección de programa**: Igual que REP-01 actual (primer programa disponible para el usuario).

---

## Actualizaciones de Archivos Existentes

### 1. `reportsRegistry.ts`
- Mantener `rep-02` con `status: 'available'`
- El componente que renderiza la ruta `/reports/rep-02` debe cambiar a `ExerciseUsageReport`

### 2. `messages.ts` (i18n)
Agregar claves nuevas para REP-02:
```typescript
rep02: {
  // ... existentes ...
  rankingTitle: 'Ranking de uso',
  resultsCount: '{count} resultados',
  sortLabel: 'Ordenar',
  sortOptions: {
    usageCount: 'Usos',
    exerciseName: 'Ejercicio',
    muscleGroupName: 'Grupo muscular',
    routineIntensity: 'Intensidad',
  },
  sortDirection: {
    asc: '↑',
    desc: '↓',
  },
  usages: '{n} usos',
  viewAll: 'Ver los {n} resultados',
  distributionTitle: 'Distribución por intensidad',
  byIntensity: 'Por intensidad',
  byMuscleGroup: 'Por grupo muscular',
  others: 'Otros',
  pdfSubtitle: '{program} · {muscleGroup} · del {start} al {end}',
  muscleGroupFilterLabel: 'Grupo muscular',
}
```

### 3. `docs/frontend/reports.md`
Actualizar sección REP-02 con el nuevo diseño, capturas de pantalla, y especificación de aceptación.

---

## Criterios de Aceptación (del Issue)

- [ ] Abre con programa preseleccionado y muestra ranking ordenado por uso (más usado primero)
- [ ] Items del ranking muestran: rank, nombre, grupo muscular, intensidad, "n usos", barra proporcional
- [ ] Panel de distribución muestra shares de intensidad (SegmentedBar + 3 tiles) y shares por grupo muscular, recalculados al cambiar chip
- [ ] Chips de grupo muscular filtran instantáneamente sin nueva petición
- [ ] Desktop: dos columnas; Móvil: una columna con distribución primero; sin scroll horizontal
- [ ] PDF respeta orden + filtro de chip e incluye imagen del panel de distribución
- [ ] Tests para `exerciseUsageData.ts` (totales, porcentajes, ranking, "Otros"), ranking item y reporte
- [ ] `docs/frontend/reports.md` actualizado

---

## Plan de Implementación por Fases

### Fase 1: Lógica Pura y Tipos (Día 1)
- [ ] Crear `exerciseUsageData.ts` con `computeExerciseUsage`, tests unitarios
- [ ] Definir tipos `ExerciseUsageComputed`, `ChoiceChipOption` extendida
- [ ] Tests: totales por intensidad/grupo, porcentajes, ranking con rank numbers, "Otros", chips con contadores

### Fase 2: Componentes Presentacionales (Día 2)
- [ ] `UsageRankingItem.tsx` + tests visuales (storybook o vitest + testing-library)
- [ ] `UsageDistributionPanel.tsx` + tests (SegmentedBar integration, "Otros", ref para captura)
- [ ] `ExerciseUsageResults.tsx` + tests (layout desktop/móvil, sort selector, expand all)

### Fase 3: Contenedor y Integración (Día 3)
- [ ] `ExerciseUsageReport.tsx` integrando todo
- [ ] Conectar `ProgramReportFilters`, `useRep02`, `ChoiceChips`, sort, PDF
- [ ] Manejo de estados: loading, error, empty, ready
- [ ] Preselección de programa (reutilizar lógica de REP-01)

### Fase 4: Registro y Documentación (Día 4)
- [ ] Actualizar `reportsRegistry.ts` para usar `ExerciseUsageReport`
- [ ] Agregar traducciones en `messages.ts`
- [ ] Actualizar `docs/frontend/reports.md` sección REP-02
- [ ] Eliminar `Rep02View.tsx`, `rep02Data.ts`, `Rep02View.module.css`, `Rep02View.test.tsx`

### Fase 5: Tests de Integración y Pulido (Día 5)
- [ ] Tests de integración para `ExerciseUsageReport.tsx` (filtros, chips, sort, PDF, responsive)
- [ ] Verificar accesibilidad (ARIA, focus, keyboard)
- [ ] Revisar visual contra prototipo
- [ ] Limpieza de código muerto

---

## Dependencias Técnicas

- **Issue #248**: "Shared report issues: 'No hay datos' before searching, trainers get nothing in demo mode, filter card inside a card" — debe resolverse primero o en paralelo, ya que afecta `ProgramReportFilters` y `ReportView`.

---

## Estimación de Esfuerzo

| Fase | Días | Riesgo |
|------|------|--------|
| 1. Lógica pura | 1 | Bajo (funciones puras, bien testeables) |
| 2. Componentes UI | 2 | Medio (CSS responsive, SegmentedBar integration) |
| 3. Contenedor | 1 | Medio (estado, hooks, PDF) |
| 4. Registro/Docs | 0.5 | Bajo |
| 5. Tests/Pulido | 1 | Medio (tests de integración completos) |
| **Total** | **~5.5 días** | |

---

## Notas de Implementación

### CSS para `UsageRankingItem` (nuevo módulo)
```css
.item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: var(--space-3);
  align-items: start;
  padding: var(--space-3) var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.rank {
  font-family: var(--font-display);
  font-size: var(--text-lg);
  color: var(--color-text-subtle);
  line-height: 1;
}

.rank.top3 {
  color: var(--color-primary);
}

.nameColumn {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.exerciseName {
  font-weight: var(--weight-semibold);
  font-size: var(--text-sm);
}

.badges {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.usageCount {
  font-family: var(--font-display);
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  color: var(--color-text);
  white-space: nowrap;
}

.barContainer {
  grid-column: 1 / -1;
  margin-top: var(--space-2);
}

.bar {
  height: 6px;
  border-radius: var(--radius-pill);
  background: linear-gradient(90deg, var(--color-primary-deep), var(--color-primary));
  transition: width var(--transition-fast);
}
```

### CSS para `UsageDistributionPanel` (nuevo módulo)
```css
.panel {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
}

.section {
  margin-bottom: var(--space-5);
}

.section:last-child {
  margin-bottom: 0;
}

.intensityTiles {
  display: flex;
  gap: var(--space-3);
  margin-top: var(--space-3);
  flex-wrap: wrap;
}

.tile {
  flex: 1;
  min-width: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2);
  background: var(--color-surface-raised);
  border-radius: var(--radius-md);
}

.tilePercent {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
}

.tileCount {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.muscleGroupBars {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.mgBar {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: var(--space-3);
  align-items: center;
  font-size: var(--text-sm);
}

.mgBarValue {
  font-weight: var(--weight-semibold);
}

.mgBarVisual {
  height: 6px;
  border-radius: var(--radius-pill);
  background: linear-gradient(90deg, var(--color-primary-deep), var(--color-primary));
}
```

### Responsive Breakpoints (tokens.css)
- Desktop: `@media (min-width: 64rem)` → 1024px
- Tablet: `@media (min-width: 40rem) and (max-width: 63.9375rem)` → 640px-1023px
- Mobile: `@media (max-width: 39.9375rem)` → <640px

---

## Checklist Final

- [ ] `exerciseUsageData.ts` creado y testeado
- [ ] `UsageRankingItem.tsx` creado y testeado
- [ ] `UsageDistributionPanel.tsx` creado y testeado
- [ ] `ExerciseUsageResults.tsx` creado y testeado
- [ ] `ExerciseUsageReport.tsx` creado y testeado
- [ ] `messages.ts` actualizado
- [ ] `reportsRegistry.ts` actualizado
- [ ] `docs/frontend/reports.md` actualizado
- [ ] Archivos antiguos eliminados (`Rep02View.tsx`, `rep02Data.ts`, `Rep02View.module.css`, `Rep02View.test.tsx`)
- [ ] Tests de integración pasan
- [ ] Build y lint sin errores
- [ ] Revisión visual contra prototipo aprobada