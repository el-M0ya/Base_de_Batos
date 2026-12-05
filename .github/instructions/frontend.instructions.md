---
applyTo: "frontend/**"
---

# Frontend instructions

- Build UI with React and TypeScript, following the existing feature-based architecture.
- Keep API clients, mocks, types, hooks, containers/pages, and presentational views separated according to existing feature patterns.
- Use TanStack Query for server queries and cache; use `shared/api/httpClient.ts` for all real HTTP requests.
- Keep real and mock implementations compatible with the same feature API and types.
- Define all user-visible text in Spanish in `shared/i18n/messages.ts`; do not hardcode UI copy in components.
- Reuse components from `shared/components/` before creating new ones.
- Use design tokens from `shared/styles/tokens.css` and CSS Modules for feature-specific styles.
- Test frontend behavior with Vitest and Testing Library.
- Do not add dependencies without a clear need and justification.
- Keep changes limited to the current issue; do not alter unrelated functionality.

Run these existing validation scripts from `frontend/`:

- `npm run typecheck`
- `npm run lint`
- `npm run format:check`
- `npm run test`
- `npm run build`
