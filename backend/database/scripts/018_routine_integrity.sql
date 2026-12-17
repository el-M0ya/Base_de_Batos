-- Apply once, after 017. Existing end dates remain inclusive except for
-- assignments demonstrably superseded by a resolved adjustment.
BEGIN;
ALTER TABLE assignment ADD COLUMN IF NOT EXISTS closed_by_adjustment boolean NOT NULL DEFAULT false;
UPDATE assignment a SET closed_by_adjustment = true
FROM request q JOIN adjustment_result ar USING (id_request)
JOIN routine r ON r.id_routine = ar.id_routine_resultante
WHERE a.id_client=q.id_client AND a.id_routine=q.id_routine
  AND a.fecha_fin=ar.fecha_respuesta AND r.id_routine_origin=q.id_routine
  AND r.id_client=q.id_client AND NOT a.closed_by_adjustment;

-- Personal adaptations must not consume the single general replacement.
DROP INDEX IF EXISTS uq_routine_successor_origin;
CREATE UNIQUE INDEX uq_routine_successor_origin ON routine(id_routine_origin)
    WHERE id_routine_origin IS NOT NULL AND id_client IS NULL;

-- Keep history intact. New replacements identify the last recorded review
-- of the source. Old rows are left null when provenance is uncertain.
ALTER TABLE routine ADD COLUMN IF NOT EXISTS id_validation_origin integer
    REFERENCES validate(id_validation) ON DELETE RESTRICT;
CREATE OR REPLACE FUNCTION record_replacement_review() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.id_routine_origin IS NOT NULL AND NEW.id_client IS NULL THEN
        SELECT id_validation INTO NEW.id_validation_origin FROM validate
        WHERE id_routine = NEW.id_routine_origin ORDER BY id_validation DESC LIMIT 1;
        IF NEW.id_validation_origin IS NULL THEN
            RAISE EXCEPTION 'Replacement requires a review' USING ERRCODE='23514';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_record_replacement_review ON routine;
CREATE TRIGGER trg_record_replacement_review BEFORE INSERT ON routine
    FOR EACH ROW EXECUTE FUNCTION record_replacement_review();

CREATE OR REPLACE FUNCTION sync_routine_status_on_validation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.decision IS NULL OR NEW.decision NOT IN ('APPROVED','REJECTED') THEN
        RAISE EXCEPTION 'Invalid decision' USING ERRCODE='23514';
    END IF;
    UPDATE routine SET status=NEW.decision
    WHERE id_routine=NEW.id_routine AND status='PENDING_REVIEW';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Routine is missing or no longer pending review' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
END;
$$;
COMMIT;
