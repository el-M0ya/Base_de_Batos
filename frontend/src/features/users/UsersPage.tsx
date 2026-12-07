/**
 * Página de administración de usuarios (E4-06).
 *
 * @remarks
 * Renderiza `UsersContainer`, que dibuja la cabecera con "Crear cuenta", el
 * listado y el modal de creación. Es el componente que se registra en la ruta
 * `/users` de `app/routes.tsx`, protegido por el route guard para el rol
 * `administrator`.
 */
import { UsersContainer } from './UsersContainer';

/**
 * Página de administración de usuarios.
 */
export function UsersPage() {
  return <UsersContainer />;
}
