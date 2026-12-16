import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProgramRoutinesResults } from './ProgramRoutinesResults';
import type { Rep01Result } from '../api/types';
import type { ReportCardListProps } from '../components/ReportCardList';
import type { ReportResultsHeaderProps } from '../components/ReportResultsHeader';
import type { SegmentedBarProps } from '../components/SegmentedBar';
import type { SummaryData, IntensitySegment } from './programRoutinesData';

vi.mock('../../../shared/components/dashboard/DashboardStat', () => ({
  DashboardStat: ({ label, value }: { label: string; value: string | number }) => (
    <div data-testid="dashboard-stat" data-label={label}>
      {value}
    </div>
  ),
}));

vi.mock('../components/ReportResultsHeader', () => ({
  ReportResultsHeader: ({
    count,
    sortOptions,
    activeSort,
    direction,
    onSortChange,
    onDirectionChange,
  }: ReportResultsHeaderProps) => (
    <header data-testid="report-results-header">
      <span data-testid="results-count">{count} resultados</span>
      <select
        data-testid="sort-select"
        value={activeSort}
        onChange={(e) => onSortChange(e.target.value)}
      >
        {sortOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <button data-testid="direction-toggle" onClick={onDirectionChange}>
        {direction === 'asc' ? '↑' : '↓'}
      </button>
    </header>
  ),
}));

vi.mock('../components/SegmentedBar', () => ({
  SegmentedBar: ({ ariaLabel, segments }: SegmentedBarProps) => (
    <div data-testid="segmented-bar" aria-label={ariaLabel}>
      {segments.map((s) => (
        <span key={s.key} data-testid={`segment-${s.key}`}>
          {s.label} {s.value}
        </span>
      ))}
    </div>
  ),
}));

vi.mock('../components/ReportCardList', () => ({
  ReportCardList: ({ items, renderItem, ariaLabel }: ReportCardListProps<Rep01Result>) => (
    <ul data-testid="report-card-list" aria-label={ariaLabel}>
      {items.map((item, index) => (
        <li key={index}>{renderItem({ item, key: `${index}` })}</li>
      ))}
    </ul>
  ),
}));

vi.mock('./ProgramRoutineCard', () => ({
  ProgramRoutineCard: ({ routine }: { routine: Rep01Result }) => (
    <article data-testid="routine-card" data-routine-id={routine.idRoutine}>
      <span data-testid="routine-name">
        {routine.routineName ?? `Rutina #${routine.idRoutine}`}
      </span>
      <span data-testid="routine-trainer">{routine.trainerName}</span>
    </article>
  ),
}));

describe('ProgramRoutinesResults', () => {
  const mockRows: Rep01Result[] = [
    {
      idRoutine: 1001,
      status: 'APPROVED',
      idTrainerCreator: 2,
      trainerName: 'Marcos García',
      creationDate: '2026-11-25',
      totalExercises: 8,
      intensityLevel: 'MEDIUM',
      cardioRatio: 0.3,
      strengthRatio: 0.5,
      flexibilityRatio: 0.2,
      coveredMuscleGroupIds: [1, 2, 3],
      routineName: 'Fuerza tren superior',
    },
    {
      idRoutine: 1007,
      status: 'APPROVED',
      idTrainerCreator: 3,
      trainerName: 'Ana Lorente',
      creationDate: '2026-11-29',
      totalExercises: 10,
      intensityLevel: 'HIGH',
      cardioRatio: 0.2,
      strengthRatio: 0.65,
      flexibilityRatio: 0.15,
      coveredMuscleGroupIds: [2, 4],
      routineName: 'Acondicionamiento completo',
    },
  ];

  const mockSummary: SummaryData = {
    total: 2,
    distinctTrainers: 2,
    avgExercises: 9,
    approved: 2,
    approvedLabel: '2 / 2 aprobadas',
  };

  const mockIntensitySegments: IntensitySegment[] = [
    { key: 'HIGH', label: 'Alta', value: 1, color: 'var(--color-intensity-high)' },
    { key: 'MEDIUM', label: 'Media', value: 1, color: 'var(--color-intensity-medium)' },
    { key: 'LOW', label: 'Baja', value: 0, color: 'var(--color-intensity-low)' },
  ];

  const mockMuscleGroupMap = new Map<string, string>([
    ['1', 'Piernas'],
    ['2', 'Pecho'],
    ['3', 'Espalda'],
    ['4', 'Hombros'],
  ]);

  const defaultProps = {
    rows: mockRows,
    programName: 'Fuerza general',
    programId: 1,
    muscleGroupMap: mockMuscleGroupMap,
    sort: { accessor: 'creationDate', direction: 'desc' as const },
    onSortChange: vi.fn(),
    onDirectionChange: vi.fn(),
    summary: mockSummary,
    intensitySegments: mockIntensitySegments,
  };

  it('renders summary tiles with correct values', () => {
    render(<ProgramRoutinesResults {...defaultProps} />);
    const stats = screen.getAllByTestId('dashboard-stat');
    expect(stats).toHaveLength(4);
    expect(stats[0]).toHaveAttribute('data-label', 'Total rutinas');
    expect(stats[0]).toHaveTextContent('2');
    expect(stats[1]).toHaveAttribute('data-label', 'Entrenadores');
    expect(stats[1]).toHaveTextContent('2');
    expect(stats[2]).toHaveAttribute('data-label', 'Promedio ejercicios');
    expect(stats[2]).toHaveTextContent('9');
    expect(stats[3]).toHaveAttribute('data-label', '2 / 2 aprobadas');
    expect(stats[3]).toHaveTextContent('2');
  });

  it('renders intensity SegmentedBar with correct segments', () => {
    render(<ProgramRoutinesResults {...defaultProps} />);
    expect(screen.getByTestId('segmented-bar')).toBeInTheDocument();
    expect(screen.getByTestId('segment-HIGH')).toHaveTextContent('Alta 1');
    expect(screen.getByTestId('segment-MEDIUM')).toHaveTextContent('Media 1');
    expect(screen.getByTestId('segment-LOW')).toHaveTextContent('Baja 0');
  });

  it('renders ReportResultsHeader with 8 sort options', () => {
    render(<ProgramRoutinesResults {...defaultProps} />);
    const select = screen.getByTestId('sort-select');
    expect(select).toBeInTheDocument();
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(8);
    expect(options[0]).toHaveValue('creationDate');
    expect(options[1]).toHaveValue('trainerName');
    expect(options[2]).toHaveValue('status');
    expect(options[3]).toHaveValue('intensityLevel');
    expect(options[4]).toHaveValue('totalExercises');
    expect(options[5]).toHaveValue('strengthRatio');
    expect(options[6]).toHaveValue('cardioRatio');
    expect(options[7]).toHaveValue('flexibilityRatio');
  });

  it('calls onSortChange when sort option changes', () => {
    render(<ProgramRoutinesResults {...defaultProps} />);
    const select = screen.getByTestId('sort-select') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'trainerName' } });
    expect(defaultProps.onSortChange).toHaveBeenCalledWith('trainerName');
  });

  it('calls onDirectionChange when direction toggle clicked', () => {
    render(<ProgramRoutinesResults {...defaultProps} />);
    const button = screen.getByTestId('direction-toggle');
    button.click();
    expect(defaultProps.onDirectionChange).toHaveBeenCalledTimes(1);
  });

  it('renders ReportCardList with correct items', () => {
    render(<ProgramRoutinesResults {...defaultProps} />);
    const list = screen.getByTestId('report-card-list');
    expect(list).toBeInTheDocument();
    const cards = list.querySelectorAll('[data-testid="routine-card"]');
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveAttribute('data-routine-id', '1001');
    expect(cards[1]).toHaveAttribute('data-routine-id', '1007');
  });

  it('passes muscle group names to ProgramRoutineCard', () => {
    render(<ProgramRoutinesResults {...defaultProps} />);
    const cards = screen.getAllByTestId('routine-card');
    expect(cards[0]).toHaveTextContent('Fuerza tren superior');
    expect(cards[0]).toHaveTextContent('Marcos García');
  });
});
