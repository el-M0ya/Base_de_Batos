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
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-01',
    decision: 'APPROVED',
    observations: 'Buena progresión',
  },
  {
    idValidation: 502,
    idRoutine: 1007,
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-05',
    decision: 'REJECTED',
    observations: 'Revisar la intensidad',
  },
];

function renderResults(props: Partial<{
  rows: Rep03Result[];
  reviewerName: string;
  startDate: string | undefined;
  endDate: string | undefined;
  sortBy: keyof Rep03Result;
  sortDirection: 'asc' | 'desc';
}> = {}) {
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
        renderCard={(row) => <ValidationCard key={row.idValidation} row={row} canViewRoutine={true} />}
      />
    </MemoryRouter>,
  );
}

describe('ReviewerValidationsResults', () => {
  it('renders summary tiles with correct counts', () => {
    renderResults();
    expect(screen.getByText(t.tiles.totalValidations)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument(); // total
    expect(screen.getByText(t.tiles.approved)).toBeInTheDocument();
    expect(screen.getByText(t.tiles.rejected)).toBeInTheDocument();
    expect(screen.getByText(t.tiles.approvalRate)).toBeInTheDocument();
    expect(screen.getByText('50 %')).toBeInTheDocument();
  });

  it('renders segmented bar with legend', () => {
    renderResults();
    // SegmentedBar renders legend items with translated labels
    const aprobadaItems = screen.getAllByText(t.decisions.approved);
    const rechazadaItems = screen.getAllByText(t.decisions.rejected);
    // One from the legend, one from the badge
    expect(aprobadaItems.length).toBeGreaterThanOrEqual(1);
    expect(rechazadaItems.length).toBeGreaterThanOrEqual(1);
    // The legend shows "1" for each - use getAllByText
    const oneItems = screen.getAllByText('1');
    expect(oneItems.length).toBeGreaterThanOrEqual(2);
  });

  it('renders filter summary in filter bar (not results header)', () => {
    renderResults({ reviewerName: 'Ana Lorente', startDate: '2026-12-01', endDate: '2026-12-31' });
    // The filter summary "Revisor: Ana Lorente" is in the filter bar, not the results header
    // The results header shows "2 validaciones de Ana Lorente"
    expect(screen.getByText(/2 validaciones de Ana Lorente/)).toBeInTheDocument();
    // The filter dates are in the filter bar - check for "dic" which is the month
    const dicElements = screen.getAllByText(/dic/);
    expect(dicElements.length).toBeGreaterThanOrEqual(2); // one for start, one for end
  });

  it('renders sort select and direction button', () => {
    renderResults();
    expect(screen.getByLabelText(t.sortLabel)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.sortAsc })).toBeInTheDocument();
  });

  it('renders validation cards', () => {
    renderResults();
    const firstRow = sampleRows[0];
    const secondRow = sampleRows[1];
    if (firstRow && secondRow) {
      expect(screen.getByText(`Rutina #${firstRow.idRoutine}`)).toBeInTheDocument();
      expect(screen.getByText(`Rutina #${secondRow.idRoutine}`)).toBeInTheDocument();
    }
  });

  it('shows results count in header', () => {
    renderResults();
    // Header shows "2 validaciones de Ana Lorente"
    expect(screen.getByText(/2 validaciones de Ana Lorente/)).toBeInTheDocument();
  });
});