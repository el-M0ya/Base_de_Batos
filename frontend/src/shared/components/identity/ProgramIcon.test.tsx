import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/test-utils';
import { ProgramIcon } from './ProgramIcon';

describe('ProgramIcon', () => {
  it.each([
    [undefined, 'medium'],
    ['small', 'small'],
  ] as const)('size %s uses the %s circle', (size, className) => {
    const { container } = renderWithProviders(
      size === undefined ? <ProgramIcon /> : <ProgramIcon size={size} />,
    );

    expect(container.firstElementChild).toHaveClass('icon', className);
  });

  it('is hidden from screen readers, since the program name sits next to it', () => {
    const { container } = renderWithProviders(<ProgramIcon />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it("takes the program's own tinted look when a program id is given", () => {
    const { container } = renderWithProviders(<ProgramIcon programId={2} />);

    const icon = container.firstElementChild as HTMLElement;
    expect(icon).toHaveClass('tinted');
    expect(icon.style.getPropertyValue('--round-icon-color')).toBe('var(--color-link)');
  });
});
