---
trigger: glob
description: "Repository and persistence port guidance for Rust"
globs: backend/src/infrastructure/**
---

- Declare repository traits in `application/` or `domain/` as ports (e.g., `ProductRepository` trait).
- Implement traits in `infrastructure/persistence/` (e.g., `SqlxProductRepository`).
- Never import `sqlx` types (`PgPool`, `PgRow`) into `domain/` or `application/` — use only the defined trait interfaces.
- Prefer explicit repository methods aligned to aggregates rather than generic CRUD with wide surface area.
- Use `Arc<dyn RepositoryTrait + Send + Sync>` when injecting repositories via `AppState` or handler constructors.
- For transactional operations across multiple aggregates, pass a transaction handle through the unit-of-work pattern or accept `&mut PgConnection` in repository methods.
- Keep database migrations in `migrations/` at the project root; run them at startup with `sqlx::migrate!()`.
