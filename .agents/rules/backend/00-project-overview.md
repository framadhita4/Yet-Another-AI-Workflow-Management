---
trigger: glob
description: "Project overview: high-level constraints for Rust Clean Architecture + CQRS"
globs: **/*.rs, backend/Cargo.toml
---

- Purpose: This project's architectural pattern is Clean Architecture (layered, dependency-inversion) with CQRS for application behaviors.
- Keep domain logic independent of frameworks and infrastructure — no `sqlx`, `axum`, or external crate imports in `domain/`.
- Express layers as Rust modules within the crate: `domain`, `application`, `infrastructure`, `web`.
- Use `async_trait` for async trait definitions across layers.
- Use `thiserror` for domain and application error types; use `anyhow` only at the infrastructure/web boundary.
