# App shell (navigation layout)

The frame around every signed-in page: the menu, the top bar and, on phones, the drawer and the bottom tab bar. It follows the Stitch prototypes in `frontend_models/app-shell/` (desktop, phone, phone with the drawer open).

**Status:** **Complete** — All features implemented and tested (E10-04 acceptance tests). Desktop and phone layouts complete with responsive breakpoints. Notifications bell placeholder maintained for future enhancement.

**Testing:** Verified via E10-04 acceptance tests (test_acceptance_admin.py, test_acceptance_trainer.py, test_acceptance_chief.py, test_acceptance_client.py). All role-based navigation, route guards, and responsive layouts verified.

## 1. What each size shows

|         | Desktop (wider than `40rem`)                                                    | Phone (`PHONE_MEDIA_QUERY`, up to `40rem`)                                      |
| ------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Top     | Top bar with the breadcrumb ("Gestión › Usuarios") and the settings gear        | ☰ button and the FORJA brand                                                   |
| Menu    | Sidebar: brand, menu grouped under General / Gestión / Entrenamiento / Análisis | Drawer from the left with the same grouped menu (48px rows)                     |
| Session | Card at the bottom of the sidebar: avatar, email, role, logout                  | The same card at the bottom of the drawer, with a "Configuración" link above it |
| Bottom  | —                                                                               | Tab bar with the four most used screens of the role                             |

Only one layout is rendered at a time (`useMediaQuery`), because the prototypes show different components.

The role under the email uses the role colors of Usuarios and the Inicio chip (shared `RoleName`, also used by Configuración): green for clients, blue for trainers and room chiefs ("Jefe de sala", a trainer with `can_validate`), bold violet for administrators. Administrators use `--color-primary-hover` instead of `--color-primary`: small `#8a4bff` text on the sidebar has 3.9:1 contrast (fails WCAG AA), `#9d66ff` has 4.9:1.

## 2. Where the menu comes from

Everything is declared in `app/routes.tsx`, still the only navigation file (E3-04):

- each menu route has a `group` (`general`, `management`, `training`, `analysis`) and a lucide `icon`;
- routes whose label is too long for a phone tab have a `shortLabel` ("Asignación de rutinas" → "Asignaciones");
- the order of `routes` is the order inside each group;
- detail routes (`/routines/:id`, `/reports/:id`) have a `group` but no icon: they stay out of the menu and still get a breadcrumb;
- `BOTTOM_NAV_PATHS` lists the candidate tabs per role; the bar shows the first four the session can see (a trainer without `can_generate` or `can_validate` has no "Rutinas", so "Informes" takes its place). Trainers get "Asignaciones" because assigning routines is their job (#204).

| Role          | Bottom tabs                              |
| ------------- | ---------------------------------------- |
| Administrator | Inicio, Usuarios, Asignaciones, Informes |
| Trainer       | Inicio, Rutinas, Asignaciones, Ajustes   |
| Client        | Inicio, Mi rutina, Ajustes, Informes     |

A new screen only needs its route with `group` and `icon`; it then appears in the sidebar, the drawer and the breadcrumb.

Configuración (`/settings`, `SETTINGS_PATH`) is the exception: it is open to every role but has `hideInMenu` and no `group`, because it is reached from the top bar gear (desktop) and the drawer link (phones), not from the menu.

## 3. Pieces

`AppLayout` is the container (the only shell piece with hooks); everything in `app/shell/` is presentational or pure.

| Piece          | File                                      | Job                                                                                                                                                                      |
| -------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Container      | `app/AppLayout.tsx`                       | Reads the session, URL and screen size; picks the layout; owns the drawer's open state.                                                                                  |
| Menu model     | `app/shell/menu.ts`                       | Pure helpers: visible entries, groups, bottom tabs, active entry, breadcrumb.                                                                                            |
| Brand          | `app/shell/ShellBrand.tsx`                | Filled bolt + "FORJA".                                                                                                                                                   |
| Grouped menu   | `app/shell/NavSections.tsx`               | One labelled list per group; `size="touch"` and `onNavigate` for the drawer.                                                                                             |
| Session card   | `app/shell/UserCard.tsx`                  | Avatar, email, colored role (`RoleName`), logout icon button.                                                                                                            |
| Sidebar        | `app/shell/Sidebar.tsx`                   | Sticky full-height column; only the menu scrolls, the card stays visible.                                                                                                |
| Top bar        | `app/shell/TopBar.tsx`                    | Breadcrumb as `nav` + `ol`, current page with `aria-current`; settings gear link, highlighted on `/settings`.                                                            |
| Phone top bar  | `app/shell/MobileTopBar.tsx`              | ☰ button (`aria-haspopup="dialog"`, `aria-expanded`) and the brand.                                                                                                     |
| Drawer         | `app/shell/NavDrawer.tsx`                 | Native `<dialog>` like the shared `Modal`: focus trap, Escape, focus back to ☰. Closes on ✕, outside tap or a chosen link. "Configuración" link above the session card. |
| Bottom tab bar | `app/shell/BottomNav.tsx`                 | Four tabs, icon above the short label; room for the phone home indicator (`safe-area-inset-bottom`).                                                                     |
| Role name      | `shared/i18n/roleLabel.ts`                | "Administrador", "Entrenador", "Jefe de sala" or "Cliente"; also used by the Inicio chip.                                                                                |
| Role color     | `shared/components/identity/RoleName.tsx` | The role name in its color; shared with Configuración.                                                                                                                   |

## 4. Active entry and breadcrumb

`activeMenuPath` highlights the most specific entry that matches the URL: on `/routines/review` only "Revisión de rutinas" is active (before, "Rutinas" was highlighted too), and `/routines/42` highlights "Rutinas". Home is active only on `/`.

`breadcrumbFor` uses React Router's `matchRoutes`, so `/routines/review` wins over `/routines/:id`. A route without a menu group (Configuración) shows only its name, and no menu entry is highlighted there. The 404 page has no breadcrumb.

## 5. Simplified from the prototypes

- The role in the session card is plain colored text under the email, without a chip or icon.
- No avatar in the top bars: the session card already shows who is signed in.
- No breadcrumb or bell on phones; settings is a drawer link instead of a top bar icon.
- The page keeps its own padding; the shell adds the same spacing the old layout had (1.5rem desktop, 1rem phones) and, on phones, room for the tab bar.

## 6. Trying it

`npm run dev` with `VITE_API_MODE=mock` (or unset) and log in with the demo accounts of `docs/frontend/dashboard.md`. For the phone layout, use the browser's device mode at a width of `40rem` (640px) or less.
