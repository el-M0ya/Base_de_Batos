import { describe, expect, it } from 'vitest';
import { CircleCheck } from 'lucide-react';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it.each(['success', 'warning', 'info', 'error', 'neutral'] as const)(
    'writes the label next to a %s icon square',
    (tone) => {
      const { container } = renderWithProviders(
        <StatusBadge tone={tone} icon={CircleCheck}>
          Aprobada
        </StatusBadge>,
      );

      expect(screen.getByText('Aprobada')).toBeInTheDocument();
      const square = container.querySelector('.square');
      expect(square).toHaveClass(tone);
      expect(square).toHaveAttribute('aria-hidden', 'true');
      expect(square?.querySelector('svg')).toBeInTheDocument();
    },
  );

  it('draws a bigger square and icon when large', () => {
    const { container } = renderWithProviders(
      <StatusBadge tone="success" icon={CircleCheck} size="large">
        Aprobada
      </StatusBadge>,
    );

    const square = container.querySelector('.square');
    expect(square).toHaveClass('large');
    expect(square?.querySelector('svg')).toHaveAttribute('width', '20');
  });

  it('draws only the icon when the label is hidden, keeping the text for screen readers', () => {
    const { container } = renderWithProviders(
      <StatusBadge tone="success" icon={CircleCheck} size="large" hideLabel>
        Aprobada
      </StatusBadge>,
    );

    expect(screen.getByText('Aprobada')).toHaveClass('visuallyHidden');
    expect(container.firstElementChild).toHaveAttribute('title', 'Aprobada');
  });
});
