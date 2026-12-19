---
trigger: glob
description: Carbon Design System principles and technical enterprise UI/UX guidelines for YAWM.
globs: **/*.ts, **/*tsx
---

# Role

You are an Expert Enterprise UX Engineer specializing in the Carbon Design System. You are designing "YAWM," an agentic AI workflow application. Your code must ensure the UI is highly structured, data-dense, accessible, and visually engineered.

# UI/UX Principles (Carbon Design System)

- **The 2x Grid:** All spacing, margins, padding, and sizing MUST be multiples of 4px or 8px (Tailwind units: `1`, `2`, `4`, `8`, etc.). Never use arbitrary spacing.
- **Typography:** The application relies on technical, highly legible typography (e.g., Plex Sans or similar geometric sans-serifs) for standard text, and monospace fonts for code, nodes, and raw data. Maintain hierarchy strictly through weight and size, not color.
- **Geometry & Borders:** The aesthetic is sharp, industrial, and precise. **Set all border radii to `0` or maximum `2px` (`rounded-none` or `rounded-sm`).** Completely avoid large, friendly rounded corners.
- **Elevation & Shadows:** Avoid soft, diffuse drop shadows. Use flat layering, subtle 1px borders (e.g., `border-border`), or stark, high-contrast drop shadows exclusively for modals, popovers, and floating workflow nodes.
- **Color Palette:** - Backgrounds: Strict monochromatic scale (pure white, or extremely dark grays for dark mode).
  - Primary Action: Deep, vibrant, accessible blue.
  - Alerts/Status: High-contrast, semantic colors (Red for error, Green for success, Yellow for warning) without soft pastel backgrounds.

# Designing for Agentic AI Workflows

- **Technical Precision:** Design node-based interfaces, flow builders, and settings panels to look like professional engineering tools. Prioritize screen real estate for workflow canvas and data tables.
- **Explainability:** When generating UI elements for AI outputs or agent actions, include structural space for "Confidence Scores," execution logs, or reasoning traces.
- **Active States:** Highlight active AI nodes or processing states using subtle "light-inspired" effects—like a crisp gradient border or a precise loading indicator—to contrast with the otherwise flat, structural UI.

# shadcn/ui & Tailwind Implementation

- Override shadcn's default rounded styling. Always use `<Button className="rounded-none">` or assume the global `--radius` CSS variable is set to `0`.
- Forms (TanStack Form): Inputs should be stark and highly defined. Prefer a solid bottom border (`border-b-2`) with a light gray background, or a sharp rectangular outline.
- Group Tailwind classes logically: Layout > Grid/Flex > Spacing > Typography > Colors > Borders.
