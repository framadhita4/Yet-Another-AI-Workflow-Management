CREATE TABLE apps (
    id          BIGSERIAL PRIMARY KEY,
    uuid        UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    name        VARCHAR(256) NOT NULL,
    description TEXT,
    app_type    VARCHAR(32)  NOT NULL DEFAULT 'workflow',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by  TEXT         NOT NULL,
    updated_at  TIMESTAMPTZ,
    updated_by  TEXT,
    deleted_at  TIMESTAMPTZ,
    deleted_by  TEXT
);

CREATE INDEX idx_apps_app_type ON apps (app_type) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX idx_apps_name ON apps (name) WHERE deleted_at IS NULL;

CREATE TABLE app_workflows (
    id          BIGSERIAL PRIMARY KEY,
    uuid        UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    app_uuid    UUID         NOT NULL REFERENCES apps(uuid),
    name        VARCHAR(256) NOT NULL,
    description TEXT,
    version     INTEGER      NOT NULL DEFAULT 1,
    nodes       JSONB        NOT NULL DEFAULT '[]',
    edges       JSONB        NOT NULL DEFAULT '[]',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by  TEXT         NOT NULL,
    updated_at  TIMESTAMPTZ,
    updated_by  TEXT,
    deleted_at  TIMESTAMPTZ,
    deleted_by  TEXT
);

CREATE INDEX idx_app_workflows_app_uuid ON app_workflows (app_uuid) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX idx_app_workflows_app_name ON app_workflows (app_uuid, name) WHERE deleted_at IS NULL;
