import { BadgeList, type BadgeListItem } from '../../shared/components/badges/BadgeList';
import { Avatar } from '../../shared/components/identity/Avatar';
import { RoleName } from '../../shared/components/identity/RoleName';
import { messages } from '../../shared/i18n/messages';
import { roleLabel } from '../../shared/i18n/roleLabel';
import type { AuthenticatedUser } from '../../shared/types/roles';
import { SettingsCard } from './SettingsCard';
import styles from './AccountSection.module.css';

const t = messages.settings.account;

/** Props of the "Mi cuenta" card. */
export interface AccountSectionProps {
  /** Signed-in user. */
  user: AuthenticatedUser;
}

/**
 * Capability chips of a trainer; other roles have none.
 *
 * @param user - Signed-in user.
 */
function capabilityChips(user: AuthenticatedUser): BadgeListItem[] {
  if (user.role !== 'trainer') return [];
  const chips: BadgeListItem[] = [];
  if (user.capabilities.can_generate) chips.push({ id: 'can_generate', name: t.canGenerate });
  if (user.capabilities.can_validate) chips.push({ id: 'can_validate', name: t.canValidate });
  return chips;
}

/**
 * "Mi cuenta": who is signed in, read only, from the session.
 *
 * @remarks
 * Avatar, email and the role in its color (as in the sidebar session card).
 * Trainers also see green chips for what they can do with routines. Accounts
 * are managed by administrators, so the card ends with that note; an
 * administrator is pointed to Usuarios instead.
 *
 * @param props - Card properties.
 */
export function AccountSection({ user }: AccountSectionProps) {
  const chips = capabilityChips(user);
  return (
    <SettingsCard title={t.title}>
      <div className={styles.account}>
        <div className={styles.identity}>
          <Avatar />
          <div className={styles.names}>
            <span className={styles.email}>{user.email}</span>
            <RoleName role={user.role} name={roleLabel(user)} />
          </div>
        </div>
        {chips.length > 0 && <BadgeList label={t.capabilities} items={chips} />}
        <p className={styles.note}>{user.role === 'administrator' ? t.adminNote : t.note}</p>
      </div>
    </SettingsCard>
  );
}
