# UI Text Guidelines

How to write every piece of text a user can see or hear in the frontend: labels, buttons, titles, messages, placeholders and screen-reader text.

**Goal:** the application reads as if one person wrote it, with correct Spanish spelling, in Spanish (the default) and English.

## 1. Language split

| What                                                           | Language                                                       |
| -------------------------------------------------------------- | -------------------------------------------------------------- |
| Text shown to users (UI)                                       | **Spanish** (default) and **English**, chosen in Configuración |
| Code, identifiers, file names, comments, commit messages, docs | **English**                                                    |

Dictionary keys are code, so they are in English; their values are UI text, in the dictionary's language:

```ts
login: {
  submit: 'Entrar',              // key in English, value in Spanish
  forgotPassword: '¿Has olvidado tu contraseña?',
},
```

## 2. Where text lives: `messages.ts` only

All UI text lives in two dictionaries with the same keys: [`messages.es.ts`](../../frontend/src/shared/i18n/messages.es.ts) (Spanish) and [`messages.en.ts`](../../frontend/src/shared/i18n/messages.en.ts) (English). Components import `messages` from [`messages.ts`](../../frontend/src/shared/i18n/messages.ts), which is the dictionary of the chosen language; they never contain literal UI text.

```tsx
// ✅ Do
<Button>{messages.login.submit}</Button>

// ❌ Don't
<Button>Entrar</Button>
```

This applies to **invisible** text too: `aria-label`, `title`, `alt`, and anything a screen reader announces.

Why:

- Spelling and tone can be reviewed in one file.
- The same sentence is never written twice in two slightly different ways.
- Every text exists in both languages (see section 8).

Organisation:

- Group keys by screen or component: `login`, `alert`, `modal`, `states`…
- Name keys after their purpose, not their text: `emailRequired`, not `introduceTuCorreo`.
- Keep the Spanish object `as const`, so TypeScript catches misspelled keys. The English one is typed as `Messages` (the shape of the Spanish one), so a key missing or left over in either file fails `npm run typecheck`.

**Exception:** test files may use literal Spanish strings in queries such as `getByRole('button', { name: 'Entrar' })`. A test that reads the text the user sees also checks that the text is right.

## 3. Spelling and typography

- **Accents and `ñ` are mandatory:** _sesión, contraseña, aún, está, válido, número_.
  - Common traps: **aún** ("still": _¿Aún no tienes cuenta?_) vs **aun** ("even"); **sólo/solo** → always write _solo_.
- **Opening marks are mandatory:** _¿…?_ and _¡…!_
- **Ellipsis:** use the single character `…`, not three dots: _Cargando…_
- **Quotes:** use Spanish angle quotes for names inside a sentence: _¿Eliminar «Press de banca»?_
- **Capitalisation:** use sentence case. Only the first word and proper nouns are capitalised.
  - ✅ _Crear cuenta_, _Banco de ejercicios_
  - ❌ _Crear Cuenta_, _BANCO DE EJERCICIOS_. If uppercase is wanted visually, do it in CSS (`text-transform`), never in the text.
- **Final period:** full sentences (descriptions, error messages) end with a period. Labels, buttons and titles do not.

## 4. Tone

- **Address the user as _tú_**, never _usted_, as the FORJA mockups do: _Introduce **tu** correo_, _Verifica **tus** credenciales_.
- Be short, clear and friendly. Avoid jargon such as _registro_, _entidad_, _request_ or _payload_.
- Never blame the user. Prefer _El correo no tiene un formato válido_ over _Has escrito mal el correo_.

## 5. Text by element

