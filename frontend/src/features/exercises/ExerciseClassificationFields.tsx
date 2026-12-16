import { Alert } from '../../shared/components/feedback/Alert';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { SelectField, type SelectOption } from '../../shared/components/forms/SelectField';
import { exerciseTypeName } from '../../shared/i18n/exerciseTypeName';
import { messages } from '../../shared/i18n/messages';
import { useExerciseCatalogs } from '../../shared/hooks/useExercises';
import type { ExerciseClassificationInput } from '../../shared/types/exercise';
import type { ExerciseFormErrors } from './exerciseFormRules';

const t = messages.exercises.form;

/** Props of the muscle group and type selects. */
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
 * The classification selects shared by the "Nuevo ejercicio" and
 * "Reclasificar ejercicio" forms.
 *
 * @remarks
 * The muscle-group catalog is paged in the admin page, so this loads the full
 * list from the `/catalogs/exercises` endpoint to fill the selector.
 */
export function ExerciseClassificationFields({
  value,
  onChange,
  errors,
  disabled,
}: ExerciseClassificationFieldsProps) {
  const catalogsQuery = useExerciseCatalogs();

  if (catalogsQuery.isLoading) return <LoadingState message={t.catalogsLoading} />;

  if (catalogsQuery.error !== null && catalogsQuery.error !== undefined) {
    return <Alert>{t.catalogsError}</Alert>;
  }

  const catalogs = catalogsQuery.data;
  const muscleGroupOptions: SelectOption[] = (catalogs?.muscleGroups ?? []).map((group) => ({
    value: group.id,
    label: group.name,
  }));
  const exerciseTypeOptions: SelectOption[] = (catalogs?.exerciseTypes ?? []).map((type) => ({
    value: type,
    label: exerciseTypeName(type),
  }));

  return (
    <>
      <SelectField
        label={t.muscleGroupLabel}
        name="muscleGroupId"
        value={value.muscleGroupId}
        onChange={(event) => onChange('muscleGroupId', event.target.value)}
        options={muscleGroupOptions}
        placeholder={t.muscleGroupPlaceholder}
        error={errors.muscleGroupId}
        disabled={disabled}
        required
      />
      <SelectField
        label={t.typeLabel}
        name="exerciseType"
        value={value.exerciseType}
        onChange={(event) => onChange('exerciseType', event.target.value)}
        options={exerciseTypeOptions}
        placeholder={t.typePlaceholder}
        error={errors.exerciseType}
        disabled={disabled}
        required
      />
    </>
  );
}
