import type { ReactNode } from 'react';
import { Gauge, ListOrdered, Target } from 'lucide-react';
import { IntensityLabel } from '../../../shared/components/badges/IntensityLabel';
import { messages } from '../../../shared/i18n/messages';
import styles from './RoutineSummaryTiles.module.css';

const t = messages.routineDetail;

/** Props of the routine summary tiles. */
export interface RoutineSummaryTilesProps {
  totalExercises: number;
  /** Intensity as the backend sends it (`LOW`, `MEDIUM`, `HIGH`). */
  intensity: string;
  muscleGroupCount: number;
}

/** One tile: tinted icon square, small label and the value. */
function Tile({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className={styles.tile}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{children}</dd>
    </div>
  );
}

/**
 * Key numbers of a routine at a glance: exercises, intensity and muscle groups.
 *
 * @param props - Tile values.
 */
export function RoutineSummaryTiles({
  totalExercises,
  intensity,
  muscleGroupCount,
}: RoutineSummaryTilesProps) {
  return (
    <dl className={styles.tiles} aria-label={t.summaryLabel}>
      <Tile icon={<ListOrdered size={18} />} label={t.tiles.exercises}>
        {totalExercises}
      </Tile>
      <Tile icon={<Gauge size={18} />} label={t.tiles.intensity}>
        <IntensityLabel intensity={intensity} />
      </Tile>
      <Tile icon={<Target size={18} />} label={t.tiles.muscleGroups}>
        {muscleGroupCount}
      </Tile>
    </dl>
  );
}
