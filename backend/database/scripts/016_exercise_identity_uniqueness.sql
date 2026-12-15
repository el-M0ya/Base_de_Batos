-- U-12: exercise name and muscle group define duplicate identity.
BEGIN;

ALTER TABLE exercise
    DROP CONSTRAINT IF EXISTS uq_exercise_identity;

ALTER TABLE exercise
    ADD CONSTRAINT uq_exercise_identity UNIQUE (name, id_muscle_group);

COMMIT;
