---
trigger: glob
description: "Database design, optimization, and auditing rules for PostgreSQL + sqlx"
globs: backend/migrations/**
---

# Primary key & external key rules

- Every **main table** must have:
  - `id` (BIGSERIAL, Primary Key) — used for indexing and joins (fast integer lookups).
  - `uuid` (UUID, UNIQUE, NOT NULL, default `gen_random_uuid()`) — used for external references and API exposure.
- Many-to-many junction tables do NOT require a UUID — use composite primary keys from the foreign IDs.

# Audit columns

- All main tables must include:
  - `created_at` (TIMESTAMPTZ, NOT NULL, default: `NOW()`)
  - `created_by` (TEXT, NOT NULL)
  - `updated_at` (TIMESTAMPTZ, nullable)
  - `updated_by` (TEXT, nullable)
  - `deleted_at` (TIMESTAMPTZ, nullable)
  - `deleted_by` (TEXT, nullable)

# Soft delete policy

- Use **soft delete** for main table deletions — set `deleted_at` and `deleted_by` instead of physically removing rows.
- Always filter `WHERE deleted_at IS NULL` in queries unless you intentionally need deleted records.
- Physical delete is only allowed for: temporary data, log tables, and many-to-many junction tables.

# Database optimization

- Always create indexes for:
  - All primary keys (automatic)
  - All foreign key columns
  - All `uuid` columns (`CREATE UNIQUE INDEX`)
  - Frequently filtered or sorted columns
- Use composite indexes where query filters combine multiple columns.
- Avoid `SELECT *` — project only required columns in `sqlx::query_as!` macros.
- Use `EXPLAIN ANALYZE` to detect missing or unused indexes.

# Migration rules

- All migrations in `migrations/` must be forward-only (no rollback scripts).
- Name migration files: `YYYYMMDD_description.sql` (e.g., `20260228_create_products.sql`).
- Run migrations at application startup with `sqlx::migrate!()`.
