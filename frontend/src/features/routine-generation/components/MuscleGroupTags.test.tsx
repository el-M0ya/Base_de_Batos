import { describe, expect, it } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { MuscleGroupTags } from './MuscleGroupTags';

const t = messages.routineGeneration.form;

describe('MuscleGroupTags', () => {
  it('lists the program muscle groups as tags', () => {
    renderWithProviders(
      <MuscleGroupTags
        groups={[
          { id: 1, name: 'Pecho' },
          { id: 3, name: 'Piernas' },
        ]}
        isLoading={false}
        isError={false}
      />,
    );

    const block = screen.getByRole('region', { name: t.muscleGroups });
    expect(within(block).getByRole('list', { name: t.muscleGroups })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Pecho',
      'Piernas',
    ]);
  });

  it('warns when the program covers no muscle group', () => {
    renderWithProviders(<MuscleGroupTags groups={[]} isLoading={false} isError={false} />);

    expect(screen.getByText(t.noMuscleGroups)).toBeInTheDocument();
  });

  it('shows the loading and error states', () => {
    const { rerender } = renderWithProviders(
      <MuscleGroupTags groups={undefined} isLoading isError={false} />,
    );
    expect(screen.getByText(t.muscleGroupsLoading)).toBeInTheDocument();

    rerender(<MuscleGroupTags groups={undefined} isLoading={false} isError />);
    expect(screen.getByText(t.muscleGroupsError)).toBeInTheDocument();
  });
});
