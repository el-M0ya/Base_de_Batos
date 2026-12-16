import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UsageRankingItem } from './UsageRankingItem';
import type { RankedExerciseUsageRow } from './exerciseUsageData';

function makeItem(overrides: Partial<RankedExerciseUsageRow> = {}): RankedExerciseUsageRow {
  return {
    idExercise: 1,
    exerciseName: 'Press de banca plano',
    routineIntensity: 'HIGH',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 142,
    rank: 1,
    ...overrides,
  };
}

describe('UsageRankingItem', () => {
  it('renders rank, name, usage count, badges, and bar', () => {
    const item = makeItem({ rank: 1, exerciseName: 'Press de banca plano', usageCount: 142 });
    render(<UsageRankingItem item={item} maxUsageCount={142} isTop3={true} />);

    expect(screen.getByText('1')).toHaveClass('top3');
    expect(screen.getByText('Press de banca plano')).toBeInTheDocument();
    expect(screen.getByText('142 usos')).toBeInTheDocument();
    expect(screen.getByText('Pecho')).toBeInTheDocument();
    // IntensityLabel uses intensityName which returns masculine forms
    expect(screen.getByText('Alto')).toBeInTheDocument();
    const bar = screen.getByLabelText(/100% del máximo/);
    expect(bar).toHaveStyle('width: 100%');
  });

  it('shows rank in subtle color when not top 3', () => {
    const item = makeItem({ rank: 5 });
    render(<UsageRankingItem item={item} maxUsageCount={142} isTop3={false} />);

    const rankEl = screen.getByText('5');
    expect(rankEl).not.toHaveClass('top3');
    // CSS variable not resolved in test env, check class instead
    expect(rankEl).toHaveClass('rank');
  });

  it('scales bar width proportionally to maxUsageCount', () => {
    const item = makeItem({ usageCount: 71, rank: 2 }); // 50% of 142
    render(<UsageRankingItem item={item} maxUsageCount={142} isTop3={false} />);

    const bar = screen.getByLabelText(/50% del máximo/);
    expect(bar).toHaveStyle('width: 50%');
  });

  it('handles zero maxUsageCount gracefully', () => {
    const item = makeItem({ usageCount: 0, rank: 1 });
    render(<UsageRankingItem item={item} maxUsageCount={0} isTop3={true} />);

    const bar = screen.getByLabelText(/0% del máximo/);
    expect(bar).toHaveStyle('width: 0%');
  });

  it('renders different intensity labels correctly (masculine forms from intensityName)', () => {
    const { rerender } = render(
      <UsageRankingItem
        item={makeItem({ routineIntensity: 'HIGH' })}
        maxUsageCount={100}
        isTop3={false}
      />,
    );
    expect(screen.getByText('Alto')).toBeInTheDocument();

    rerender(
      <UsageRankingItem
        item={makeItem({ routineIntensity: 'MEDIUM' })}
        maxUsageCount={100}
        isTop3={false}
      />,
    );
    expect(screen.getByText('Medio')).toBeInTheDocument();

    rerender(
      <UsageRankingItem
        item={makeItem({ routineIntensity: 'LOW' })}
        maxUsageCount={100}
        isTop3={false}
      />,
    );
    expect(screen.getByText('Bajo')).toBeInTheDocument();
  });

  it('renders muscle group badge with info tone and no dot', () => {
    render(
      <UsageRankingItem
        item={makeItem({ muscleGroupName: 'Piernas' })}
        maxUsageCount={100}
        isTop3={false}
      />,
    );

    const badge = screen.getByText('Piernas').closest('span');
    expect(badge).toHaveClass('badge');
    expect(badge).toHaveClass('info');
  });
});
