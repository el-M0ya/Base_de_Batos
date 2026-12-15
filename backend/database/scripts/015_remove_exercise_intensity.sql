-- Exercise intensity belongs to routine parameters, not to the exercise bank.
-- This migration also removes the column added by older application startup code.
BEGIN;

ALTER TABLE IF EXISTS exercise
    DROP COLUMN IF EXISTS intensity;

COMMIT;
