Billing — Pricing Cards

- Most Popular Highlight: The most popular plan card uses an animated neon gradient border for emphasis. This effect is implemented via a reusable utility in `app/globals.css` and applied conditionally to the card when it matches the next tier up for the current user.

- Styles:
  - Utility: `.neon-animated-border` (no inline color overrides; uses theme-safe CSS variables defined in `:root`).
  - Variables: `--neon-1..6` define a light rainbow palette; animation keyframes `neon-spin` rotate the conic-gradient.
  - The card fill continues to use design tokens (e.g., `bg-card/50`).

- Code Touchpoints:
  - `app/globals.css`: Adds the neon utility and keyframes.
  - `app/dashboard/billing/page.tsx`: Applies `neon-animated-border bg-card/50` to the plan card when `shouldBePopular` is true (and not the current plan).

- Notes:
  - No Convex schema changes were made.
  - Theming remains centralized; colors are exposed as CSS variables and can be tweaked in `globals.css`.

