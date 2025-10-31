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

## 💳 Stripe as Source of Truth

**CRITICAL PRINCIPLE**: Always use Stripe as the single source of truth for all subscription states and credit calculations.

### Why This Matters

**Bad Pattern** (❌):
```typescript
// Using database field as control flow
if (user.lastCreditDripAt) {
  // Calculate from this field
  // Problem: If field is wrong, system is stuck forever
}
```

**Good Pattern** (✅):
```typescript
// Always query Stripe first
const subscription = await stripe.subscriptions.retrieve(...)
const subscriptionCreatedAt = subscription.created * 1000

// Calculate theoretical state from Stripe
const theoreticalDripDate = calculateFromStripeDate(subscriptionCreatedAt)

// Database field is just audit trail
if (user.lastCreditDripAt < theoreticalDripDate) {
  // Drip needed - Stripe says so!
}
```

### Stripe-Driven Architecture Benefits

1. **Self-Healing**: Corrupt database fields auto-correct on next run
2. **Auditable**: Database tracks what we did, Stripe tracks what should happen
3. **Reliable**: Stripe is the authoritative source, never gets out of sync
4. **Debuggable**: Can always compare DB vs Stripe to find issues

### Key Insights from Yearly Credit Drip Bug

**The Bug**:
- Set `lastCreditDripAt` to calculated past date WITHOUT crediting user
- Next run: "lastCreditDripAt exists, skip!" → User stuck forever
- Users missed 1-2 months of credits silently

**The Fix**:
- ALWAYS query Stripe subscription.created
- Calculate theoretical drip date from Stripe
- Compare DB field vs theoretical → Drip if behind
- DB field becomes audit trail, NOT source of truth

**Lesson**: Database fields that control business logic (like "should we credit?") must ALWAYS defer to external source of truth (Stripe), not rely on potentially corrupt local state.

---

## 🔧 Debugging Convex Issues

### When Something Isn't Working

**Step 1: Reproduce in Isolation**
```bash
# Run the specific function directly
npx convex run --prod functionName:actionName '{"arg": "value"}'

# Example:
npx convex run --prod users:findByEmail '{"email":"user@example.com"}'
```

**Step 2: Check What Data Actually Exists**
```bash
# Create diagnostic queries to inspect state
# convex/diagnostics.ts
export const sampleUsers = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    return await ctx.db.query("users").take(args.limit || 10);
  }
});

# Then run:
npx convex run --prod diagnostics:sampleUsers '{"limit": 5}'
```

**Step 3: Compare External Source (Stripe) vs Database**
```bash
# Query Stripe directly
npx convex run --prod stripeDebug:getSubscriptionByEmail '{"email":"user@example.com"}'

# Compare with Convex user record
npx convex run --prod users:findByEmail '{"email":"user@example.com"}'

# Look for discrepancies!
```

**Step 4: Trace the Logic Flow**
- Add `logInfo/logError` liberally in the function
- Re-run and watch the logs
- Identify where expected vs actual diverge

### Common Debugging Patterns

**Pattern 1: Field Was Set But Action Didn't Happen**
```typescript
// Red flag: Setting a field without performing the associated action
await ctx.db.patch(user._id, { lastProcessedAt: now });
// But... did we actually process? Or just set the field?

// Fix: Only set field AFTER successful action
await performAction();
await ctx.db.patch(user._id, { lastProcessedAt: now });
```

**Pattern 2: Stale Cached Data**
```typescript
// Get fresh data from source of truth
const user = await ctx.db.get(userId); // Might be stale!

// Instead: Re-query after mutations
await ctx.db.patch(userId, { credits: 100 });
const updatedUser = await ctx.db.get(userId); // Fresh!
```

**Pattern 3: Missing Error Handling**
```typescript
// Silent failure - no idea what went wrong
try {
  await stripeAction();
} catch (e) {
  // Swallowed!
}

// Better: Log and re-throw
try {
  await stripeAction();
} catch (e) {
  logError("stripe_action_failed", { userId }, { error: String(e) });
  throw e; // Don't swallow!
}
```

---

## 🚀 Running Convex Commands

### Command Syntax

**Basic Query/Mutation**:
```bash
# Format: npx convex run [--prod] module:functionName '{"arg": "value"}'
npx convex run --prod users:findByEmail '{"email":"test@example.com"}'
```

**With Multiple Arguments**:
```bash
npx convex run --prod functionName:action '{
  "arg1": "value1",
  "arg2": 123,
  "arg3": true
}'
```

**Internal Functions** (only from server):
```bash
# Can't run internal functions directly via CLI
# They're called from other functions using ctx.runQuery/Mutation
```

### Common Commands

**Deploy**:
```bash
npx convex deploy -y              # Deploy to prod (default)
npx convex dev                    # Watch mode (dev deployment)
```

