import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen } from '../../test/test-utils';
import { SiteTable } from './SiteTable';

const registered = '2026-01-15T10:00:00.000Z';
/** The date as the table writes it (local time zone, Spanish). */
const shownDate = new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(
  new Date(registered),
);

describe('SiteTable', () => {
  it('lists the sites with the registration date in subtle gray', () => {
    renderWithProviders(
      <SiteTable
        data={[
          { id: 'site-1', name: 'Sede Centro', address: 'Calle 23', registrationDate: registered },
        ]}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText('Sede Centro')).toBeInTheDocument();
    expect(screen.getByText(shownDate)).toHaveClass('date');
  });

  it('writes a dash when the site has no registration date', () => {
    renderWithProviders(
      <SiteTable
        data={[{ id: 'site-2', name: 'Sede Norte', address: 'Calle 5' }]}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText('—')).toHaveClass('date');
  });
});
