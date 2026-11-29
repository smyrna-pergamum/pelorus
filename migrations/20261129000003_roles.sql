-- Runtime role for the API (ADR-001 / THREAT-MODEL T5, T6).
--
-- Migrations run as the schema owner. The API connects as `pelorus_app`:
-- not a superuser, NOBYPASSRLS, no DDL, no ownership — so Row-Level Security
-- and the append-only / immutability triggers hold even if the application is
-- compromised (it cannot DISABLE TRIGGER, DROP POLICY or bypass RLS).
--
-- The role is created NOLOGIN here; deployments enable login with a secret:
--   ALTER ROLE pelorus_app LOGIN PASSWORD '<from secret manager>';
-- (the dev compose stack does this in infrastructure/docker/postgres-init/).

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pelorus_app') THEN
        CREATE ROLE pelorus_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS NOINHERIT;
    END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO pelorus_app;

-- Read + append everywhere the API needs it.
GRANT SELECT, INSERT ON
    tenants, users, cases, audit_logs, endpoints, agent_certificates, case_endpoints,
    collection_profiles, approvals, tasks, task_events, evidence, evidence_custody
TO pelorus_app;

-- Mutable business state (never audit, custody or evidence).
GRANT UPDATE ON cases, users, endpoints, agent_certificates, approvals, tasks TO pelorus_app;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO pelorus_app;

-- No DELETE / TRUNCATE grants at all: removal is an owner-run, audited workflow.
