import type { ReactNode } from 'react';
import { UserSearch } from 'lucide-react';
import { messages } from '../../i18n/messages';
import type { PersonOption } from '../../types/users';
import { SelectField } from './SelectField';
import styles from './ClientPicker.module.css';

const t = messages.clientPicker;

/** Props of the client picker. */
export interface ClientPickerProps {
  /** Active clients to choose from. */
  clients: readonly PersonOption[];
  /** Client whose data the screen shows. */
  clientId: string;
  /** Called with the newly chosen client. */
  onChange: (clientId: string) => void;
  /** Optional button next to the select (below it on phones), e.g. "Asignar rutina". */
  action?: ReactNode;
  /** Optional content below the select, e.g. the client's programs. */
  children?: ReactNode;
}

/**
 * Highlighted card with the client an admin screen works on.
 *
 * @remarks
 * Used by the enrollment (E5-05) and routine assignment (E8-03) screens,
 * which list one client's records at a time. The email tells apart clients
 * with the same name. Without `action` or `children` the card stays narrow,
 * as the enrollment prototype shows it.
 *
 * @param props - Picker properties.
 */
export function ClientPicker({ clients, clientId, onChange, action, children }: ClientPickerProps) {
  const wide = action !== undefined || children !== undefined;
  return (
    <div className={wide ? `${styles.card} ${styles.wide}` : styles.card}>
      <div className={styles.row}>
        <div className={styles.field}>
          <SelectField
            label={t.label}
            icon={<UserSearch size={18} />}
            options={clients.map((client) => ({
              value: client.id,
              label: `${client.name} · ${client.email}`,
            }))}
            value={clientId}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
