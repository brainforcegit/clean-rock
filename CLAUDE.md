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
