-- -----------------------------------------------------------------------------
-- Script: 017_default_admin.sql
-- Descripción: Inserta un usuario administrador por defecto para permitir
--              el primer acceso al sistema sin depender de un registro manual.
--              Solo se ejecuta en el primer arranque del contenedor PostgreSQL
--              (cuando el volumen de datos está vacío).
-- -----------------------------------------------------------------------------

BEGIN;

INSERT INTO app_user (
    name,
    email,
    password_hash,
    role,
    is_active,
    registration_date
) VALUES (
    'Administrador',
    'admin@localhost.com',
    '$2b$12$WHzz8w7//qW77wndC77iAuWvKA7OOM4DQhFA7Qc..r/WGYE2T4XdC',
    'ADMIN',
    TRUE,
    CURRENT_DATE
)
ON CONFLICT (email) DO NOTHING;

COMMIT;
