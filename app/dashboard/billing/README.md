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

## One-Time Credit Packs

- Stripe price IDs live in `CREDIT_PACKS` inside `app/dashboard/billing/page.tsx`; each tab drives a payment-mode checkout for that Stripe price.
- `logic/billing/useCreditCheckout.ts` wraps the checkout call and exposes the active `loadingPriceId` so the button renders a spinner while Stripe prepares the session.
- `app/lib/api/credit-checkout-service.ts` performs the authenticated POST to `/subscriptions/stripe/api/create-checkout-session/` with `mode: "payment"`.
- Stripe still allocates credits via `buildfast-core/apps/articles/webhooks.py`, so the resulting invoices appear in the Invoice History table after purchase.
