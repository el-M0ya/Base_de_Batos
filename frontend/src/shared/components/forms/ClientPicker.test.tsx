import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { renderWithProviders } from '../../../test/test-utils';
import { ClientPicker } from './ClientPicker';

const clients = [
  { id: '1', name: 'Laura Pérez', email: 'laura@x.demo' },
  { id: '2', name: 'Mateo Paredes', email: 'mateo@x.demo' },
];

describe('ClientPicker', () => {
  it('offers each client as "name · email" and reports the new choice', () => {
    const onChange = vi.fn();
    renderWithProviders(<ClientPicker clients={clients} clientId="1" onChange={onChange} />);

    const select = screen.getByLabelText('Cliente');
    expect(select).toHaveValue('1');
    expect(
      screen.getByRole('option', { name: 'Mateo Paredes · mateo@x.demo' }),
    ).toBeInTheDocument();

    fireEvent.change(select, { target: { value: '2' } });

    expect(onChange).toHaveBeenCalledWith('2');
  });

  it('renders the optional action and content inside the card', () => {
    renderWithProviders(
      <ClientPicker
        clients={clients}
        clientId="1"
        onChange={vi.fn()}
        action={<button type="button">Asignar rutina</button>}
      >
        <p>Programas inscritos</p>
      </ClientPicker>,
    );

    expect(screen.getByRole('button', { name: 'Asignar rutina' })).toBeInTheDocument();
    expect(screen.getByText('Programas inscritos')).toBeInTheDocument();
  });
});
