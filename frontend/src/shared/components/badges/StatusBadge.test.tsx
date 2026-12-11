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
});
