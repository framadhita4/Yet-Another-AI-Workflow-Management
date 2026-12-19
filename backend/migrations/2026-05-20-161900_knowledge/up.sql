CREATE TABLE knowledge_collections (
    id          BIGSERIAL PRIMARY KEY,
    uuid        UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    name        VARCHAR(256) NOT NULL,
    description TEXT,
    rag_config  JSONB        NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by  TEXT         NOT NULL,
    updated_at  TIMESTAMPTZ,
    updated_by  TEXT,
    deleted_at  TIMESTAMPTZ,
    deleted_by  TEXT
);

CREATE INDEX idx_knowledge_collections_name
    ON knowledge_collections (name)
    WHERE deleted_at IS NULL;

CREATE TABLE knowledge_documents (
    id              BIGSERIAL PRIMARY KEY,
    uuid            UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    collection_uuid UUID         NOT NULL REFERENCES knowledge_collections(uuid),
    file_name       VARCHAR(512) NOT NULL,
    mime_type       VARCHAR(128) NOT NULL DEFAULT 'application/octet-stream',
    size_bytes      BIGINT       NOT NULL DEFAULT 0,
    chunk_count     INTEGER      NOT NULL DEFAULT 0,
    status          VARCHAR(32)  NOT NULL DEFAULT 'processing',
    error_message   TEXT,
    uploaded_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by      TEXT         NOT NULL,
    updated_at      TIMESTAMPTZ,
    updated_by      TEXT,
    deleted_at      TIMESTAMPTZ,
    deleted_by      TEXT
);

CREATE INDEX idx_knowledge_documents_collection
    ON knowledge_documents (collection_uuid)
    WHERE deleted_at IS NULL;
CREATE INDEX idx_knowledge_documents_status
    ON knowledge_documents (status)
    WHERE deleted_at IS NULL;

CREATE TABLE knowledge_chunks (
    id              BIGSERIAL PRIMARY KEY,
    uuid            UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    document_uuid   UUID         NOT NULL REFERENCES knowledge_documents(uuid),
    collection_uuid UUID         NOT NULL REFERENCES knowledge_collections(uuid),
    ordinal         INTEGER      NOT NULL DEFAULT 0,
    content         TEXT         NOT NULL,
    metadata        JSONB        NOT NULL DEFAULT '{}',
    embedding       vector(1536),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_knowledge_chunks_document ON knowledge_chunks (document_uuid);
CREATE INDEX idx_knowledge_chunks_collection ON knowledge_chunks (collection_uuid);
CREATE INDEX idx_knowledge_chunks_ordinal ON knowledge_chunks (document_uuid, ordinal);
CREATE INDEX idx_knowledge_chunks_embedding
    ON knowledge_chunks USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);
