## Goal
Closes #223

Implement visibility rules for `GET /api/v1/users/names?ids=...` endpoint so authenticated users only see account names they're authorized to view.

## Changes
Two commits:

1. **feat(users): add visibility rules to GET /users/names endpoint**
   - `backend/app/adapters/routers/user_router.py`: Added `_filter_visible_users()` helper and applied it in `list_user_names()` endpoint. Removed `del actor` that was discarding the caller's role.
   - `backend/tests/integration/application/test_user_names_api.py`: Added 11 new tests covering all three roles and validation cases (total 13 tests).

2. **fix(backend): restore AdjustmentWorkflowError exception class**
   - `backend/app/application/exceptions.py`: Restored `AdjustmentWorkflowError` class that was lost in a merge and is required by `_errors.py`.

## Visibility Rules Implemented
| Caller | Can See |
|--------|---------|
| Administrator | All accounts (admins, trainers, clients) |
| Trainer | All accounts (admins, trainers, clients) |
| Client | Admins, trainers, and **only their own account** |

## Acceptance Criteria Met
- ✅ Any authenticated user can call the endpoint
- ✅ Clients only get admins, trainers, and themselves; other clients filtered out
- ✅ Unknown IDs silently dropped; deactivated accounts included
- ✅ No email or profile data in response (only `id_user`, `name`, `role`)
- ✅ 422 for missing/empty/malformed/over-limit `ids` parameter
- ✅ Tests for each role's visibility and validation errors

## Testing
```bash
cd backend && python run_test.py
# All 13 tests pass
```