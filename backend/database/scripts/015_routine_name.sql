-- Routine names for issue #241.
-- The identifier remains the stable key; the name is a human-readable label.

BEGIN;

ALTER TABLE routine ADD COLUMN IF NOT EXISTS name VARCHAR(100);

-- Existing rows get a placeholder so the column can become NOT NULL.
UPDATE routine SET name = 'Rutina ' || id_routine WHERE name IS NULL;

ALTER TABLE routine ALTER COLUMN name SET NOT NULL;

ALTER TABLE routine DROP CONSTRAINT IF EXISTS chk_routine_name_not_blank;
ALTER TABLE routine
    ADD CONSTRAINT chk_routine_name_not_blank CHECK (btrim(name) <> '');

COMMIT;
