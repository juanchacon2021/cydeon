-- Runs once on first container init.
-- Creates a non-superuser application role so Postgres Row Level Security
-- actually applies. The app connects as `cydeon_app` (DATABASE_URL); migrations
-- connect as the superuser `cydeon` (DIRECT_URL). The default-privileges grants
-- below give `cydeon_app` DML access to the tables the migrations create.
CREATE ROLE cydeon_app WITH LOGIN PASSWORD 'cydeon_app' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;

GRANT USAGE ON SCHEMA public TO cydeon_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO cydeon_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO cydeon_app;
