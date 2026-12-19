---
trigger: glob
description: Rules for generating UI components, using shadcn/ui, and enforcing Storybook documentation.
globs: src/components/**/*.tsx,components/**/*.tsx
---

# UI Library (shadcn/ui)

- We use `shadcn/ui` alongside Tailwind CSS for our component foundation.
- When asked to build a new UI element, first check if a standard shadcn/ui component can be adapted.
- Extend shadcn/ui components minimally, adhering to the minimalist design system of YAWM.

# MANDATORY: Storybook Generation

- **CRITICAL RULE:** EVERY time you create a new global, shared, or generic UI component in the `components/ui/` directory, you MUST simultaneously create a corresponding Storybook story file (`[ComponentName].stories.tsx`).
- Story files MUST be placed in `src/components/storybook/` — **not** co-located inside `src/components/ui/`.
  - Component: `src/components/ui/Button.tsx`
  - Story file: `src/components/storybook/Button.stories.tsx`
- Import the UI component using the `#/components/ui/` path alias (e.g., `import { Button } from '#/components/ui/button'`).
- The Storybook file must include:
  - Default state.
  - All relevant variant states (e.g., primary, secondary, outline).
  - State variations (e.g., disabled, loading).
- For stateful/controlled components use a local wrapper with `useState` inside the `render` function rather than relying on Storybook `args`.

# Styling

- Use Tailwind utility classes.
- Use responsive utility variants (`sm:`, `md:`, `lg:`) for a flawless mobile-first experience.
- Group utility classes logically: Layout > Spacing > Sizing > Typography > Visuals.
