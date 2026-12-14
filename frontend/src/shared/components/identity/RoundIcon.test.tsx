import { Building2 } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/test-utils';
import { RoundIcon } from './RoundIcon';

describe('RoundIcon', () => {
  it.each([
    [undefined, 'medium'],
    ['small', 'small'],
  ] as const)('size %s draws the icon in the %s circle', (size, className) => {
    const { container } = renderWithProviders(
      size === undefined ? (
        <RoundIcon icon={Building2} />
      ) : (
        <RoundIcon icon={Building2} size={size} />
      ),
    );

    expect(container.firstElementChild).toHaveClass('icon', className);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('is hidden from screen readers, since the name sits next to it', () => {
    const { container } = renderWithProviders(<RoundIcon icon={Building2} />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});
