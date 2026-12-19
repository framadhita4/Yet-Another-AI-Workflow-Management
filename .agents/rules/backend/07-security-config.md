---
trigger: glob
description: "Security and configuration rules for Rust/Axum"
globs: backend/src/**
---

- Never store secrets in source; use environment variables loaded with `dotenvy` and validated at startup.
- Configure authentication/authorization middleware in the `web/` layer (composition root) — e.g., JWT validation via `axum-extra` or a custom `tower` middleware layer.
- Validate and sanitize all input at the API boundary (Axum extractors with `validator` crate or manual checks) before passing to application handlers.
- Enforce rate limits and request size limits using `tower` middleware layers.
- Use HTTPS in production; set secure headers (`Strict-Transport-Security`, `Content-Security-Policy`) via `tower-http` middleware.
- Never expose internal `AppError` details to clients — map errors to structured HTTP responses at the web layer.
