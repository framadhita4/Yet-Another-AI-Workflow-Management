---
trigger: glob
description: "Feature-based folder structure rules for Rust application layer"
globs: backend/src/application/**
---

# Feature foldering

- Each feature has its own root module (snake_case) inside `src/application/features/`.
- Inside each feature module:
  - `commands/` — command structs and handlers, grouped by use case sub-module
  - `queries/` — query structs and handlers, grouped by use case sub-module
  - `dto/` — feature-specific data transfer objects
  - `validators/` — validation functions or structs for commands/queries
  - `events/` — application events related to the feature (optional)
- Example for `product` feature:
  ```
  src/application/features/product/
    mod.rs
    commands/
      mod.rs
      create_product/
        mod.rs          ← CreateProductCommand + CreateProductCommandHandler
      update_product/
        mod.rs
    queries/
      mod.rs
      get_product_by_id/
        mod.rs          ← GetProductByIdQuery + GetProductByIdQueryHandler
    dto/
      mod.rs
      product_dto.rs
    validators/
      mod.rs
      create_product_validator.rs
  ```
- Keep naming consistent with command/query naming rules for easy navigation.
- Each `mod.rs` must `pub use` the public types from its submodules.
