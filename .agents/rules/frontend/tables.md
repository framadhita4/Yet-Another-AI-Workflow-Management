---
trigger: glob
description: Rules for generating and managing data tables and grids.
globs: **/*table*.tsx, **/*Table*.tsx, src/components/tables/**/*.tsx
---

# Table Architecture

- Exclusively use `@tanstack/react-table` (v8) for headless table logic.
- Render the table structure using shadcn/ui table components (`Table`, `TableHeader`, `TableRow`, `TableCell`, etc.).

# Implementation Rules

- Strongly type all table columns using the data's TypeScript interface.
- Extract column definitions (`createColumnHelper`) outside of the main render cycle if they don't depend on component state, or memoize them if they do.

# UI/UX for Tables

- Adhere to minimalist data display. Remove unnecessary grid lines; favor horizontal row dividers over full borders.
- Ensure ample padding within cells for readability.
- Implement loading skeletons that mimic the table structure while data is being fetched.
