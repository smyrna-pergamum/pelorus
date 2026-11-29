-- PELORUS DFIR foundation (CORE-04, DFIR-01, DFIR-02, RESPONSE-01 approvals).
-- Tables are created now so module boundaries are explicit; the API surface
-- for them lands in Sprints 2-4 (see docs/*/process/ROADMAP.md).

CREATE TABLE endpoints (
    id             UUID PRIMARY KEY,
    tenant_id      UUID NOT NULL REFERENCES tenants(id),
    hostname       VARCHAR(255) NOT NULL,
    os             VARCHAR(16)  NOT NULL CHECK (os IN ('windows','linux','macos')),
    os_version     VARCHAR(128),
    agent_version  VARCHAR(64),
    -- 'pelorus-agent' | 'velociraptor' (ADR-004)
    backend        VARCHAR(32)  NOT NULL DEFAULT 'pelorus-agent',
    backend_ref    VARCHAR(128),
    status         VARCHAR(16)  NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','online','offline','revoked')),
    last_seen_at   TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, backend, backend_ref)
);

CREATE TABLE agent_certificates (
    endpoint_id  UUID NOT NULL REFERENCES endpoints(id),
    tenant_id    UUID NOT NULL REFERENCES tenants(id),
    serial       VARCHAR(128) NOT NULL,
    fingerprint  CHAR(64) NOT NULL,
    not_after    TIMESTAMPTZ NOT NULL,
    revoked_at   TIMESTAMPTZ,
    PRIMARY KEY (endpoint_id, serial)
);

CREATE TABLE case_endpoints (
    tenant_id    UUID NOT NULL,
    case_id      UUID NOT NULL,
    endpoint_id  UUID NOT NULL,
    linked_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (case_id, endpoint_id),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases (tenant_id, id),
    FOREIGN KEY (tenant_id, endpoint_id) REFERENCES endpoints (tenant_id, id)
);

CREATE TABLE collection_profiles (
    id          VARCHAR(100) NOT NULL,
    version     INTEGER NOT NULL,
    tenant_id   UUID REFERENCES tenants(id),       -- NULL = built-in profile
    level       VARCHAR(16) NOT NULL CHECK (level IN ('basic','extended','deep','custom')),
    definition  JSONB NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (id, version)
);

CREATE TABLE approvals (
    id            UUID PRIMARY KEY,
    tenant_id     UUID NOT NULL REFERENCES tenants(id),
    case_id       UUID NOT NULL,
    action        VARCHAR(64) NOT NULL,
    justification TEXT NOT NULL,
    requested_by  UUID NOT NULL,
    decided_by    UUID,
    status        VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','expired')),
    expires_at    TIMESTAMPTZ NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    decided_at    TIMESTAMPTZ,
    -- four-eyes principle: requester may not approve their own request
    CHECK (decided_by IS NULL OR decided_by <> requested_by),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases (tenant_id, id)
);

CREATE TABLE tasks (
    id               UUID PRIMARY KEY,
    tenant_id        UUID NOT NULL REFERENCES tenants(id),
    case_id          UUID NOT NULL,
    endpoint_id      UUID NOT NULL,
    task_type        VARCHAR(64) NOT NULL,
    profile_id       VARCHAR(100),
    profile_version  INTEGER,
    approval_id      UUID REFERENCES approvals(id),
    status           VARCHAR(16) NOT NULL DEFAULT 'queued'
                     CHECK (status IN ('queued','delivered','running','completed','failed','expired','rejected')),
    idempotency_key  VARCHAR(128),
    requested_by     UUID NOT NULL,
    issued_at        TIMESTAMPTZ NOT NULL,
    expires_at       TIMESTAMPTZ NOT NULL,
    UNIQUE (tenant_id, idempotency_key),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases (tenant_id, id),
    FOREIGN KEY (tenant_id, endpoint_id) REFERENCES endpoints (tenant_id, id)
);

CREATE TABLE task_events (
    id          BIGSERIAL PRIMARY KEY,
    tenant_id   UUID NOT NULL REFERENCES tenants(id),
    task_id     UUID NOT NULL REFERENCES tasks(id),
    event_type  VARCHAR(32) NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    details     JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Evidence metadata only. Bytes live in S3-compatible object storage.
CREATE TABLE evidence (
    id                  UUID PRIMARY KEY,
    tenant_id           UUID NOT NULL REFERENCES tenants(id),
    case_id             UUID NOT NULL,
    endpoint_id         UUID,
    task_id             UUID REFERENCES tasks(id),
    artifact            VARCHAR(128) NOT NULL,
    original_name       VARCHAR(1024) NOT NULL,
    storage_key         VARCHAR(1024) NOT NULL UNIQUE,
    sha256              CHAR(64) NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
    size_bytes          BIGINT NOT NULL CHECK (size_bytes >= 0),
    acquisition_method  VARCHAR(64) NOT NULL,
    collector           VARCHAR(64) NOT NULL,
    collector_version   VARCHAR(64) NOT NULL,
    manifest            JSONB NOT NULL,
    manifest_signature  TEXT NOT NULL,
    signature_key_id    VARCHAR(64) NOT NULL,
    collected_at        TIMESTAMPTZ NOT NULL,
    registered_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (tenant_id, case_id) REFERENCES cases (tenant_id, id)
);

-- Chain of custody: append-only.
CREATE TABLE evidence_custody (
    id           BIGSERIAL PRIMARY KEY,
    tenant_id    UUID NOT NULL REFERENCES tenants(id),
    evidence_id  UUID NOT NULL REFERENCES evidence(id),
    actor        UUID NOT NULL,
    action       VARCHAR(32) NOT NULL CHECK (action IN ('collected','registered','verified','accessed','exported','transferred')),
    occurred_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    details      JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TRIGGER evidence_custody_append_only
    BEFORE UPDATE OR DELETE ON evidence_custody
    FOR EACH ROW EXECUTE FUNCTION pelorus_reject_audit_mutation();
CREATE TRIGGER evidence_custody_no_truncate
    BEFORE TRUNCATE ON evidence_custody
    FOR EACH STATEMENT EXECUTE FUNCTION pelorus_reject_audit_mutation();

-- Evidence records are immutable: no UPDATE (hash, manifest, storage key are
-- custody-relevant), no DELETE, no TRUNCATE. Retention / disposal is a separate,
-- approved workflow that runs as the schema owner and is audited.
CREATE FUNCTION pelorus_reject_evidence_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'evidence records are immutable; use the retention workflow';
END;
$$;
CREATE TRIGGER evidence_immutable BEFORE UPDATE OR DELETE ON evidence
    FOR EACH ROW EXECUTE FUNCTION pelorus_reject_evidence_mutation();
CREATE TRIGGER evidence_no_truncate BEFORE TRUNCATE ON evidence
    FOR EACH STATEMENT EXECUTE FUNCTION pelorus_reject_evidence_mutation();

-- RLS for every tenant-owned table.
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['endpoints','agent_certificates','case_endpoints','approvals','tasks','task_events','evidence','evidence_custody']
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
        EXECUTE format('CREATE POLICY %I ON %I USING (tenant_id = pelorus_current_tenant()) WITH CHECK (tenant_id = pelorus_current_tenant())',
                       t || '_tenant_isolation', t);
    END LOOP;
END;
$$;

-- Built-in profiles (tenant_id NULL) are readable by every tenant; tenant
-- profiles only by their owner; only tenant-owned rows can be written.
ALTER TABLE collection_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_profiles FORCE ROW LEVEL SECURITY;
CREATE POLICY collection_profiles_read ON collection_profiles FOR SELECT
    USING (tenant_id IS NULL OR tenant_id = pelorus_current_tenant());
CREATE POLICY collection_profiles_write ON collection_profiles FOR INSERT
    WITH CHECK (tenant_id = pelorus_current_tenant());
