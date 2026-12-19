---
trigger: glob
description: "Project templates and code snippets for Rust CQRS"
globs: .cursor/rules/backend/templates/**
---

- Provide Rust templates for common artifacts:
  - Command + handler template: `@soft_delete_command.rs` + `@soft_delete_command_handler.rs`
  - Base entity template: `@base_entity.rs`
  - DB pool/repository template: `@app_db.rs`
- Templates include `use` statements, trait bounds, and `async_trait` usage.
- Reference templates when generating new features to maintain consistency.
