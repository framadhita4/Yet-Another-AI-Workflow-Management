---
trigger: glob
description: Styling rules for the web project - enforces IBM Carbon Design System via Tailwind v4 tokens and CSS variables.
globs: web/**/*.tsx, web/**/*.jsx, web/**/*.css
---

# Styling — IBM Carbon Design System

All styling in `web/` follows the **IBM Carbon Design System**. Carbon is a design system built on the **2x Grid**, token-based theming, **IBM Plex** typography, and a **sharp, industrial geometry** (zero border radius, minimal shadows, layered surfaces).

Design tokens are defined in `web/src/styles.css` and exposed as Tailwind v4 utilities. NEVER hard-code colors, font sizes, or raw hex/rgb values in components — always reference tokens.

---

## 1. Color — Use Tokens, Never Raw Values

Use semantic Tailwind classes that map to CSS variables in `styles.css`. This guarantees light/dark parity and Carbon compliance.

| Purpose                  | Class                                          |
| ------------------------ | ---------------------------------------------- |
| Page background          | `bg-background` / `text-foreground`            |
| Surface / card           | `bg-background` / `bg-paper` / `bg-paper-soft` |
| Subtle surface           | `bg-muted` / `text-muted-foreground`           |
| Primary (Carbon Blue 60) | `bg-primary` / `text-primary-foreground`       |
| Secondary                | `bg-secondary` / `text-secondary-foreground`   |
| Destructive / error      | `bg-destructive` / `text-destructive`          |
| Success                  | `bg-success` / `text-success`                  |
| Borders                  | `border-border`                                |
| Focus ring               | `ring-primary` / `focus-visible:ring-primary`  |

```tsx
// BAD — hard-coded, breaks dark mode & theming
<div className="bg-[#0f62fe] text-white border-[#c7ced1]" />

// GOOD — token-driven
<div className="bg-primary text-primary-foreground border border-border" />
```

If a new semantic color is needed, add it as a CSS variable in `@theme` and `:root`/`.dark` in `web/src/styles.css` — do not inline arbitrary colors.

---

## 2. Spacing — 2x Grid Only

Carbon's 2x Grid requires spacing to be multiples of **4px (0.25rem)** or **8px (0.5rem)**. Use Tailwind's default scale (`1`, `2`, `3`, `4`, `6`, `8`, `10`, `12`, `16`, `20`, `24`) which aligns perfectly. **NEVER** use arbitrary values like `p-[13px]` or `gap-[7px]`.

```tsx
// BAD
<div className="p-[13px] gap-[7px] mt-[9px]" />

// GOOD
<div className="p-3 gap-2 mt-2" />
```

---

## 3. Geometry — Sharp, Not Rounded

The global `--radius` is set to `0`. Carbon UI is rectangular and industrial.

- Use `rounded-none` explicitly on shadcn primitives that default to rounded corners.
- Maximum allowed radius: `rounded-sm` (2px) — only for small inline chips/tags when absolutely necessary.
- **Never** use `rounded-md`, `rounded-lg`, `rounded-xl`, or `rounded-full` (except for avatars/indicator dots).

```tsx
// BAD
<Button className="rounded-lg" />
<Card className="rounded-xl" />

// GOOD
<Button className="rounded-none" />
<Card className="rounded-none" />
```

---

## 4. Elevation — Borders, Not Shadows

Carbon layers surfaces with tokens (`bg-paper`, `bg-paper-soft`, `bg-muted`) and **1px borders**, not diffuse shadows. Reserve `shadow-*` for modals, popovers, and floating menus only, and prefer sharp, low-blur shadows.

```tsx
// BAD — soft, friendly shadow on a static card
<div className="bg-white shadow-lg rounded-lg p-4" />

// GOOD — flat surface with a stark 1px border
<div className="bg-bcakground border border-border p-4" />
```

---

## 5. Typography — IBM Plex

- Body text: `font-sans` (IBM Plex Sans Variable — already loaded).
- Code, node IDs, raw data, variable names: `font-mono`.
- Hierarchy is expressed through **size + weight**, not color.
- Use `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`. Weights: `font-normal`, `font-medium`, `font-semibold`. Avoid `font-bold` for body.

```tsx
// GOOD
<h2 className="text-lg font-semibold text-foreground">Workflow</h2>
<code className="font-mono text-xs text-muted-foreground">node_1a2b</code>
```

---

## 6. Focus & Interactive States

Always provide a Carbon-style focus ring using the `ring` token — never remove outlines without replacement.

```tsx
<button
  className="
    border border-border bg-background
    hover:bg-muted
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary
    disabled:opacity-50 disabled:pointer-events-none
  "
/>
```

---

## 7. Dark Mode

Dark mode is triggered by the `.dark` class on an ancestor (see `@custom-variant dark` in `styles.css`). Because all color classes resolve to tokens, dark mode works automatically — **do not** write `dark:bg-[...]` with hard-coded colors. Only use `dark:` variants to tweak structural differences (borders, opacity).

```tsx
// BAD
<div className="bg-white dark:bg-[#1c1c1c]" />

// GOOD — token swaps automatically
<div className="bg-background" />
```

---

## 8. Class Ordering

Group Tailwind classes in this order for readability:

**Layout → Flex/Grid → Spacing → Sizing → Typography → Color → Border → Effects → State**

```tsx
<div
  className="
    flex items-center gap-2
    px-4 py-2
    h-10 w-full
    text-sm font-medium
    bg-background text-foreground
    border border-border
    rounded-none
    hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary
  "
/>
```

---

## 9. CSS File Changes

- Global tokens live **only** in `web/src/styles.css` (`@theme` + `:root` + `.dark`).
- Component-specific CSS (e.g., React Flow overrides under `.tp-workflow-canvas`) stays in `styles.css` under the relevant section.
- **Do not** create new `.css` files per component. Prefer Tailwind utility classes.
- When adding a token, add it to **both** `:root` and `.dark` and expose it via `@theme`.

---

## Checklist Before Shipping

- [ ] No hard-coded colors, rems, or pixels — all values come from tokens or the Tailwind scale.
- [ ] Spacing is a multiple of 4/8px.
- [ ] Corners are `rounded-none` (or `rounded-sm` when justified).
- [ ] Layering is done with borders + surface tokens, not shadows.
- [ ] Text uses `font-sans` / `font-mono` with Carbon's size+weight hierarchy.
- [ ] Interactive elements have a visible `focus-visible:ring-primary` state.
- [ ] Dark mode works without manual `dark:bg-[...]` overrides.
