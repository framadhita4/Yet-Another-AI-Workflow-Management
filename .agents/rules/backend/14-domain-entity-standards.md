---
trigger: glob
description: Domain Layer Entity Standards for Rust
globs: backend/src/domain/**
---

## 1. Validation in Constructors

- Validate all required fields in the struct constructor using `Result<T, DomainError>`.
- Never expose a public struct constructor that can produce an invalid entity — use an associated `new(...)` function returning `Result`.
- Use the type system to prevent invalid states: prefer `NonEmptyString` newtype wrappers or validated value objects over raw `String`.

## 2. Standard Audit Fields

Every main entity **must** use a shared audit struct for audit fields only (composition), for example `AuditFields` in `src/domain/entities/audit.rs`.

The shared audit struct must contain these fields:

- `created_at: DateTime<Utc>`
- `created_by: String`
- `updated_at: Option<DateTime<Utc>>`
- `updated_by: Option<String>`
- `deleted_at: Option<DateTime<Utc>>`
- `deleted_by: Option<String>`

Domain entities must **not** include database numeric IDs (e.g. `id: i64`). Use `uuid: Uuid` as the entity identifier in the domain layer, while audit fields are stored in `audit: AuditFields`.

## 3. Soft Delete Requirement

- Main entities **must** support soft delete via `deleted_at` and `deleted_by`.
- Provide a `soft_delete(&mut self, deleted_by: &str)` method on the entity.
- No physical deletion from database unless explicitly required.

## 4. Entity Construction Rules

- All required properties set via `new(...)` constructor and validated eagerly.
- Optional properties can be set via dedicated mutating methods that still validate input.
- Keep fields private (`pub(crate)` or private) and expose only through methods where mutation control is needed.

## 5. No Infrastructure Dependencies

- Domain entities must not import `sqlx`, `axum`, `serde`, or other infrastructure crates.
- `serde::Serialize`/`Deserialize` may be derived only on DTOs in the application layer — not on domain entities.

## 6. Folder & Naming Convention

- Place entities inside `src/domain/entities/{feature_name}.rs`.
- File name must match entity name in snake_case (e.g., `product.rs` for `Product` struct).
