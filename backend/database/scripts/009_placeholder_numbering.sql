-- 009_placeholder_numbering.sql
-- PostgreSQL
-- Reserved migration slot to keep the numbering sequential: 008 -> 009 -> 010.
--
-- No schema change is required in this release. This file is intentionally
-- empty (no DDL/DML) so that the ordered list of migration scripts has no gap
-- between 008_catalog_seeds.sql and 010_add_user_is_active.sql.
--
-- Future schema changes can reuse this slot or be added as a new numbered script.

BEGIN;

-- No-op: reserved for sequential numbering.

COMMIT;
