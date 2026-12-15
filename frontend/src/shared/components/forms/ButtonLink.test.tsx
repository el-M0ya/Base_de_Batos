import { describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { ButtonLink } from './ButtonLink';

describe('ButtonLink', () => {
  it('is a link with the button look of its variant', () => {
    renderWithProviders(
      <MemoryRouter>
        <ButtonLink to="/routines/1002" variant="secondary" aria-label="Ver rutina #1002">
          Ver rutina
        </ButtonLink>
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: 'Ver rutina #1002' });
    expect(link).toHaveAttribute('href', '/routines/1002');
    expect(link).toHaveTextContent('Ver rutina');
    expect(link).toHaveClass('button', 'secondary', 'link');
  });
});
