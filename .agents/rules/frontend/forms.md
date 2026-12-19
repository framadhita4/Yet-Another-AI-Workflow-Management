---
trigger: glob
description: Rules for creating forms, handling form state, and input validation.
globs: **/*form*.tsx, **/*Form*.tsx, src/components/forms/**/*.tsx
---

# Form Architecture

- **State Management:** Exclusively use `@tanstack/react-form` for all form state management. DO NOT use `react-hook-form` or Formik.
- **Validation:** Exclusively use `zod` for schema validation.

# Implementation Rules

- Always define the Zod schema outside the component or in a separate schema file to ensure it can be reused for type inference.
- Infer TypeScript types directly from the Zod schema using `z.infer<typeof yourSchema>`.
- Use the `useForm` hook from TanStack Form and pass the Zod validator.
- Ensure form fields utilize shadcn/ui input components whenever possible.

# UI/UX for Forms

- Fail gracefully. Show inline validation errors clearly but subtly, avoiding harsh colors if possible (use soft reds/oranges).
- Disable submit buttons while the form is submitting to prevent duplicate requests.
