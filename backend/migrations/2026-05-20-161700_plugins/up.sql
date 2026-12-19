CREATE TABLE plugins (
    id               BIGSERIAL PRIMARY KEY,
    uuid             UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    slug             VARCHAR(128) NOT NULL UNIQUE,
    version          VARCHAR(64)  NOT NULL,
    pinned_version   VARCHAR(64)  NOT NULL,
    manifest_json    JSONB        NOT NULL DEFAULT '{}',
    plugin_type      VARCHAR(32)  NOT NULL,
    category         VARCHAR(64)  NOT NULL,
    is_signed        BOOLEAN      NOT NULL DEFAULT FALSE,
    signature_status VARCHAR(16)  NOT NULL DEFAULT 'unsigned',
    is_enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    install_source   VARCHAR(32)  NOT NULL DEFAULT 'local',
    auto_update_mode VARCHAR(16)  NOT NULL DEFAULT 'off',
    install_status   VARCHAR(32)  NOT NULL DEFAULT 'ready',
    installed_by     VARCHAR(128) NOT NULL,
    package_path     TEXT,
    last_checked_at  TIMESTAMPTZ,
    last_error       TEXT,
    installed_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by       TEXT         NOT NULL DEFAULT 'system',
    updated_at       TIMESTAMPTZ,
    updated_by       TEXT,
    deleted_at       TIMESTAMPTZ,
    deleted_by       TEXT
);

CREATE INDEX idx_plugins_plugin_type ON plugins (plugin_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_plugins_category ON plugins (category) WHERE deleted_at IS NULL;
CREATE INDEX idx_plugins_is_enabled ON plugins (is_enabled) WHERE deleted_at IS NULL;

CREATE TABLE plugin_credentials (
    id              BIGSERIAL PRIMARY KEY,
    uuid            UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    user_uuid       UUID         NOT NULL REFERENCES users(uuid),
    plugin_uuid     UUID         NOT NULL REFERENCES plugins(uuid),
    credential_name VARCHAR(128) NOT NULL,
    encrypted_value TEXT         NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ,
    deleted_at      TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_plugin_credentials_active
    ON plugin_credentials (user_uuid, plugin_uuid, credential_name)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_plugin_credentials_user_uuid
    ON plugin_credentials (user_uuid)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_plugin_credentials_plugin_uuid
    ON plugin_credentials (plugin_uuid)
    WHERE deleted_at IS NULL;

CREATE TABLE plugin_instances (
    id             BIGSERIAL PRIMARY KEY,
    uuid           UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    plugin_uuid    UUID         NOT NULL REFERENCES plugins(uuid),
    runtime_type   VARCHAR(16)  NOT NULL DEFAULT 'local',
    status         VARCHAR(16)  NOT NULL DEFAULT 'stopped',
    pid            INTEGER,
    port           INTEGER,
    started_at     TIMESTAMPTZ,
    last_heartbeat TIMESTAMPTZ,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ,
    deleted_at     TIMESTAMPTZ
);

CREATE INDEX idx_plugin_instances_plugin_uuid
    ON plugin_instances (plugin_uuid)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_plugin_instances_status
    ON plugin_instances (status)
    WHERE deleted_at IS NULL;

CREATE TABLE plugin_webhook_tokens (
    id                BIGSERIAL PRIMARY KEY,
    uuid              UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    plugin_uuid       UUID         NOT NULL REFERENCES plugins(uuid),
    user_uuid         UUID         NOT NULL REFERENCES users(uuid),
    token             VARCHAR(128) NOT NULL UNIQUE,
    description       TEXT,
    last_triggered_at TIMESTAMPTZ,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ,
    deleted_at        TIMESTAMPTZ
);

CREATE INDEX idx_plugin_webhook_tokens_plugin_uuid
    ON plugin_webhook_tokens (plugin_uuid)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_plugin_webhook_tokens_token
    ON plugin_webhook_tokens (token)
    WHERE deleted_at IS NULL;
