import { describe, expect, it, vi } from 'vitest';
import { fireEvent, renderWithProviders, screen } from '../../../test/test-utils';
import { todayIsoDate } from '../../../shared/utils/isoDate';
import { EnrollmentForm } from './EnrollmentForm';

const client = { id: '5', name: 'Rodrigo Ramos', email: 'rodrigo@x.demo' };
const programs = [
  { id: '10', name: 'Movilidad' },
  { id: '11', name: 'Fuerza' },
];

/** Renders the form with a spy for its submit callback. */
function renderForm() {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const rendered = renderWithProviders(
    <EnrollmentForm client={client} programs={programs} onSubmit={onSubmit} onCancel={vi.fn()} />,
  );
  return { ...rendered, onSubmit };
}

describe('EnrollmentForm', () => {
  it('shows the client as read-only text', () => {
    renderForm();

    expect(screen.getByText('Rodrigo Ramos')).toBeInTheDocument();
    expect(screen.queryByLabelText('Cliente')).not.toBeInTheDocument();
  });

  it('requires a program and a valid date', async () => {
    const { user, onSubmit } = renderForm();

    fireEvent.change(screen.getByLabelText('Fecha de inscripción'), { target: { value: '' } });
    await user.click(screen.getByRole('button', { name: 'Inscribir' }));

    expect(screen.getByText('Elige un programa.')).toBeInTheDocument();
    expect(screen.getByText('Indica una fecha de inscripción válida.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends the client, the program and today as the default date', async () => {
    const { user, onSubmit } = renderForm();

    await user.selectOptions(screen.getByLabelText('Programa'), '11');
    await user.click(screen.getByRole('button', { name: 'Inscribir' }));

    expect(onSubmit).toHaveBeenCalledWith({
      clientId: '5',
      programId: '11',
      enrollmentDate: todayIsoDate(),
    });
  });
});
