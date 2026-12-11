import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/test-utils';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('shows the default person icon when there is no picture', () => {
    const { container } = renderWithProviders(<Avatar />);

    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();
  });

  it('shows the picture when there is one, hidden from screen readers', () => {
    const { container } = renderWithProviders(<Avatar src="/photo.png" />);

    expect(container.querySelector('img')).toHaveAttribute('src', '/photo.png');
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});
