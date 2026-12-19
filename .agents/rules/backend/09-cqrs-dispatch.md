---
trigger: glob
description: "Trait-based CQRS dispatch rules"
globs: backend/src/application/**
---

# Rust CQRS dispatch guidelines

- There is no MediatR in Rust. Use `async_trait`-based traits for dispatch:

```rust
use async_trait::async_trait;

pub trait Command: Send + 'static {}
pub trait Query: Send + 'static {}

#[async_trait]
pub trait CommandHandler<C: Command> {
    type Output: Send;
    async fn handle(&self, command: C) -> Result<Self::Output, AppError>;
}

#[async_trait]
pub trait QueryHandler<Q: Query> {
    type Output: Send;
    async fn handle(&self, query: Q) -> Result<Self::Output, AppError>;
}
```

- Concrete handler structs hold their dependencies (repositories, services) via injected `Arc<dyn Trait>` fields.
- In Axum route handlers, extract the concrete handler (or `AppState`) from `State<Arc<AppState>>` — never call handlers directly from domain code.
- Avoid placing domain logic inside CQRS handlers; handlers orchestrate use cases and delegate to domain objects/services.
- For intra-domain events, prefer explicit method calls on domain aggregates rather than a pub/sub bus.
