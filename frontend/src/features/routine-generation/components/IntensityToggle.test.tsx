import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { IntensityToggle } from './IntensityToggle';

describe('IntensityToggle', () => {
  it('marks the selected intensity and reports a new choice', async () => {
    const onChange = vi.fn();
    const { user } = renderWithProviders(<IntensityToggle value="medio" onChange={onChange} />);

    expect(screen.getByRole('group', { name: 'Intensidad objetivo' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Media' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Baja' })).not.toBeChecked();

    await user.click(screen.getByText('Alta'));

    expect(onChange).toHaveBeenCalledWith('alto');
  });

  it('locks every option while disabled', () => {
    renderWithProviders(<IntensityToggle value="bajo" onChange={vi.fn()} disabled />);

    for (const radio of screen.getAllByRole('radio')) expect(radio).toBeDisabled();
  });
});
