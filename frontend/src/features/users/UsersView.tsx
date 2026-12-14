/**
 * Vista presentacional del listado de usuarios (E4-06).
 *
 * @remarks
 * Recibe todo por `props`: no llama a la API, no usa rutas ni contexto global.
 * Renderiza una tabla ordenable con `DataTable`; cada fila muestra el nombre
 * con el correo debajo y tiene un menú "⋯" con Editar y Desactivar. El
 * contenedor (`UsersContainer`) provee los datos y manejadores.
 */
import { KeyRound, Pencil, Plus, UserX } from 'lucide-react';
import type { UserAccount, UserRole } from '../../shared/types/users';
import { ActionsMenu, type ActionsMenuItem } from '../../shared/components/actions/ActionsMenu';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { DataTable } from '../../shared/components/DataTable/DataTable';
import { ROLE_ICON } from '../../shared/components/identity/roleIcon';
import { messages } from '../../shared/i18n/messages';
import styles from './UsersView.module.css';

/**
 * Props de `UsersView`.
 */
export interface UsersViewProps {
  /** Lista de cuentas de usuario. */
  users: UserAccount[];
  /** `true` mientras se carga o guarda información. */
  loading: boolean;
  /** Mensaje de error o `null`. */
  error: string | null;
  /** Confirmation of the last action (e.g. a password reset), or `null`. */
  notice: string | null;
  /** Hides the confirmation. */
  onDismissNotice: () => void;
  /** Manejador para recargar la lista. */
  onReload: () => void;
  /** Manejador para desactivar una cuenta. */
  onDeactivate: (id: number) => void;
  /** Manejador para abrir el formulario de edición. */
  onEdit: (user: UserAccount) => void;
  /** Opens the "Restablecer contraseña" dialog. */
  onResetPassword: (user: UserAccount) => void;
  /** Opens the create account dialog. */
  onCreate: () => void;
}

/**
 * Formatea el rol para mostrarlo en la tabla.
 */
function formatRole(value: string | number | undefined): string {
  const labels: Record<string, string> = {
    administrator: messages.users.form.roleAdministrator,
    trainer: messages.users.form.roleTrainer,
    client: messages.users.form.roleClient,
  };
  return labels[String(value)] ?? String(value ?? '');
}

/**
 * Role with its colored icon, the same icons as the dashboard role chip.
 *
 * @remarks
 * The text keeps the normal color; only the icon carries the role color.
 * An unknown role is written as it comes, without an icon.
 */
function RoleLabel({ role }: { role: string }) {
  const Icon = role in ROLE_ICON ? ROLE_ICON[role as UserRole] : undefined;
  return (
    <span className={styles.role}>
      {Icon !== undefined && (
        <Icon size={16} className={`${styles.roleIcon} ${styles[role] ?? ''}`} aria-hidden="true" />
      )}
      {formatRole(role)}
    </span>
  );
}

/**
 * Formatea el estado para mostrarlo en la tabla.
 */
function formatStatus(value: string | number | undefined): string {
  const labels: Record<string, string> = {
    active: messages.users.status.active,
    inactive: messages.users.status.inactive,
  };
  return labels[String(value)] ?? String(value ?? '');
}

/**
 * Account cell: the name as the main text and the email under it, in grey.
 *
 * @remarks
 * The email tells apart people with the same name, so it stays visible
 * without needing a column of its own.
 */
function AccountCell({ user }: { user: UserAccount }) {
  return (
    <span className={styles.account}>
      <span className={styles.accountName}>{user.name}</span>
      <span className={styles.accountEmail}>{user.email}</span>
    </span>
  );
}

/** Props of a row's actions menu. */
interface UserActionsProps {
  /** Account the actions apply to. */
  user: UserAccount;
  /** Opens the edit panel. */
  onEdit: (user: UserAccount) => void;
  /** Opens the password reset dialog. */
  onResetPassword: (user: UserAccount) => void;
  /** Deactivates the account (the container asks for confirmation). */
  onDeactivate: (id: number) => void;
}

/**
 * "⋯" menu of one account: Editar, plus Restablecer contraseña and Desactivar
 * while the account is active.
 *
 * @remarks
 * There is no endpoint to reactivate an account, so an inactive one only
 * offers Editar (it cannot sign in, so a new password would not help). Desactivar uses the danger tone, like Eliminar elsewhere.
 * The menu is named after the account's name.
 */
function UserActions({ user, onEdit, onResetPassword, onDeactivate }: UserActionsProps) {
  const items: ActionsMenuItem[] = [
    { label: messages.common.edit, icon: <Pencil size={16} />, onSelect: () => onEdit(user) },
  ];
  if (user.status === 'active') {
    items.push({
      label: messages.users.resetPassword.menuItem,
      icon: <KeyRound size={16} />,
      onSelect: () => onResetPassword(user),
    });
    items.push({
      label: messages.users.deactivateButton,
      icon: <UserX size={16} />,
      onSelect: () => onDeactivate(user.id),
      tone: 'danger',
    });
  }
  return <ActionsMenu label={messages.common.rowActions(user.name)} items={items} />;
}

/**
 * Vista del listado de usuarios.
 */
export function UsersView({
  users,
  loading,
  error,
  notice,
  onDismissNotice,
  onReload,
  onDeactivate,
  onEdit,
  onResetPassword,
  onCreate,
}: UsersViewProps) {
  const columns: ColumnDef<UserAccount>[] = [
    {
      // First sortable column: DataTable sorts the accounts by name.
      accessor: 'name',
      header: messages.users.table.name,
      sortable: true,
      render: (user) => <AccountCell user={user} />,
    },
    {
      accessor: 'role',
      header: messages.users.table.role,
      sortable: true,
      format: (value: unknown) => formatRole(value as string | number | undefined),
      render: (user) => <RoleLabel role={user.role} />,
    },
    {
      accessor: 'status',
      header: messages.users.table.status,
      sortable: true,
      format: (value: unknown) => formatStatus(value as string | number | undefined),
    },
    {
      accessor: 'id',
      header: messages.users.table.actions,
      sortable: false,
      exportable: false,
      // The "⋯" explains itself; screen readers still hear "Acciones".
      hideHeader: true,
      render: (user) => (
        <UserActions
          user={user}
          onEdit={onEdit}
          onResetPassword={onResetPassword}
          onDeactivate={onDeactivate}
        />
      ),
    },
  ];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{messages.common.adminEyebrow}</p>
          <h1 className={styles.title}>{messages.users.title}</h1>
          <p className={styles.subtitle}>{messages.users.subtitle}</p>
        </div>
        <Button icon={<Plus size={18} aria-hidden="true" />} onClick={onCreate}>
          {messages.users.createButton}
        </Button>
      </header>

      {error && <Alert onDismiss={onReload}>{error}</Alert>}
      {notice && (
        <Alert variant="success" onDismiss={onDismissNotice}>
          {notice}
        </Alert>
      )}

      <section className={styles.content}>
        <DataTable
          columns={columns as unknown as ColumnDef<Record<string, unknown>>[]}
          data={users as unknown as Record<string, unknown>[]}
          loading={loading}
        />
      </section>
    </main>
  );
}
