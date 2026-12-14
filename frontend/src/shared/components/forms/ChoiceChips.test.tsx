import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChoiceChips } from './ChoiceChips';

const options = [
  { value: 'ALL', label: 'Todas', count: 5 },
  { value: 'APPROVED', label: 'Aprobadas', count: 2 },
];

describe('ChoiceChips', () => {
  it('marks the selected chip and shows the counters', () => {
    render(<ChoiceChips legend="Estado" options={options} value="ALL" onChange={vi.fn()} />);

    expect(screen.getByRole('group', { name: 'Estado' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Todas 5' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Aprobadas 2' })).not.toBeChecked();
  });

  it('reports the chip the user picks', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ChoiceChips legend="Estado" hideLegend options={options} value="ALL" onChange={onChange} />,
    );

    await user.click(screen.getByRole('radio', { name: /Aprobadas/ }));

    expect(onChange).toHaveBeenCalledWith('APPROVED');
  });
});
