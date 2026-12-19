---
trigger: glob
description: "Query-side (reads) CQRS rules for Rust"
globs: backend/src/application/**/queries/**
---

- Queries return DTO/view structs and **never mutate state**.
- Define a `Query` marker trait in `application/` to tag all query types.
- Query handlers implement `QueryHandler<Q>` via `async_trait`:

```rust
#[async_trait]
pub trait QueryHandler<Q: Query + Send> {
    type Output: Send;
    async fn handle(&self, query: Q) -> Result<Self::Output, AppError>;
}
```

- Query handlers may bypass domain objects for read-optimized projections (e.g., raw `sqlx` queries with `query_as!` macro projecting directly into DTOs).
- Keep query projection logic separate from domain logic; use `From<Entity>` or manual field mapping to convert to DTOs.
- Handlers live in the same feature module as the query (e.g., `application/features/product/queries/get_product_by_id/`).
