import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { ReportCard } from './ReportCard';
import type { ReportDefinition } from '../components/reportsRegistry';

describe('ReportCard', () => {
  it('disables the action for a coming-soon report', () => {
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
    expect(screen.getByRole('button', { name: 'Próximamente' })).toBeDisabled();
  });
});
