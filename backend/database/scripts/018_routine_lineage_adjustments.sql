-- Allow several adjusted routines from the same source routine (RF-27, RF-34).
-- Script 012 limited every routine to one successor. Adjustment results also
-- set id_routine_origin, so a second adjustment of a routine shared by two
-- clients failed. Only room-chief replacements keep the one-successor rule.
-- Replacement successors are program routines (id_client IS NULL); adjusted
-- routines belong to one client (id_client IS NOT NULL).

BEGIN;

DROP INDEX IF EXISTS uq_routine_successor_origin;

CREATE UNIQUE INDEX IF NOT EXISTS uq_routine_replacement_successor
    ON routine (id_routine_origin)
    WHERE id_routine_origin IS NOT NULL AND id_client IS NULL;

CREATE INDEX IF NOT EXISTS idx_routine_origin
    ON routine (id_routine_origin)
    WHERE id_routine_origin IS NOT NULL;

COMMENT ON COLUMN routine.id_routine_origin IS
    'Routine this one derives from: the replaced routine (id_client NULL, at most one) or the adjusted routine (id_client set); NULL for an original routine.';

COMMIT;
