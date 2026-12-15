import { ButtonLink } from '../../shared/components/forms/ButtonLink';
import { RoleName } from '../../shared/components/identity/RoleName';
import type { UserRole } from '../../shared/types/roles';
import type { HeroAction } from './homeGreeting';
import styles from './HomeHero.module.css';

/** Props of the home hero. */
export interface HomeHeroProps {
  /** Today's date, e.g. "Martes, 15 de diciembre". */
  dateLabel: string;
  /** Greeting, e.g. "Buenas tardes, Laura Pérez". */
  title: string;
  /** Email of the signed-in account. */
  email: string;
  role: UserRole;
  /** Role as the shell names it, e.g. "Jefe de sala". */
  roleLabel: string;
  subtitle: string;
  /** Main button on the right, or `null` for none. */
  action: HeroAction | null;
}

/**
 * Header card of the home page: date, greeting, account and the role's main
 * action, on a violet glow like the routine pages' hero.
 *
 * @param props - Hero content.
 */
export function HomeHero({
  dateLabel,
  title,
  email,
  role,
  roleLabel,
  subtitle,
  action,
}: HomeHeroProps) {
  const ActionIcon = action?.icon;

  return (
    <header className={styles.hero}>
      <div className={styles.text}>
        <p className={styles.eyebrow}>{dateLabel}</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.account}>
          <span className={styles.email}>{email}</span>
          <span aria-hidden="true">·</span>
          <RoleName role={role} name={roleLabel} />
        </p>
        <p className={styles.subtitle}>{subtitle}</p>
      </div>
      {action !== null && ActionIcon !== undefined && (
        <div className={styles.action}>
          <ButtonLink to={action.to}>
            <ActionIcon size={18} aria-hidden="true" />
            {action.label}
          </ButtonLink>
        </div>
      )}
    </header>
  );
}
