-- PELORUS core schema (CORE-01/02/03/07).
-- Tenant isolation: application-level tenant filters + PostgreSQL RLS (FORCE),
-- driven by the per-transaction setting `pelorus.tenant_id`.

CREATE TABLE tenants (
    id          UUID PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    status      VARCHAR(32)  NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id            UUID PRIMARY KEY,
    tenant_id     UUID NOT NULL REFERENCES tenants(id),
    email         VARCHAR(320) NOT NULL,
    display_name  VARCHAR(255),
    status        VARCHAR(32) NOT NULL DEFAULT 'active',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, email),
    UNIQUE (tenant_id, id)
);

CREATE TABLE cases (
    id           UUID PRIMARY KEY,
    tenant_id    UUID NOT NULL REFERENCES tenants(id),
    title        VARCHAR(300) NOT NULL CHECK (length(trim(title)) > 0),
    description  TEXT,
    severity     VARCHAR(16) NOT NULL CHECK (severity IN ('info','low','medium','high','critical')),
    status       VARCHAR(16) NOT NULL CHECK (status IN ('new','open','investigating','containment','eradication','recovery','closed')),
    created_by   UUID NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL,
    updated_at   TIMESTAMPTZ NOT NULL,
    UNIQUE (tenant_id, id)
);
CREATE INDEX cases_tenant_created_idx ON cases (tenant_id, created_at DESC);

CREATE TABLE audit_logs (
    id             UUID PRIMARY KEY,
    tenant_id      UUID NOT NULL REFERENCES tenants(id),
    actor          UUID NOT NULL,
    action         VARCHAR(100) NOT NULL,
    resource_type  VARCHAR(64)  NOT NULL,
    resource_id    VARCHAR(128) NOT NULL,
    occurred_at    TIMESTAMPTZ  NOT NULL,
    details        JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX audit_logs_tenant_time_idx ON audit_logs (tenant_id, occurred_at DESC);

-- Append-only audit: reject UPDATE / DELETE / TRUNCATE at the database level.
CREATE FUNCTION pelorus_reject_audit_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs is append-only';
END;
$$;
CREATE TRIGGER audit_logs_append_only
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION pelorus_reject_audit_mutation();
CREATE TRIGGER audit_logs_no_truncate
    BEFORE TRUNCATE ON audit_logs
    FOR EACH STATEMENT EXECUTE FUNCTION pelorus_reject_audit_mutation();

-- Row-Level Security (defence in depth; FORCE applies it to the table owner too).
CREATE FUNCTION pelorus_current_tenant() RETURNS uuid LANGUAGE sql STABLE AS $$
    SELECT NULLIF(current_setting('pelorus.tenant_id', true), '')::uuid
$$;

ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE cases FORCE ROW LEVEL SECURITY;
CREATE POLICY cases_tenant_isolation ON cases
    USING (tenant_id = pelorus_current_tenant())
    WITH CHECK (tenant_id = pelorus_current_tenant());

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
CREATE POLICY audit_logs_tenant_isolation ON audit_logs
    USING (tenant_id = pelorus_current_tenant())
    WITH CHECK (tenant_id = pelorus_current_tenant());

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;
CREATE POLICY users_tenant_isolation ON users
    USING (tenant_id = pelorus_current_tenant())
    WITH CHECK (tenant_id = pelorus_current_tenant());
