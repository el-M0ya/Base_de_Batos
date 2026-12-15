import { SelectField, type SelectOption } from '../../../shared/components/forms/SelectField';
import { messages } from '../../../shared/i18n/messages';
import type { ProgramAccessOptions } from '../api/types';
import styles from '../components/ProgramAccessView.module.css';

const t = messages.programAccess.authorizations.filters;

/** Props of the authorization filters. */
export interface AuthorizationFiltersProps {
  /** Trainers and programs to choose from; `undefined` while they load. */
  options: ProgramAccessOptions | undefined;
  /** Selected trainer, or `''` for all. */
  trainerId: string;
  /** Selected program, or `''` for all. */
  programId: string;
  /** Called with the new trainer, or `''` for all. */
  onTrainerChange: (trainerId: string) => void;
  /** Called with the new program, or `''` for all. */
  onProgramChange: (programId: string) => void;
}

/**
 * Trainer and program filters of the authorization list.
 *
 * @remarks
 * "Todos…" is a real option (value `''`) rather than the field placeholder,
 * which `SelectField` disables, so the administrator can clear a filter.
 *
 * @param props - Filter properties.
 */
export function AuthorizationFilters({
  options,
  trainerId,
  programId,
  onTrainerChange,
  onProgramChange,
}: AuthorizationFiltersProps) {
  const trainerOptions: SelectOption[] = [
    { value: '', label: t.allTrainers },
    ...(options?.trainers ?? []).map((trainer) => ({ value: trainer.id, label: trainer.name })),
  ];
  const programOptions: SelectOption[] = [
    { value: '', label: t.allPrograms },
    ...(options?.programs ?? []).map((program) => ({ value: program.id, label: program.name })),
  ];

  return (
    <div className={styles.filters}>
      <SelectField
        label={t.trainerLabel}
        options={trainerOptions}
        value={trainerId}
        onChange={(event) => onTrainerChange(event.target.value)}
        disabled={options === undefined}
      />
      <SelectField
        label={t.programLabel}
        options={programOptions}
        value={programId}
        onChange={(event) => onProgramChange(event.target.value)}
        disabled={options === undefined}
      />
    </div>
  );
}
