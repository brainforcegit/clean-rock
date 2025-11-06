# Next.js + Convex Boilerplate

Production-ready starter with auth, billing, and credits built-in.

## Quick Start

```bash
npm install
npx convex dev
npx convex run users:ensureDevUser
npm run dev
```

Open http://localhost:3000

## What's Included

- **Auth**: Django JWT + dev bypass mode
- **Billing**: Stripe integration (checkout, webhooks, portal)
- **Credits**: User credit system with transaction ledger
- **UI**: shadcn/ui components + Tailwind v4
- **Database**: Convex real-time backend
- **TypeScript**: 100% type-safe

## File Structure

```
app/
├── auth/              # Login/signup pages
├── dashboard/         # Main app
│   ├── settings/      # User settings
│   └── billing/       # Stripe billing
├── components/ui/     # shadcn/ui components
└── hooks/             # Custom React hooks

convex/
├── schema.ts          # Database schema
├── users.ts           # User management
├── stripe.ts          # Billing functions
└── creditLedger.ts    # Credit tracking
```

## Core Patterns

### Authentication

```typescript
// In components
const convexUser = useCurrentConvexUser();

// In Convex functions - ALWAYS pass userId from frontend
export const myFunction = mutation({
  args: { userId: v.id("users"), ... },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    // ...
  }
});
```

### Credit System

```typescript
// Check credits
if (creditsRequired > user.currentCycleCreditsAvailable) {
  throw new Error("Insufficient credits");
}

// Charge credits
await ctx.db.patch(user._id, {
  currentCycleCreditsAvailable: user.currentCycleCreditsAvailable - creditsRequired,
  currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + creditsRequired,
});

// Log transaction
await ctx.db.insert("creditLedger", {
  userId: args.userId,
  amount: -creditsRequired,
  transactionType: "charge",
  description: "...",
  balanceAfter: user.currentCycleCreditsAvailable - creditsRequired,
  createdAt: Date.now(),
});
```

### Schema Pattern

```typescript
// Export fields from schema.ts
export const myTableFields = {
  userId: v.id("users"),
  name: v.string(),
};

// Reuse in functions
mutation({
  args: {
    userId: v.id("users"),
    name: myTableFields.name,  // Reuse!
  }
})
```

## Environment Setup

```bash
# .env.local
CONVEX_DEPLOYMENT=your-deployment-url
NEXT_PUBLIC_CONVEX_URL=your-convex-url
NEXT_PUBLIC_DEV_AUTH_BYPASS=true  # Dev mode only
STRIPE_SECRET_KEY=your-stripe-key
```

## Dev Mode

Uses dev auth bypass - no Django backend needed:
- Auto-creates dev user with 200k credits
- Enterprise tier access
- Email: dev-user-bypass@example.com

## Adding Features

See **TESTING.md** for a complete example of building a Notes feature with:
- Database schema
- CRUD operations
- Credit charging
- UI components
- Proper patterns

## Commands

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run type-check   # Check TypeScript
npx convex dev       # Start Convex (in separate terminal)
```

## Key Rules

1. **Never use** `ctx.auth.getUserIdentity()` - always pass `userId` from frontend
2. **Always charge credits** before operations and log to ledger
3. **Use shadcn/ui** components - no custom colors or inline styles
4. **Export schema fields** and reuse them in functions
5. **Keep files under 500 lines** - break down if larger

## Troubleshooting

**"Account Not Found"**
```bash
npx convex run users:ensureDevUser
```

**TypeScript errors**
```bash
npx convex dev  # Regenerate types
```

**Build fails**
```bash
npm run type-check
```

## Tech Stack

- Next.js 15 (App Router)
- Convex (real-time database)
- shadcn/ui + Tailwind v4
- TypeScript
- Stripe
- Zustand (client state)

---

Built for rapid prototyping and engineer testing. See **TESTING.md** for sample assignment.
