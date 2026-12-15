import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { SegmentedBar } from './SegmentedBar';

const segments = [
  { key: 'a', label: 'Cubiertos', value: 5, color: 'green' },
  { key: 'b', label: 'Sin cobertura', value: 0, color: 'orange' },
];

describe('SegmentedBar', () => {
  it('escribe cada valor en la leyenda, también los ceros', () => {
    render(<SegmentedBar label="Programas" segments={segments} />);

    const legend = within(screen.getByRole('list', { name: 'Programas' }));
    expect(legend.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Cubiertos 5',
      'Sin cobertura 0',
    ]);
  });

  it('solo dibuja los segmentos con valor, en proporción', () => {
    const { container } = render(<SegmentedBar label="Programas" segments={segments} />);

    const bar = container.querySelector('[aria-hidden="true"]');
    expect(bar?.children).toHaveLength(1);
    expect(bar?.children[0]).toHaveStyle({ flexGrow: '5' });
  });
});
