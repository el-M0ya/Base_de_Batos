import { UserSearch } from 'lucide-react';
import { SelectField } from '../../../shared/components/SelectField';
import { messages } from '../../../shared/i18n/messages';
import type { PersonOption } from '../api/types';
import styles from './ClientPicker.module.css';

const t = messages.programAccess.enrollments;

/** Props of the client picker. */
export interface ClientPickerProps {
  /** Active clients to choose from. */
  clients: readonly PersonOption[];
  /** Client whose enrollments are shown. */
  clientId: string;
  /** Called with the newly chosen client. */
  onChange: (clientId: string) => void;
}

/**
 * Highlighted card with the client whose enrollments the screen shows.
 *
 * @remarks
 * The mobile prototype's version: one "Cliente" field. The desktop prototype
 * also wrote the client's name next to it, which repeated the selected value.
 * The email tells apart clients with the same name, as in the authorization form.
 *
 * @param props - Picker properties.
 */
export function ClientPicker({ clients, clientId, onChange }: ClientPickerProps) {
  return (
    <div className={styles.card}>
      <SelectField
        label={t.clientLabel}
        icon={<UserSearch size={18} />}
        options={clients.map((client) => ({
          value: client.id,
          label: `${client.name} · ${client.email}`,
        }))}
        value={clientId}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
