import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { ReportCard } from './ReportCard';
import type { ReportDefinition } from '../components/reportsRegistry';

const baseReport: ReportDefinition = {
  id: 'rep-03',
  code: 'REP-03',
  title: 'Rutinas validadas por revisor',
  description: 'Descripción del informe.',
  requirements: ['RF-37'],
  roles: ['administrator', 'trainer'],
  status: 'available',
  icon: ClipboardList,
};

describe('ReportCard', () => {
  it('makes the whole card a link to the report, without codes or requirements', () => {
    render(
      <MemoryRouter>
        <ReportCard report={baseReport} />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/reports/rep-03');
    expect(link).toHaveTextContent('Rutinas validadas por revisor');
    expect(link).toHaveTextContent('Descripción del informe.');
    expect(screen.queryByText('REP-03')).not.toBeInTheDocument();
    expect(screen.queryByText('RF-37')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows a coming-soon report as a plain card with a badge', () => {
    const report: ReportDefinition = {
      id: 'rep-coming-soon',
      code: 'REP-XX',
      title: 'Informe próximo',
      description: 'Descripción del informe próximo.',
      requirements: ['RF-XX'],
      roles: ['administrator', 'trainer'],
      status: 'coming-soon',
      icon: ClipboardList,
    };

    render(
      <MemoryRouter>
        <ReportCard report={report} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('Próximamente')).toBeInTheDocument();
  });
});
