# Next.js + Convex Boilerplate

A production-ready starter with authentication, Stripe billing, and credit system already built. Clone this, run 4 commands, and start building your SaaS feature immediately.

## Getting Started

```bash
npm install                              # Install dependencies
npx convex dev                          # Start Convex (keep running)
npx convex run users:ensureDevUser     # Create dev user with 200k credits
npm run dev                             # Start Next.js (new terminal)
```

Open **http://localhost:3000** and you're in. Dev mode auto-logs you in as a test user with Enterprise tier and 200k credits. No backend needed.

## What You Get

**Authentication** - Django JWT integration with dev bypass mode for local testing. Just use `useCurrentConvexUser()` hook to get the current user.

**Billing** - Stripe checkout, webhooks, and customer portal already wired up. Users can subscribe and purchase credits.

**Credit System** - Track user credits with automatic charging and transaction logging. Every operation can charge credits and log to ledger.

**UI Components** - shadcn/ui library pre-configured with Tailwind v4. Dark mode, responsive design, consistent theming all ready.

**Real-time Database** - Convex backend with schema for users, credits, and Stripe events. Add your own tables and they sync in real-time.

**TypeScript** - 100% type-safe across frontend and backend. Convex auto-generates types from your schema.

## File Structure

```
app/
├── auth/              # Login/signup pages
├── dashboard/         # Main application
│   ├── settings/      # User profile and credits
│   └── billing/       # Subscription management
├── components/ui/     # shadcn/ui components
└── hooks/             # useCurrentConvexUser, etc.

convex/
├── schema.ts          # Database tables
├── users.ts           # User management
├── stripe.ts          # Billing integration
└── creditLedger.ts    # Credit transactions
```

## Core Patterns

**Get current user in any component:**
```typescript
const convexUser = useCurrentConvexUser();
// Returns { _id, email, currentCycleCreditsAvailable, subscriptionTier, ... }
```

**Create a Convex function (always pass userId from frontend):**
```typescript
export const createThing = mutation({
  args: { userId: v.id("users"), name: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");

    // Charge credits
    const creditsRequired = 10;
    if (creditsRequired > user.currentCycleCreditsAvailable) {
      throw new Error("Insufficient credits");
    }

    // Create your thing
    const thingId = await ctx.db.insert("things", {
      userId: args.userId,
      name: args.name,
    });

    // Deduct credits and log transaction
    await ctx.db.patch(user._id, {
      currentCycleCreditsAvailable: user.currentCycleCreditsAvailable - creditsRequired,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + creditsRequired,
    });

    await ctx.db.insert("creditLedger", {
      userId: args.userId,
      amount: -creditsRequired,
      transactionType: "charge",
      description: "Created thing",
      balanceAfter: user.currentCycleCreditsAvailable - creditsRequired,
      createdAt: Date.now(),
    });

    return thingId;
  }
});
```

**Add a new database table:**
```typescript
// In convex/schema.ts
export const thingsTableFields = {
  userId: v.id("users"),
  name: v.string(),
  createdAt: v.number(),
};

// Add to schema
export default defineSchema({
  users: defineTable(usersTableFields)...
  things: defineTable(thingsTableFields)
    .index("by_user", ["userId"]),
});
```

**Use in your component:**
```typescript
const convexUser = useCurrentConvexUser();
const createThing = useMutation(api.yourFile.createThing);

const handleCreate = async () => {
  if (!convexUser) return;
  await createThing({ userId: convexUser._id, name: "My Thing" });
};
```

## Environment Variables

Create `.env.local`:
```bash
CONVEX_DEPLOYMENT=your-deployment-url
NEXT_PUBLIC_CONVEX_URL=your-convex-url
NEXT_PUBLIC_DEV_AUTH_BYPASS=true
STRIPE_SECRET_KEY=your-stripe-key
```

## Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run type-check` - Check TypeScript errors
- `npx convex dev` - Start Convex (required for development)

## Critical Rules

1. **Never use `ctx.auth.getUserIdentity()`** - This app uses Django user IDs. Always pass `userId` from the frontend.
2. **Always charge credits** - Check balance, deduct credits, log to creditLedger for every paid operation.
3. **Use shadcn/ui components** - No custom colors or inline styles. Use design tokens like `bg-primary`.
4. **Export schema fields** - Define fields in schema.ts and reuse in functions to stay DRY.

## Troubleshooting

**"Account Not Found" error:**
```bash
npx convex run users:ensureDevUser
```

**TypeScript errors after schema changes:**
```bash
npx convex dev  # This regenerates types
```

**Build fails:**
```bash
npm run type-check  # See what's wrong
```

## Next Steps

Check **TESTING.md** for a complete example assignment building a Notes feature with database schema, CRUD operations, credit charging, and UI components. It shows you exactly how to follow the patterns in this boilerplate.

---

**Tech:** Next.js 15 • Convex • shadcn/ui • Tailwind v4 • TypeScript • Stripe
