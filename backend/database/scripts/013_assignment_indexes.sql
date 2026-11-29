-- 013_assignment_indexes.sql
-- PostgreSQL
-- Indexes to optimise client active-routine queries (issue E8-02, RNF-03).
-- These indexes support the single JOIN query in
-- ClientActiveRoutineRepositorySql.get_active_routine_for_client and the
-- active-assignment listing in AssignmentRepositorySql.list_active_for_client.

CREATE INDEX IF NOT EXISTS idx_assignment_client_active
    ON assignment (id_client, fecha_asignacion, fecha_fin);

CREATE INDEX IF NOT EXISTS idx_assignment_routine
    ON assignment (id_routine);

CREATE INDEX IF NOT EXISTS idx_routine_structure_routine
    ON routine_structure (id_routine);

CREATE INDEX IF NOT EXISTS idx_parameters_routine_routine
    ON parameters_routine (id_routine);

CREATE INDEX IF NOT EXISTS idx_contains_routine_order
    ON contains (id_routine, execution_order);
