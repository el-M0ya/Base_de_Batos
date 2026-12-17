import { useState, type FormEvent } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { TextArea } from '../../../shared/components/forms/TextArea';
import { messages } from '../../../shared/i18n/messages';
import { adjustmentErrorMessage } from '../api/adjustmentErrorMessage';
import { CompositionEditor } from './CompositionEditor';
import {
  fromDraft,
  toDraft,
  validateDraft,
  type CompositionDraftRow,
  type CompositionErrors,
} from './compositionDraft';
import type { AdjustmentResolutionInput, CompositionEntry } from '../api/types';
import styles from '../components/AdjustmentForm.module.css';

const t = messages.adjustments.resolutionForm;

/** Props of the resolution form. */
export interface AdjustmentResolutionFormProps {
  /** Composition of the routine being adjusted; the editor starts from it. */
  originalComposition: readonly CompositionEntry[];
  /** Called with the validated values; a rejection is shown in the form. */
  onSubmit: (input: AdjustmentResolutionInput) => Promise<void>;
  /** Called when the trainer cancels. */
  onCancel: () => void;
  /** Disables the controls while the result is being saved. */
  isSubmitting?: boolean;
}

/**
 * Form in which the selected trainer records the adjustment (RF-34).
 *
 * @remarks
 * The trainer describes the adjustment and edits a copy of the original
 * composition. The form sends both; the backend creates the new routine from
 * them. If another trainer tries to resolve the request, the API answers 403
 * and the alert explains it.
 *
 * @param props - Form properties.
 */
export function AdjustmentResolutionForm({
  originalComposition,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: AdjustmentResolutionFormProps) {
  const [description, setDescription] = useState('');
  const [rows, setRows] = useState<CompositionDraftRow[]>(() => toDraft(originalComposition));
  const [descriptionError, setDescriptionError] = useState<string>();
  const [compositionErrors, setCompositionErrors] = useState<CompositionErrors>({});
  const [serverError, setServerError] = useState<string>();

  /** Validates the description and the composition, then sends the resolution. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextDescriptionError = description.trim() === '' ? t.descriptionRequired : undefined;
    const nextCompositionErrors = validateDraft(rows);
    setDescriptionError(nextDescriptionError);
    setCompositionErrors(nextCompositionErrors);
    if (nextDescriptionError !== undefined || Object.keys(nextCompositionErrors).length > 0) {
      return;
    }

    setServerError(undefined);
    try {
      await onSubmit({ description: description.trim(), composition: fromDraft(rows) });
    } catch (error) {
      setServerError(adjustmentErrorMessage(error, 'resolve'));
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {serverError !== undefined && <Alert>{serverError}</Alert>}
      <TextArea
        label={t.descriptionLabel}
        placeholder={t.descriptionPlaceholder}
        value={description}
        maxLength={2000}
        onChange={(event) => setDescription(event.target.value)}
        error={descriptionError}
        required
        autoFocus
        disabled={isSubmitting}
      />
      <CompositionEditor
        rows={rows}
        onChange={setRows}
        errors={compositionErrors}
        disabled={isSubmitting}
      />
      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {messages.common.cancel}
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {t.submit}
        </Button>
      </div>
    </form>
  );
}
