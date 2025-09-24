Settings — Account & Subscription

- Route: `app/dashboard/settings/page.tsx`
- Purpose: Central place to manage basic account preferences and subscription.

Key behaviors
- Shows current subscription state using `useCurrentConvexUser()`.
- Paid & active users get a "Manage Subscription" button that opens the Stripe plan change URL from `dynamicPricingService.fetchRawPricingData()`.
- Free users get a CTA to go to `/dashboard/billing` to upgrade.
- Always includes a direct link to Stripe’s Billing Portal for convenience.

UI notes
- Uses shadcn/ui components (`Card`, `Button`) and global design tokens.
- Layout/padding matches other dashboard pages for consistency.

Data flow
- No Convex mutations here; read-only user state via `useCurrentConvexUser()`.
- Stripe URLs sourced via `dynamicPricingService`.

