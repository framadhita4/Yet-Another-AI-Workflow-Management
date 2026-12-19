---
trigger: glob
description: "Command-side (writes) CQRS rules for Rust"
globs: backend/src/application/**/commands/**
---

- Commands are plain structs — immutable by convention (no `&mut self` in handlers).
- Define a `Command` marker trait in `application/` to tag all command types.
- Command handlers implement `CommandHandler<C>` via `async_trait`:

```rust
#[async_trait]
pub trait CommandHandler<C: Command + Send> {
    type Output: Send;
    async fn handle(&self, command: C) -> Result<Self::Output, AppError>;
}
```

- Validate command input at the application boundary before calling domain logic. Use the `validator` crate or manual validation returning `Result<_, ValidationError>`.
- Domain invariant checks belong in domain constructors/methods — return `Result<T, DomainError>`.
- Side effects (persistence, events) are performed by the handler through injected repository/service traits.
- Commands must be idempotent where possible; store idempotency keys if external callers can retry.
- Handlers live in the same feature module as the command (e.g., `application/features/product/commands/create_product/`).
