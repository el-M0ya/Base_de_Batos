import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { DashboardCard, type DashboardCardProps } from './DashboardCard';

function renderCard(overrides: Partial<DashboardCardProps> = {}) {
  return renderWithProviders(
    <MemoryRouter>
      <DashboardCard
        title="Rutinas por revisar"
        icon={<ClipboardCheck />}
        status="ready"
        link={{ to: '/routines/review', label: 'Ir a Revisión de rutinas' }}
        {...overrides}
      >
        <p>3 rutinas esperan tu revisión</p>
      </DashboardCard>
    </MemoryRouter>,
  );
}

describe('DashboardCard', () => {
  it('muestra el título, el contenido y el enlace cuando está listo', () => {
    renderCard();

    expect(screen.getByRole('article', { name: 'Rutinas por revisar' })).toBeInTheDocument();
    expect(screen.getByText('3 rutinas esperan tu revisión')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a Revisión de rutinas' })).toHaveAttribute(
      'href',
      '/routines/review',
    );
  });

  it('mientras carga muestra un marcador y oculta el contenido y el enlace', () => {
    renderCard({ status: 'loading' });

    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.getByRole('article')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('3 rutinas esperan tu revisión')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('si falla muestra el error y "Reintentar" llama a onRetry', async () => {
    const onRetry = vi.fn();
    const { user } = renderCard({ status: 'error', onRetry });

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar esta información.');
    expect(screen.queryByText('3 rutinas esperan tu revisión')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
