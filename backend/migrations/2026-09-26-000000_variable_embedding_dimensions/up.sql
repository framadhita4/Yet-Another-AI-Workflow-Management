DROP INDEX IF EXISTS idx_knowledge_chunks_embedding;

ALTER TABLE knowledge_chunks
    ALTER COLUMN embedding TYPE vector
    USING embedding::vector;

COMMENT ON COLUMN knowledge_chunks.embedding IS
    'Embedding dimensions are defined per knowledge collection provider/model.';
