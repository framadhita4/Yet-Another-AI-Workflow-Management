---
trigger: glob
description: "Layering and dependency rules for Clean Architecture in Rust"
globs: backend/src/**
---

- Layers expressed as Rust modules (or workspace crates for larger projects):
  - `src/domain/` — Pure domain entities, value objects, domain traits, domain errors. Zero external crate dependencies except `uuid`, `chrono`, and `thiserror`.
  - `src/application/` — Use cases (commands/queries), DTOs, repository traits (ports), domain-agnostic orchestration.
  - `src/infrastructure/` — Concrete implementations: `sqlx` repositories, storage clients, external HTTP services.
  - `src/web/` (or `src/routes/`) — Axum handlers, middleware, request/response types. Composition root lives here.
- Dependency rule: dependencies must point inward — `infrastructure` → `application` → `domain`. `domain` must never reference outer layers.
- Define repository and service traits in `application/` or `domain/`; implement them in `infrastructure/`.
- Register concrete types via constructor injection in `web/` (e.g., `AppState` or `Router` setup in `main.rs`).
- Example module paths: `crate::domain::entities`, `crate::application::features`, `crate::infrastructure::persistence`, `crate::web::routes`.
