import { describe, expect, it, vi } from 'vitest';
import { fireEvent, renderWithProviders, screen } from '../../../test/test-utils';
import { ProportionSliders } from './ProportionSliders';

/** Renders the sliders with spies for their callbacks. */
function renderSliders(proportions = { fuerza: 50, cardio: 30, flexibilidad: 20 }) {
  const onChange = vi.fn();
  const onReset = vi.fn();
  const rendered = renderWithProviders(
    <ProportionSliders proportions={proportions} onChange={onChange} onReset={onReset} />,
  );
  return { ...rendered, onChange, onReset };
}

describe('ProportionSliders', () => {
  it('shows one 5 % step slider per type with its percentage', () => {
    renderSliders();

    const strength = screen.getByRole('slider', { name: 'Fuerza' });
    expect(strength).toHaveValue('50');
    expect(strength).toHaveAttribute('step', '5');
    expect(strength).toHaveAttribute('aria-valuetext', '50 %');
    expect(screen.getByRole('slider', { name: 'Cardio' })).toHaveValue('30');
    expect(screen.getByRole('slider', { name: 'Flexibilidad' })).toHaveValue('20');
    expect(screen.getByText('Total: 100 %')).toBeInTheDocument();
  });

  it('reports only the slider that moved', () => {
    const { onChange } = renderSliders();

    fireEvent.change(screen.getByRole('slider', { name: 'Cardio' }), { target: { value: '45' } });

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith('cardio', 45);
  });

  it('warns while the total is not 100 %', () => {
    renderSliders({ fuerza: 50, cardio: 30, flexibilidad: 10 });

    expect(screen.getByText('Total: 90 % · debe sumar 100 %')).toBeInTheDocument();
  });

  it('restores the default split with "Limpiar"', async () => {
    const { user, onReset } = renderSliders();

    await user.click(screen.getByRole('button', { name: 'Limpiar' }));

    expect(onReset).toHaveBeenCalledOnce();
  });
});