| Element                    | Rule                                                                              | Examples                                                                      |
| -------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Buttons**                | A verb in the **infinitive** + object when needed. Says exactly what will happen. | _Entrar_, _Crear cuenta_, _Registrar ejercicio_, _Reintentar_                 |
| **Destructive buttons**    | Name the action itself, never a generic _Aceptar_ / _Sí_.                         | _Eliminar_, not _Aceptar_                                                     |
| **Screen and card titles** | Short noun phrase, or an imperative for a single-task screen.                     | _Banco de ejercicios_, _Inicia sesión_                                        |
| **Field labels**           | Noun, no colon, always visible.                                                   | _Correo electrónico_, _Sede de entrenamiento_                                 |
| **Placeholders**           | An **example**, never the only instruction (they disappear when typing).          | _tu.correo@gmail.com_                                                         |
| **Hints**                  | Short requirement, shown before the user fails it.                                | _Mínimo 8 caracteres_                                                         |
| **Empty states**           | Title says what is missing; description says what to do.                          | _Aún no hay ejercicios_ / _Registra el primero para empezar a crear rutinas._ |
| **Loading**                | _Cargando…_, or more specific: _Cargando ejercicios…_                             |                                                                               |

## 6. Error messages

An error message answers two questions: **what happened** and **what the user can do**.

| ❌ Don't                                   | ✅ Do                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| _Error 401_                                | _Correo o contraseña incorrectos. Verifica tus credenciales._                  |
| _Network error_                            | _No se pudieron cargar los datos. Comprueba tu conexión e inténtalo de nuevo._ |
| _Duplicate key violates unique constraint_ | _Ya existe un ejercicio con ese nombre en este grupo muscular._                |
| _Campo inválido_                           | _Introduce tu correo electrónico._                                             |

Rules:

- **Never show technical details** (status codes, exception names, SQL, stack traces). They go to the browser console for developers.
- **Field errors** go under their field, through the `error` prop of `TextField` / `SelectField`.
- **Errors of a whole action** (login rejected, save failed) go in an `Alert` above the form.
- **A screen that could not load** shows `ErrorState` with a retry button.
- Map the backend's stable error codes to messages in **one place** per feature, never inside views.

## 7. Accessibility text

- Icon-only buttons need an `aria-label` from `messages.ts`: _Cerrar_, _Descartar_, _Mostrar contraseña_.
- Decorative icons get `aria-hidden="true"` and no text.
- Do not repeat what is already visible: a button with the text _Entrar_ needs no `aria-label`.

## 8. Languages

Spanish is the default; English is picked in Configuración › Idioma (see `settings.md`).

1. **Where the choice lives:** with the other display preferences, in `localStorage` (`forjafit:preferences`, field `language`). `shared/i18n/locale.ts` reads it once at startup and exports `language` and `intlLocale`.
2. **Switching reloads the page.** Screens read their texts when their module loads (`const t = messages.x`), so `messages` is picked once, in `messages.ts`. Configuración stores the new language and reloads; nothing else needs to know.
3. **`<html lang>`** follows the language (`applyPreferences`), so screen readers pronounce the text correctly.
4. **Dates, numbers and plurals** use `intlLocale`: `formatDate`, `formatPercent`, `plural` and any `Intl` formatter. Never pass `'es'` to a formatter. Sorting names (`localeCompare`, `sortAlphabetically`) keeps Spanish rules on purpose: the names are Spanish data in both languages.
5. **Data stays as entered:** names of exercises, programs, sites and routines are not translated. The one exception is the "(ajustada)" suffix the backend adds to adjusted routines, shown in the interface language by `routineName()`.
6. **Writing English texts:** sentence case, address the user directly ("Enter your email"), the same short tone. Use the project's terms: routine, program, muscle group, site, trainer, client, adjustment, assignment, enrollment, and **Room Chief** for _jefe de sala_.
7. **Tests** run in Spanish (empty `localStorage`), so they keep querying Spanish text. English is covered by `messages.en.test.ts` and `locale.test.ts`.

## 9. Review checklist

Before opening a pull request that adds or changes UI text:

- [ ] All new UI text (including `aria-label` and `title`) is in `messages.es.ts` and translated in `messages.en.ts`.
- [ ] Accents, `ñ`, `¿` and `¡` are correct.
- [ ] Sentence case; no text written in uppercase.
- [ ] _tú_ form throughout.
- [ ] Buttons say exactly what they do.
- [ ] Error messages say what happened and what to do, with no technical details.
