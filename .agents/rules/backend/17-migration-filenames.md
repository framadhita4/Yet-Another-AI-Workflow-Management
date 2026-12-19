---
trigger: glob
description: "Backend migrations: filenames must include date + time"
globs: backend/migrations/*.sql
---

# Migration filenames (backend)

- **Naming format**: Use **date + time** to avoid collisions and preserve ordering.
  - **Required**: `YYYYMMDDHHMM_description.sql`
  - Example: `202604241530_create_provider_types.sql`

- **Do not use date-only** filenames like `YYYYMMDD_*.sql`.
