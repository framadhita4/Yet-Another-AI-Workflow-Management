---
trigger: glob
description: "sqlx usage rules"
globs: backend/src/infrastructure/**
---

# sqlx usage guidelines

- All database access lives in `infrastructure/persistence/` — never import `sqlx` types into `domain/` or `application/`.
- Use a single `PgPool` (wrapped in `Arc`) initialized at startup and shared via `AppState`.
- Prefer `sqlx::query_as!` and `sqlx::query!` macros for compile-time checked SQL.
- Map database rows to infrastructure-layer structs (`ProductRow`), then convert to domain entities via `From` in the repository implementation.
- No raw `PgRow` references escape `infrastructure/` — always convert before returning.
- Migrations are stored in `migrations/` at the project root and run with `sqlx::migrate!()` at startup.
- Prefer `async` repository methods; use `.await` consistently and propagate errors with `?`.
- Use `.fetch_optional` for single-row queries that may return nothing instead of `.fetch_one` (which panics on no rows).

```rust
// Example repository impl
pub struct SqlxProductRepository {
    pool: Arc<PgPool>,
}

#[async_trait]
impl ProductRepository for SqlxProductRepository {
    async fn find_by_uuid(&self, uuid: Uuid) -> Result<Option<Product>, AppError> {
        let row = sqlx::query_as!(ProductRow, "SELECT * FROM products WHERE uuid = $1 AND deleted_at IS NULL", uuid)
            .fetch_optional(&*self.pool)
            .await?;
        Ok(row.map(Product::from))
    }
}
```
