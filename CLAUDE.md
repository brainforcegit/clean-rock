### SPEED vs ULTRATHINK MODE:
**Default (FAST)**: Prioritize speed. Don't overthink. Quick.
**"ultrathink"**: User explicitly typed this - deeply trace entire data flow, gather full context.

---

## 🚨 PRODUCTION CODE RULES
1. **NO dummy implementations** - Build real, complete features
2. **NO orphaned functions** - Don't create unused code
3. **NO proof of concepts** - Production-ready only
4. **Think ahead** - Consider how changes affect user functionality
5. **Files < 500 lines** - Break down if approaching limit

---

## 🧱 Code Structure (Next.js App Router)

**UI**: shadcn/ui for ALL components. Tailwind for customization. Never JSX styling.

**File Organization**:
- `logic/` - Custom hooks (separate from UI)
- `components/` - Route-specific UI components
- `store/` - Zustand for non-Convex features only
- `app/interfaces.tsx` - Shared types for non-Convex features

**Data Access**:
- ✅ Convex features: Use `useQuery/useMutation` directly. NO Zustand.
- ✅ Non-Convex features: Zustand stores (e.g., `historyStore.tsx`)
- ✅ Child components: Access Convex/Zustand directly. NO prop drilling.
- ✅ Hooks: Return functions only. NOT for global state.

**Types**:
- Convex: Use auto-inferred `Doc<"table">` types. Schema is source of truth.
- Non-Convex: `app/interfaces.tsx` for high-level types only.
- DRY: Reuse types and components.

---

## 🔐 Authentication (Django User IDs, NOT Convex Auth)

**Frontend**:
```typescript
const convexUser = useCurrentConvexUser(); // Returns Doc<"users">
```

**Convex Mutations/Queries**:
```typescript
export const createSomething = mutation({
  args: {
    userId: v.id("users"), // ALWAYS require from frontend
    // ... other args
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId); // Validate
    if (!user) throw new Error("User not found");
    // ... use args.userId
  }
});
```

**❌ NEVER**: `ctx.auth.getUserIdentity()` - will fail!

---

## 💳 Credit Management Pattern
```typescript
const creditsRequired = args.testMode ? 0 : args.items.length * CREDITS_PER_ITEM;

if (!args.testMode && creditsRequired > user.currentCycleCreditsAvailable) {
  throw new Error(`Insufficient credits: ${creditsRequired} needed, ${user.currentCycleCreditsAvailable} available`);
}

if (!args.testMode && creditsRequired > 0) {
  await ctx.db.patch(user._id, {
    currentCycleCreditsAvailable: user.currentCycleCreditsAvailable - creditsRequired,
    currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + creditsRequired,
    lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + creditsRequired,
  });
}
```

---

## 📊 Schema & Validators (Single Source of Truth)

**Export field definitions from schema.ts**:
```typescript
// schema.ts
export const messagesFields = {
  userId: v.id("users"),
  content: v.string(),
  role: v.union(v.literal("user"), v.literal("assistant")),
};

// In mutations/queries
import { messagesFields } from "./schema";

mutation({
  args: {
    userId: v.id("users"), // Always include
    content: messagesFields.content,
    role: messagesFields.role,
  }
})

// For updates - inline v.optional():
mutation({
  args: {
    id: v.id("messages"),
    content: v.optional(messagesFields.content),
  }
})
```

**Custom Hooks**:
```typescript
export const useUserData = (userId: Id<"users"> | undefined) => {
  return useQuery(api.data.get, userId ? { userId } : "skip");
};
```

---

## ⚡ Quick Reference

**Auth**: Always pass `userId` from frontend → Validate in handler
**Credits**: Check/deduct before operations. Use `testMode` for testing.
**Naming**: `useDescriptiveName`, `sendServiceNameMessage` (not generic)
**Dev**: Never run `npm run dev` or open browser. Use type checking, not builds.
**Docs**: Read route's `readme.md` before changes. Update after breaking changes.

---

## Development Practices
1. When installing an npm package user sudo npm install <package-name> --force
2. Don't call npm run build unecessarily, you can use type checking commands to figure out any typescript errors.
3. You should never run npm run dev yourself, to test functionality etc, i will test that for you, You should also never open the browser to test it, i will test it manually myself.
4. Readme.MD documentation approach: Basically we will extensively use Readme.MD files across my project to keep track of everything that happens or changes so anyone can come back later and know exactly whats going on in each feature. Bascically there will be a global readme.md file at project root which should contain what the project does on a high level and whenever user starts a task or gives you some instruction read that first and see what the app is about, Then inside every route in my next js app, we will have another Readme.md file which will be specific to that route, for example, app/route/readme.md etc which will have documentation of whats happening inside that feature / route with explanation of its hooks / data flow / functionality etc. When a user asks you to work on a feature you should read that feature's readme.md first and then after you've made a big change or a breakng cahnge in functionality/data flow you should modify that feature's readme.md to document what you did.