**Run Functions**:
```bash
# Production
npx convex run --prod module:function '{"args": "here"}'

# Dev (default if no --prod flag)
npx convex run module:function '{"args": "here"}'
```

**Check Status**:
```bash
npx convex env                    # Show current deployment
npx convex env get STRIPE_SECRET_KEY --prod  # Get env var
```

**Migrations**:
```bash
# One-time data fixes
npx convex run --prod migrations:clearLastCreditDripForAnnualSubscribers
npx convex run --prod migrations:getAnnualSubscriberStats
```

### Production Debugging Workflow

```bash
# 1. Check current state
npx convex run --prod diagnostics:sampleAnnualSubscribers '{"limit":5}'

# 2. Compare with Stripe
npx convex run --prod stripeDebug:getSubscriptionByEmail '{"email":"user@example.com"}'

# 3. Run the problematic cron manually
npx convex run --prod stripeBilling:processYearlyCreditDrip

# 4. Verify the fix
npx convex run --prod users:findByEmail '{"email":"user@example.com"}'
npx convex run --prod creditLedger:getCreditHistory '{"userId":"jn7..."}'

# 5. Check logs (in Convex dashboard or in terminal output)
```

### Key Flags

- `--prod`: Run against production deployment (REQUIRED for prod!)
- `-y`: Auto-confirm (useful for deploy)
- `--admin-key`: Specify admin key manually (rarely needed)

### JSON Formatting Tips

**Single-line** (for simple args):
```bash
npx convex run --prod module:func '{"email":"test@example.com"}'
```

**Multi-line** (for complex args):
```bash
npx convex run --prod module:func '{
  "userId": "jn7abc123",
  "amount": 500,
  "testMode": false
}'
```

**Common Mistakes**:
```bash
# ❌ Wrong: Using colons instead of JSON
npx convex run --prod module:func email:test@example.com

# ❌ Wrong: Not quoting the JSON
npx convex run --prod module:func {"email":"test"}

# ✅ Correct: Proper JSON string
npx convex run --prod module:func '{"email":"test@example.com"}'
```

---

## 🧠 ULTRATHINK Debugging Pattern

When user says "ultrathink" - follow this deep investigation pattern:

### 1. Gather ALL Context
- Read source code thoroughly
- Query actual production data
- Check external sources (Stripe, etc.)
- Review git history for related changes

### 2. Trace Complete Data Flow
```
User Action
  → Frontend
    → Convex Mutation
      → Database Update
        → Cron Job
          → External API (Stripe)
            → Database Update
              → User Sees Result
```
Map out EVERY step, find where expected ≠ actual

### 3. Question Assumptions
- "This field should be set" → Check if it actually is
- "The cron ran" → Verify with logs
- "Stripe was queried" → Confirm with actual Stripe data
- "Credits were added" → Check ledger transactions

### 4. Compare Multiple Sources of Truth
```bash
# Database says:
npx convex run --prod users:findByEmail '{"email":"..."}'

# Stripe says:
npx convex run --prod stripeDebug:getSubscriptionByEmail '{"email":"..."}'

# Ledger says:
npx convex run --prod creditLedger:getCreditHistory '{"userId":"..."}'

# Find the discrepancies!
```

### 5. Root Cause Analysis
- **What** broke? (Symptom)
- **When** did it break? (Timeline)
- **Why** did it break? (Logic flaw)
- **How** to fix? (Architecture change)
- **How** to prevent? (Principle to remember)

### Example: Yearly Credit Drip Bug

**What**: Users missing monthly credit drips
**When**: After initial cron run set lastCreditDripAt
**Why**: Set field without crediting, then checked field to skip
**How to fix**: Always use Stripe as source of truth
**Prevention**: Never use DB fields as control flow for business logic

---

## 📝 Memory: Key Architectural Principles

1. **Stripe = Source of Truth**
   - Database tracks what we DID
   - Stripe tracks what SHOULD happen
   - Always calculate from Stripe, not DB fields

2. **Audit Trail ≠ Control Flow**
   - `lastCreditDripAt` = audit (when we dripped)
   - NOT control (whether to drip)
   - Calculate control from external source

3. **Self-Healing Systems**
   - Design systems that auto-correct from source of truth
   - One corrupt DB field shouldn't break everything
   - Each run should re-validate against authoritative source

4. **Always Verify External State**
   - Don't trust DB alone
   - Query Stripe/external APIs when debugging
   - Compare what DB thinks vs what reality is

5. **Comprehensive Logging**
   - Log every decision point
   - Log what was calculated vs what was done
   - Makes debugging 10x faster

6. **One-Time Migrations for Data Fixes**
   - When logic changes, old data might be corrupt
   - Create migration to clean up
   - Document why in migration comments