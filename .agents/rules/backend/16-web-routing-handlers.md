---
trigger: glob
description: Web Routing and Handler File Layout
globs: backend/src/web/**
---

## Keep route registration separate from HTTP handlers

- `backend/src/web/routes/**` should define route registration only (e.g. `router(...)` and `.route(...)` wiring).
- HTTP handler functions should live in `backend/src/web/handlers/**`.
- Prefer merging handlers for a single route module into one file (e.g. `handlers/auth_handlers.rs`) to keep related request/response parsing, error mapping, and handler wiring together.

## Rule of thumb

- If a `routes/*` file starts accumulating request structs, `map_error`, and many handler functions, move them into `handlers/*` and keep the routes file focused on routing.
