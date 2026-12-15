import { CircleCheck, ClipboardList } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { SummaryCard, SummaryCards } from './SummaryCards';

describe('SummaryCards', () => {
  it('lists each label with its count, colored by its tone', () => {
    renderWithProviders(
      <SummaryCards label="Resumen">
        <SummaryCard label="Total" value={4} icon={ClipboardList} />
        <SummaryCard label="Aprobadas" value={3} icon={CircleCheck} tone="success" />
      </SummaryCards>,
    );

    const summary = within(screen.getByLabelText('Resumen'));
    const approved = summary.getByText('Aprobadas');
    expect(approved.tagName).toBe('DT');
    expect(approved.nextElementSibling?.textContent).toBe('3');
    expect(approved.parentElement).toHaveClass('card', 'success');
    expect(summary.getByText('Total').parentElement?.className).toBe('card');
  });

  it('hides the icon from screen readers', () => {
    const { container } = renderWithProviders(
      <SummaryCards label="Resumen">
        <SummaryCard label="Total" value={0} icon={ClipboardList} />
      </SummaryCards>,
    );

    expect(container.querySelector('.icon')).toHaveAttribute('aria-hidden', 'true');
  });
});
