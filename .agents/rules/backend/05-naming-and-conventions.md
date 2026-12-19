---
trigger: glob
description: "Naming, module structure, and folder conventions for Rust"
globs: **/*.rs
---

# Module structure

- Layers are Rust modules inside `src/`:
  - `src/domain/`
  - `src/application/`
  - `src/infrastructure/`
  - `src/web/` (or `src/routes/` for API-only)
- Integration/unit tests live in `tests/` at the crate root or inline with `#[cfg(test)]` blocks.

# Folder structure (feature-based organization)

- Inside `application/features/`, organize code by **feature**:
  ```
  product/
    commands/
      create_product/
        mod.rs              ← CreateProductCommand + CreateProductCommandHandler
      update_product/
    queries/
      get_product_by_id/
        mod.rs              ← GetProductByIdQuery + GetProductByIdQueryHandler
    dto/
      product_dto.rs
  ```
- Each folder name is **snake_case** matching the use-case name.

# File and type naming conventions

- All file names: `snake_case.rs`
- Commands: `create_product_command.rs` → struct `CreateProductCommand`
- Command handlers: defined alongside command in same file or `create_product_command_handler.rs` → struct `CreateProductCommandHandler`
- Queries: `get_product_by_id_query.rs` → struct `GetProductByIdQuery`
- Query handlers: alongside query or `get_product_by_id_query_handler.rs` → struct `GetProductByIdQueryHandler`
- DTOs: `product_dto.rs` → struct `ProductDto`
- Validators: `create_product_validator.rs` → fn/struct `validate_create_product`
- Repository traits: `product_repository.rs` → trait `ProductRepository`
- Repository implementations: `sqlx_product_repository.rs` → struct `SqlxProductRepository`
- Services: `product_service.rs` or `feature_name_service.rs`
