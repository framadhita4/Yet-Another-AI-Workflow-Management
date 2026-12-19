---
trigger: glob
description: "Type conversion rules using From/Into traits"
globs: backend/src/**
---

# From/Into conversion rules

- Use Rust's standard `From<T>` and `Into<T>` traits for all entity-to-DTO and DTO-to-entity conversions — never do inline property-by-property mapping in route handlers.
- Define `impl From<Entity> for EntityDto` in the DTO's module (e.g., inside `application/features/product/dto/`).
- For complex mappings with fallible logic, use `TryFrom<T>` and `TryInto<T>` returning `Result`.
- Keep DTOs in the `dto/` subfolder of their feature module.
- Complex mapping logic should be covered by unit tests.

```rust
// Example
impl From<Product> for ProductDto {
    fn from(p: Product) -> Self {
        Self {
            id: p.uuid,
            name: p.name,
            price: p.price,
        }
    }
}
```
