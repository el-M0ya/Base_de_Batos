import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { UserRole } from '../../../shared/types/roles';
import { ReportContainer } from './ReportContainer';

const mocks = vi.hoisted(() => ({ useAuth: vi.fn() }));
vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../program-routines/ProgramRoutinesReport', () => ({
  ProgramRoutinesReportAdmin: () => <h1>Rutinas generadas por programa</h1>,
  ProgramRoutinesReportTrainer: () => <h1>Rutinas generadas por programa</h1>,
}));
vi.mock('../exercise-usage/ExerciseUsageReport', () => ({
  ExerciseUsageReport: () => <h1>Ejercicios más utilizados</h1>,
}));
vi.mock('../reviewer-validations/ReviewerValidationsReport', () => ({
  ReviewerValidationsReport: () => <h1>Rutinas validadas por revisor</h1>,
}));

function renderAt(path: string, role: UserRole) {
  mocks.useAuth.mockReturnValue({ user: { role } });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/reports/:id" element={<ReportContainer />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ReportContainer', () => {
  it.each([
    ['rep-01', 'Rutinas generadas por programa'],
    ['rep-02', 'Ejercicios más utilizados'],
    ['rep-03', 'Rutinas validadas por revisor'],
  ])('opens the available %s view for an allowed role', (id, title) => {
    renderAt(`/reports/${id}`, 'trainer');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title);
    expect(screen.queryByText('Próximamente')).not.toBeInTheDocument();
  });

  it('blocks a role the report does not allow', () => {
    renderAt('/reports/rep-03', 'client');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No tienes permiso para acceder a esta página.',
    );
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('lets a client open the report allowed for clients', () => {
    renderAt('/reports/rep-04', 'client');

    // Clients see their own progress, so the title speaks to them.
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Tu desempeño en la rutina',
    );
  });

  it('explains when the report does not exist', () => {
    renderAt('/reports/rep-99', 'administrator');

    expect(screen.getByText('Informe no encontrado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a informes' })).toBeInTheDocument();
  });
});
