import { UserRound } from 'lucide-react';
import styles from './Avatar.module.css';

/** Props of the avatar. */
export interface AvatarProps {
  /** Profile picture URL; when missing, a generic person icon is shown. */
  src?: string | undefined;
}

/**
 * Round profile picture next to a person's name.
 *
 * @remarks
 * Accounts have no picture yet, so for now it always shows the default
 * person icon; `src` is ready for when they do. It is decorative (`alt=""`,
 * `aria-hidden`): the name next to it already says who it is.
 *
 * @param props - Avatar properties.
 */
export function Avatar({ src }: AvatarProps) {
  return (
    <span className={styles.avatar} aria-hidden="true">
      {src === undefined ? (
        <UserRound size={20} />
      ) : (
        <img className={styles.image} src={src} alt="" />
      )}
    </span>
  );
}
