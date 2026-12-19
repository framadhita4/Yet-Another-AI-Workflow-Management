CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    uuid          UUID        NOT NULL DEFAULT gen_random_uuid(),
    email         TEXT        NOT NULL,
    password_hash TEXT,
    name          TEXT        NOT NULL,
    username      TEXT        NOT NULL,
    google_id     TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by    TEXT        NOT NULL,
    updated_at    TIMESTAMPTZ,
    updated_by    TEXT,
    deleted_at    TIMESTAMPTZ,
    deleted_by    TEXT
);

CREATE UNIQUE INDEX idx_users_uuid ON users (uuid);
CREATE UNIQUE INDEX idx_users_email_active ON users (email) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX idx_users_username_active ON users (lower(username)) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX idx_users_google_id_active
    ON users (google_id) WHERE deleted_at IS NULL AND google_id IS NOT NULL;

CREATE TABLE refresh_tokens (
    id          BIGSERIAL PRIMARY KEY,
    uuid        UUID        NOT NULL DEFAULT gen_random_uuid(),
    user_uuid   UUID        NOT NULL REFERENCES users(uuid),
    token_hash  TEXT        NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_refresh_tokens_uuid ON refresh_tokens (uuid);
CREATE INDEX idx_refresh_tokens_hash_active ON refresh_tokens (token_hash) WHERE revoked_at IS NULL;
CREATE INDEX idx_refresh_tokens_user_uuid ON refresh_tokens (user_uuid);
