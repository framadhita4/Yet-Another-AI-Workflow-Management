CREATE TABLE catalog_plugins (
    id               BIGSERIAL PRIMARY KEY,
    uuid             UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    slug             VARCHAR(128) NOT NULL UNIQUE,
    plugin_type      VARCHAR(32)  NOT NULL,
    display_name     VARCHAR(256) NOT NULL,
    category         VARCHAR(64)  NOT NULL,
    current_version  VARCHAR(64)  NOT NULL,
    publish_status   VARCHAR(16)  NOT NULL DEFAULT 'published',
    author           VARCHAR(128) NOT NULL DEFAULT 'tidepool',
    description      TEXT,
    is_signed        BOOLEAN      NOT NULL DEFAULT TRUE,
    signature_status VARCHAR(16)  NOT NULL DEFAULT 'verified',
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by       TEXT         NOT NULL DEFAULT 'system',
    updated_at       TIMESTAMPTZ,
    updated_by       TEXT,
    deleted_at       TIMESTAMPTZ,
    deleted_by       TEXT
);

CREATE INDEX idx_catalog_plugins_plugin_type
    ON catalog_plugins (plugin_type)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_catalog_plugins_category
    ON catalog_plugins (category)
    WHERE deleted_at IS NULL;

CREATE TABLE catalog_plugin_versions (
    id                  BIGSERIAL PRIMARY KEY,
    uuid                UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    plugin_slug         VARCHAR(128) NOT NULL REFERENCES catalog_plugins(slug),
    version             VARCHAR(64)  NOT NULL,
    manifest_json       JSONB        NOT NULL DEFAULT '{}',
    manifest_hash       VARCHAR(64)  NOT NULL,
    release_notes       TEXT,
    min_backend_version VARCHAR(64),
    min_daemon_version  VARCHAR(64),
    version_status      VARCHAR(16)  NOT NULL DEFAULT 'published',
    published_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by          TEXT         NOT NULL DEFAULT 'system',
    updated_at          TIMESTAMPTZ,
    updated_by          TEXT,
    deleted_at          TIMESTAMPTZ,
    deleted_by          TEXT,
    CONSTRAINT uq_catalog_plugin_versions_slug_version UNIQUE (plugin_slug, version)
);

CREATE INDEX idx_catalog_plugin_versions_slug
    ON catalog_plugin_versions (plugin_slug)
    WHERE deleted_at IS NULL;
