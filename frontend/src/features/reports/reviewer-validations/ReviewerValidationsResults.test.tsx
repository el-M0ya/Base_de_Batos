import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { messages } from '../../../shared/i18n/messages';
import type { Rep03Result } from '../api/types';
import { ReviewerValidationsResults } from './ReviewerValidationsResults';
import { ValidationCard } from './ValidationCard';

const t = messages.reports.rep03;

const sampleRows: Rep03Result[] = [
  {
    idValidation: 501,
    idRoutine: 1001,
    routineName: 'Fuerza tren superior',
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-01',
    decision: 'APPROVED',
    observations: 'Buena progresión',
  },
  {
    idValidation: 502,
    idRoutine: 1007,
    routineName: 'Resistencia y cardio',
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-05',
    decision: 'REJECTED',
    observations: 'Revisar la intensidad',
  },
];

function renderResults(
  props: Partial<{
    rows: Rep03Result[];
    reviewerName: string;
    startDate: string | undefined;
    endDate: string | undefined;
    sortBy: keyof Rep03Result;
    sortDirection: 'asc' | 'desc';
  }> = {},
) {
  return render(
    <MemoryRouter>
      <ReviewerValidationsResults
        rows={props.rows ?? sampleRows}
        reviewerName={props.reviewerName ?? 'Ana Lorente'}
        startDate={props.startDate}
        endDate={props.endDate}
        sortBy={props.sortBy ?? 'validationDate'}
        sortDirection={props.sortDirection ?? 'desc'}
        onSortChange={vi.fn()}
        onDirectionChange={vi.fn()}
        renderCard={(row) => <ValidationCard key={row.idValidation} row={row} />}
      />
    </MemoryRouter>,
  );
}

describe('ReviewerValidationsResults', () => {
  it('renders summary tiles with correct counts', () => {
    renderResults();
    expect(screen.getByText(t.tiles.totalValidations)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument(); // total
    // Approved count and rejected count both appear (also in legend)
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(t.tiles.approvalRate)).toBeInTheDocument();
    expect(screen.getByText('50 %')).toBeInTheDocument();
  });

  it('renders segmented bar with legend', () => {
    renderResults();
    const aprobadaItems = screen.getAllByText(t.decisions.approved);
    const rechazadaItems = screen.getAllByText(t.decisions.rejected);
    expect(aprobadaItems.length).toBeGreaterThanOrEqual(1);
    expect(rechazadaItems.length).toBeGreaterThanOrEqual(1);
    const oneItems = screen.getAllByText('1');
    expect(oneItems.length).toBeGreaterThanOrEqual(2);
  });

  it('renders filter summary in filter bar (not results header)', () => {
    renderResults({ reviewerName: 'Ana Lorente', startDate: '2026-12-01', endDate: '2026-12-31' });
    expect(screen.getByText(/2 validaciones de Ana Lorente/)).toBeInTheDocument();
    const dicElements = screen.getAllByText(/dic/);
    expect(dicElements.length).toBeGreaterThanOrEqual(2);
  });

  it('renders sort select and direction button', () => {
    renderResults();
    expect(screen.getByLabelText(t.sortLabel)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.sortAsc })).toBeInTheDocument();
  });

  it('renders validation cards with routine names', () => {
    renderResults();
    const firstRow = sampleRows[0];
    const secondRow = sampleRows[1];
    if (firstRow && secondRow && firstRow.routineName && secondRow.routineName) {
      expect(screen.getByText(firstRow.routineName)).toBeInTheDocument();
      expect(screen.getByText(secondRow.routineName)).toBeInTheDocument();
    }
  });

  it('shows results count in header', () => {
    renderResults();
    expect(screen.getByText(/2 validaciones de Ana Lorente/)).toBeInTheDocument();
  });
});