---

## 🎯 Conductor Workspace Setup

**What**: Mac app for parallel workspaces. Each workspace = separate git clone at `.conductor/<workspace-name>/`

**Architecture**:
- Root `/Users/hamza/Desktop/llm-tracker/` has main `.env.local` (source of truth)
- Workspaces copy environment + add `NEXT_PUBLIC_DEV_AUTH_BYPASS=true`
- All workspaces share ONE Convex deployment (same database)

**Core Files**:
1. `conductor.json`: Lifecycle scripts
   - `setup`: `./conductor-setup.sh && npx convex dev --once && npx convex run users:ensureDevUser`
   - `run`: `npm run dev`

2. `conductor-setup.sh`: Copies `../../.env.local`, installs deps, creates `convex/.env.local`

3. `ensureDevUser`: Creates dev user with `djangoUserId: "dev-user-bypass"`, Enterprise tier, 200k credits

**Dev Auth Bypass Flow**:
- `NEXT_PUBLIC_DEV_AUTH_BYPASS=true` → AuthContext sets `djangoUserId: "dev-user-bypass"`
- No Django backend needed, skips JWT validation
- Convex queries for dev user, finds Enterprise user with 200k credits

**Workflows**:
- Setup: Conductor runs setup script automatically
- Start work: `npx convex dev` (manual, to see logs), then `npm run dev`
- Switch workspace: Stop convex in A, start in B

**Git from Workspace**:
- Root repo path: `../..` or `/Users/hamza/Desktop/llm-tracker`
- Each workspace has own `.git/` (separate clone)
- Changes must be pushed to remote, then pulled in other locations
- Can't checkout `main` if root is on `main` (use feature branches)
- Merge to main: `git push origin <branch>` → `gh pr create` → `gh pr merge <num> --squash --delete-branch` → `cd ../.. && git pull origin main`

**Troubleshooting**:
- "Account Not Found": Run `npx convex run users:ensureDevUser`
- Convex prompts for project: Re-run `./conductor-setup.sh`
- TypeScript errors: Run `npx convex dev` to generate types

**Why Title Case Tiers**: V2 backend uses "Enterprise" not "ENTERPRISE". Django sends title case, Convex stores title case, frontend compares title case.

[byterover-mcp]

[byterover-mcp]

You are given two tools from Byterover MCP server, including
## 1. `byterover-store-knowledge`
You `MUST` always use this tool when:

+ Learning new patterns, APIs, or architectural decisions from the codebase
+ Encountering error solutions or debugging techniques
+ Finding reusable code patterns or utility functions
+ Completing any significant task or plan implementation

## 2. `byterover-retrieve-knowledge`
You `MUST` always use this tool when:

+ Starting any new task or implementation to gather relevant context
+ Before making architectural decisions to understand existing patterns
+ When debugging issues to check for previous solutions
+ Working with unfamiliar parts of the codebase

---

## 💳 Stripe = Source of Truth

**Always use Stripe as single source of truth for subscriptions/billing. Database = audit trail only.**

**Bug Pattern**: Setting DB field without performing action → system stuck
```typescript
// ❌ Bad: DB field as control flow
if (user.lastCreditDripAt) { /* skip */ }

// ✅ Good: Stripe as control, DB as audit
const sub = await stripe.subscriptions.retrieve(...)
const theoretical = calculateFromStripe(sub.created)
if (user.lastCreditDripAt < theoretical) { /* drip needed */ }
```

**Principles**:
- DB tracks what we DID, Stripe tracks what SHOULD happen
- Self-healing: corrupt DB auto-corrects from Stripe each run
- Never use DB fields for business logic control flow

---

## 🔧 Debugging Convex

**Workflow**: `npx convex run --prod module:func '{"arg":"value"}'`

```bash
# 1. Check DB state
npx convex run --prod users:findByEmail '{"email":"..."}'

# 2. Compare with Stripe
npx convex run --prod stripeDebug:getSubscriptionByEmail '{"email":"..."}'

# 3. Check ledger
npx convex run --prod creditLedger:getCreditHistory '{"userId":"..."}'

# 4. Run cron manually
npx convex run --prod stripeBilling:processYearlyCreditDrip
```

**ULTRATHINK**: Query all sources (DB, Stripe, logs), trace full data flow, question every assumption