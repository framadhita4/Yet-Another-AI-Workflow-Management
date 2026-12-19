---
trigger: glob
description: "Testing and CI rules for Rust"
globs: backend/tests/**
---

- Unit tests for `domain/` and `application/` use inline `#[cfg(test)]` modules — no external dependencies.
- Integration tests for `infrastructure/` go in `tests/` and use `testcontainers` (or `sqlx::test`) for real database parity.
- Use `tokio::test` (`#[tokio::test]`) for async test functions.
- Follow arrange / act / assert structure; avoid long, flaky tests.
- Use builder patterns or helper constructors for test fixtures — avoid duplicating setup code.
- Enforce CI checks: `cargo test`, `cargo clippy -- -D warnings`, and `cargo fmt --check` must all pass.
- Set coverage gates in CI via `cargo-tarpaulin` or `cargo-llvm-cov`.
