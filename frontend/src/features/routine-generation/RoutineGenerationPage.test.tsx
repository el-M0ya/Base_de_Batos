import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRoutineApiMock, routineApiMock } from '../../shared/api/routines.mock';
import { messages } from '../../shared/i18n/messages';
import { fireEvent, renderWithQueryClient, screen, within } from '../../test/test-utils';
import { RoutineGenerationPage } from './RoutineGenerationPage';

const t = messages.routineGeneration;

/** Renders the screen with the in-memory APIs and a stand-in detail route. */
function renderPage() {
  return renderWithQueryClient(
    <MemoryRouter initialEntries={['/generate-routine']}>
      <Routes>
        <Route path="/generate-routine" element={<RoutineGenerationPage />} />
        <Route path="/routines/:id" element={<p>Detalle de rutina</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Name typed in every generation, so the result heading can be checked. */
const ROUTINE_NAME = 'Fuerza A';

/** Waits for the program list, names the routine and picks a program by name. */
async function chooseProgram(user: ReturnType<typeof renderPage>['user'], name: string) {
  const select = await screen.findByRole('combobox', { name: t.form.program });
  await user.type(screen.getByRole('textbox', { name: t.form.name }), ROUTINE_NAME);
  await user.selectOptions(select, name);
}

describe('RoutineGenerationPage', () => {
  beforeEach(() => {
    resetRoutineApiMock();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('offers only the programs where the trainer may generate', async () => {
    renderPage();

    const select = await screen.findByRole('combobox', { name: t.form.program });
    const options = within(select)
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options).toEqual([t.form.programPlaceholder, 'Fuerza', 'Acondicionamiento general']);
    expect(screen.queryByText(t.form.programUnverifiedHint)).not.toBeInTheDocument();
  });

  it('generates a routine and replaces the form with the result', async () => {
    const { user } = renderPage();
    await chooseProgram(user, 'Fuerza');
    expect(await screen.findByText('Espalda')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: t.form.submit }));

    expect(
      await screen.findByRole('heading', { name: t.result.title(ROUTINE_NAME) }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: t.form.submit })).not.toBeInTheDocument();
    expect(await screen.findByText('Press inclinado con mancuernas')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    expect(
      screen.getByText('Todos: 3 series × 10 repeticiones · 60 s de descanso'),
    ).toBeInTheDocument();
  });

  it('brings the form back with the same settings', async () => {
    const { user } = renderPage();
    await chooseProgram(user, 'Fuerza');
    await user.click(screen.getByRole('radio', { name: 'Alta' }));
    await user.click(screen.getByRole('button', { name: t.form.submit }));

    await user.click(await screen.findByRole('button', { name: t.result.generateAnother }));

    expect(screen.getByRole('textbox', { name: t.form.name })).toHaveValue(ROUTINE_NAME);
    expect(screen.getByRole('combobox', { name: t.form.program })).toHaveDisplayValue('Fuerza');
    expect(screen.getByRole('radio', { name: 'Alta' })).toBeChecked();
  });

  it('opens the generated routine', async () => {
    const { user } = renderPage();
    await chooseProgram(user, 'Fuerza');
    await user.click(screen.getByRole('button', { name: t.form.submit }));

    await user.click(await screen.findByRole('button', { name: t.result.viewRoutine }));

    expect(screen.getByText('Detalle de rutina')).toBeInTheDocument();
  });

  it('asks for a name and a program before generating', async () => {
    const generate = vi.spyOn(routineApiMock, 'generateRoutine');
    const { user } = renderPage();
    await screen.findByRole('combobox', { name: t.form.program });

    await user.click(screen.getByRole('button', { name: t.form.submit }));

    expect(screen.getByText(t.validation.nameRequired)).toBeInTheDocument();
    expect(screen.getByText(t.validation.programRequired)).toBeInTheDocument();
    expect(generate).not.toHaveBeenCalled();
  });

  it('names the exercise type the catalog cannot fill (CA-06)', async () => {
    const { user } = renderPage();
    await chooseProgram(user, 'Fuerza');
    fireEvent.change(screen.getByRole('slider', { name: 'Fuerza' }), { target: { value: '30' } });
    fireEvent.change(screen.getByRole('slider', { name: 'Flexibilidad' }), {
      target: { value: '40' },
    });

    await user.click(screen.getByRole('button', { name: t.form.submit }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      t.errors.notEnoughExercises('flexibilidad'),
    );
    expect(screen.getByRole('button', { name: t.form.submit })).toBeEnabled();
  });

  it('blocks a program without muscle groups', async () => {
    const { user } = renderPage();
    await chooseProgram(user, 'Acondicionamiento general');

    expect(await screen.findByText(t.form.noMuscleGroups)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.form.submit })).toBeDisabled();
  });

  it('warns when the backend does not say which programs allow generation', async () => {
    vi.spyOn(routineApiMock, 'listAuthorizedPrograms').mockResolvedValue([
      { id: 1, name: 'Fuerza' },
      { id: 2, name: 'Movilidad' },
    ]);
    renderPage();

    expect(await screen.findByText(t.form.programUnverifiedHint)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Movilidad' })).toBeInTheDocument();
  });

  it('tells a trainer without generation programs to ask an administrator', async () => {
    vi.spyOn(routineApiMock, 'listAuthorizedPrograms').mockResolvedValue([
      { id: 2, name: 'Movilidad', canGenerate: false },
    ]);
    renderPage();

    expect(await screen.findByText(t.noProgramsTitle)).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('offers a retry when the programs cannot be loaded', async () => {
    vi.spyOn(routineApiMock, 'listAuthorizedPrograms').mockRejectedValue(new Error('offline'));
    renderPage();

    expect(await screen.findByText(t.programsErrorTitle)).toBeInTheDocument();
  });

  it('sends the generated draft to review', async () => {
    const { user } = renderPage();
    await chooseProgram(user, 'Fuerza');
    await user.click(screen.getByRole('button', { name: t.form.submit }));

    await user.click(await screen.findByRole('button', { name: messages.routineSubmit.button }));

    expect(await screen.findByText(t.result.pendingStatus)).toBeInTheDocument();
    const routine = await routineApiMock.getRoutine(3001);
    expect(routine.status).toBe('PENDING_REVIEW');
  });
});
