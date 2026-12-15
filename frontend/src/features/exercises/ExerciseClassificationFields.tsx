import { Alert } from '../../shared/components/feedback/Alert';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { SelectField, type SelectOption } from '../../shared/components/forms/SelectField';
import { exerciseTypeName } from '../../shared/i18n/exerciseTypeName';
import { intensityName } from '../../shared/i18n/intensityName';
import { messages } from '../../shared/i18n/messages';
import { useExerciseCatalogs } from '../../shared/hooks/useExercises';
import type { ExerciseClassificationInput } from '../../shared/types/exercise';
import type { ExerciseFormErrors } from './exerciseFormRules';

const t = messages.exercises.form;

/** Props of the muscle group, type and intensity selects. */
export interface ExerciseClassificationFieldsProps {
  /** Current selection. */
  value: ExerciseClassificationInput;
  /** Reports a changed field. */
  onChange: (field: keyof ExerciseClassificationInput, value: string) => void;
  /** Validation errors to show under each select. */
  errors: ExerciseFormErrors;
  /** Disables the selects while saving. */
  disabled: boolean;
}

/**
 * The three classification selects shared by the "Nuevo ejercicio" and
 * "Reclasificar ejercicio" forms, with their catalog loading and error states.
 *
 * @param props - Field properties.
 */
export function ExerciseClassificationFields({
  value,
  onChange,
  errors,
  disabled,
}: ExerciseClassificationFieldsProps) {
  const catalogsQuery = useExerciseCatalogs();

  // SelectField expects { value, label } pairs; the catalogs come in other shapes.
  const muscleGroupOptions: SelectOption[] = (catalogsQuery.data?.muscleGroups ?? []).map(
    (group) => ({ value: group.id, label: group.name }),
  );
  const typeOptions: SelectOption[] = (catalogsQuery.data?.exerciseTypes ?? []).map((type) => ({
    value: type,
    label: exerciseTypeName(type),
  }));
  const intensityOptions: SelectOption[] = (catalogsQuery.data?.intensityLevels ?? []).map(
    (level) => ({ value: level, label: intensityName(level) }),
  );

  return (
    <>
      {catalogsQuery.isLoading && <LoadingState message={t.catalogsLoading} />}
      {catalogsQuery.error !== null && catalogsQuery.error !== undefined && (
        <Alert>{t.catalogsError}</Alert>
      )}

      <SelectField
        label={t.muscleGroupLabel}
        placeholder={t.muscleGroupPlaceholder}
        options={muscleGroupOptions}
        value={value.muscleGroupId}
        onChange={(event) => onChange('muscleGroupId', event.target.value)}
        error={errors.muscleGroupId}
        disabled={disabled}
      />

      <SelectField
        label={t.typeLabel}
        placeholder={t.typePlaceholder}
        options={typeOptions}
        value={value.exerciseType}
        onChange={(event) => onChange('exerciseType', event.target.value)}
        error={errors.exerciseType}
        disabled={disabled}
      />

      <SelectField
        label={t.intensityLabel}
        placeholder={t.intensityPlaceholder}
        options={intensityOptions}
        value={value.intensity}
        onChange={(event) => onChange('intensity', event.target.value)}
        error={errors.intensity}
        disabled={disabled}
      />
    </>
  );
}
