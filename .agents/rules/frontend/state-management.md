---
trigger: glob
description: Rules for managing global application state outside of forms and server state.
globs: src/store/**/*.ts, src/state/**/*.ts
---

# Global State Architecture

- Exclusively use `@tanstack/react-store` for global state management.
- DO NOT use Redux, Zustand, or Jotai unless explicitly overriding this rule.

# Implementation Rules

- Keep global state to an absolute minimum. Only store data that truly needs to be accessed across completely disparate parts of the application (e.g., user preferences, theme, layout toggles).
- Co-locate state logic logically by domain (e.g., `store/uiStore.ts`, `store/authStore.ts`).
- Export both the store instance and custom React hooks to consume the store in components.
