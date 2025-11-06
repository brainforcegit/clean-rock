# Next.js + Convex Boilerplate

> A production-ready Next.js boilerplate with Convex backend, authentication, billing integration, and credit system. Built for rapid development with best practices baked in.

## 🎯 What is This?

This is a **clean, production-tested boilerplate** extracted from a real SaaS application. It provides:

- ✅ **Complete auth system** (Django JWT + Convex integration)
- ✅ **Credit/billing system** with Stripe integration
- ✅ **Modern UI** with shadcn/ui + Tailwind v4
- ✅ **Real-time backend** with Convex
- ✅ **TypeScript 100%** with full type safety
- ✅ **Best practices** from production codebase

**Perfect for**: Testing new engineers, prototyping SaaS products, learning modern full-stack development.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm/yarn
- Convex account (free tier available)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Setup Convex
npx convex dev

# 3. Configure environment
cp .env.local.example .env.local
# Add your Convex URL and API keys

# 4. Create dev user (for auth bypass)
npx convex run users:ensureDevUser

# 5. Start development
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) - you should see the auth page.

---

## 📚 Architecture Overview

### Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | Next.js 15+ (App Router) | React framework with SSR |
| **UI** | shadcn/ui + Tailwind v4 | Component library + styling |
| **Backend** | Convex | Real-time database + functions |
| **Auth** | Django JWT (optional) | Authentication system |
| **State** | Zustand + Convex hooks | Client state + server state |
| **Language** | TypeScript 100% | Full type safety |

### Key Features

#### 🔐 Authentication System
- Django JWT integration (or mock auth for development)
- Dev auth bypass for testing (`NEXT_PUBLIC_DEV_AUTH_BYPASS=true`)
- Protected routes with automatic redirection
- User session management

#### 💳 Credit System
- User credit tracking (available, consumed, lifetime)
- Transaction ledger for transparency
- Subscription tier management
- Credit drip for annual subscriptions

#### 🎨 UI System
- shadcn/ui components pre-configured
- Centralized theming (light/dark mode)
- Responsive design system
- Consistent color tokens

---

## 📁 Project Structure

```
app/
├── auth/                    # Authentication pages
│   ├── components/          # AuthForm, AuthHero
│   └── page.tsx            # Login/registration page
├── dashboard/               # Main application
│   ├── components/         # Shared dashboard components
│   ├── settings/           # User settings (credits, profile)
│   └── layout.tsx          # Dashboard layout with sidebar
├── components/ui/          # shadcn/ui components
├── contexts/               # React contexts (AuthContext)
├── hooks/                  # Custom hooks
│   └── useCurrentConvexUser.ts  # Get current user data
├── providers/              # React providers
├── store/                  # Zustand stores
│   └── djangoUserIdStore.ts     # Auth state
└── interfaces.tsx          # TypeScript types

convex/
├── schema.ts              # Database schema (DO NOT MODIFY)
├── users.ts              # User management functions
├── stripe.ts             # Billing integration
├── http.ts              # HTTP endpoints (webhooks)
└── _generated/          # Auto-generated types
```

---

## 🧱 Core Concepts

### 1. Authentication Pattern

**IMPORTANT**: This app uses **Django User IDs**, NOT Convex's built-in auth.

```typescript
// Frontend: Get current user
const convexUser = useCurrentConvexUser(); // Returns Doc<"users">

// Convex functions: Always require userId
export const createSomething = mutation({
  args: {
    userId: v.id("users"), // ALWAYS pass from frontend
    // ... other args
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");
    // ... use args.userId
  }
});
```

**Never use**: `ctx.auth.getUserIdentity()` - it will fail!

### 2. Credit Management

```typescript
// Check and deduct credits before operations
const creditsRequired = args.items.length * CREDITS_PER_ITEM;

if (creditsRequired > user.currentCycleCreditsAvailable) {
  throw new Error("Insufficient credits");
}

await ctx.db.patch(user._id, {
  currentCycleCreditsAvailable: user.currentCycleCreditsAvailable - creditsRequired,
  currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + creditsRequired,
  lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + creditsRequired,
});
```

### 3. Schema Best Practices

**Export field definitions from schema.ts**:

```typescript
// schema.ts
export const myTableFields = {
  userId: v.id("users"),
  name: v.string(),
  status: v.union(v.literal("pending"), v.literal("completed")),
};

// In your function
import { myTableFields } from "./schema";

mutation({
  args: {
    userId: v.id("users"),
    name: myTableFields.name,
  }
})
```

### 4. UI Component Guidelines

```tsx
// ❌ BAD: Custom colors, inline styles
<div className="bg-[#fb6f92] text-white">

// ✅ GOOD: Design system tokens
<div className="bg-primary text-primary-foreground">

// ✅ GOOD: Use shadcn/ui components
<Button variant="default">Click me</Button>
```

---

## 🎓 Engineer Testing Assignment

### Sample Task: Build a "Notes" Feature

**Goal**: Create a simple notes feature to demonstrate understanding of the stack.

**Requirements**:
1. Create a new database table for notes (in schema.ts)
2. Add Convex functions (create, list, update, delete)
3. Build a dashboard route at `/dashboard/notes`
4. Display notes in a list with add/edit/delete functionality
5. Use shadcn/ui components (Button, Card, Dialog)
6. Implement proper credit charging (10 credits per note)

**Evaluation Criteria**:
- ✅ Follows authentication pattern (passes userId)
- ✅ Uses exported schema field validators
- ✅ Properly charges credits
- ✅ Uses shadcn/ui components
- ✅ Separates logic from UI (uses hooks)
- ✅ TypeScript with no errors
- ✅ Responsive design

**Time Estimate**: 2-4 hours for experienced developer

**Hints**:
- Look at `/app/dashboard/settings` for reference
- Check `convex/users.ts` for function patterns
- Use `useCurrentConvexUser()` to get user data
- Don't modify the schema structure - add new tables only

---

## 🔧 Development Guidelines

### Critical Rules

| Rule | Why | Example |
|------|-----|---------|
| **Never modify schema lightly** | Schema is foundation | Add tables, don't change existing |
| **Always use relative imports** | No `@/` paths | `import { api } from "../../convex/_generated/api"` |
| **Use shadcn/ui + tokens** | Consistent theming | `bg-primary` not `bg-[#fb6f92]` |
| **Separate logic from UI** | Maintainability | `/logic` hooks, not inline |
| **Export schema fields** | DRY principle | Reuse validators |

### File Organization

```
app/
└── dashboard/
    └── your-feature/
        ├── components/     # UI components
        ├── logic/         # Business logic hooks
        └── page.tsx       # Route page

convex/
└── yourFeature.ts        # Convex functions
```

### Common Patterns

**Query Pattern**:
```typescript
export const getUserData = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("yourTable")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
  }
});
```

**Mutation Pattern**:
```typescript
export const createItem = mutation({
  args: {
    userId: v.id("users"),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    // 1. Validate user
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");

    // 2. Check credits
    const creditsRequired = 10;
    if (creditsRequired > user.currentCycleCreditsAvailable) {
      throw new Error("Insufficient credits");
    }

    // 3. Create item
    const itemId = await ctx.db.insert("yourTable", {
      userId: args.userId,
      name: args.name,
      createdAt: Date.now(),
    });

    // 4. Charge credits
    await ctx.db.patch(user._id, {
      currentCycleCreditsAvailable: user.currentCycleCreditsAvailable - creditsRequired,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + creditsRequired,
    });

    return itemId;
  }
});
```

---

## 🎯 Conductor Workspace Setup

This boilerplate is **Conductor-ready** for parallel development workspaces.

**Conductor Files**:
- `conductor.json` - Lifecycle scripts
- `conductor-setup.sh` - Environment setup
- `.conductor/` - Workspace directory

**Workflow**:
1. Conductor clones repo to `.conductor/<workspace-name>/`
2. Setup script copies `.env.local` and installs deps
3. `npx convex dev` connects to shared deployment
4. Each workspace has its own git clone

**Git from Workspace**:
- Root repo: `../../` or absolute path
- Push changes: `git push origin <branch>`
- Create PR: `gh pr create`
- Merge: `gh pr merge <num> --squash --delete-branch`

---

## 🐛 Troubleshooting

### "Account Not Found"
```bash
npx convex run users:ensureDevUser
```

### Convex prompts for project
```bash
./conductor-setup.sh  # Re-run setup
```

### TypeScript errors after schema change
```bash
npx convex dev  # Regenerate types
```

### Build errors
```bash
npm run type-check  # Check TypeScript
npx convex dev      # Ensure Convex is running
```

---

## 📖 Learning Resources

### Essential Reading
1. **CLAUDE.md** - Coding guidelines and patterns
2. **app/auth/README.md** - Authentication architecture
3. **convex/schema.ts** - Database schema reference

### Key Concepts to Master
- Django User ID pattern (not Convex auth)
- Credit charging flow
- Schema field validator exports
- Separation of logic and UI
- shadcn/ui component system

---

## 🤝 Contributing

This is a boilerplate for engineer testing, but improvements are welcome!

**Before submitting changes**:
```bash
npm run type-check    # TypeScript validation
npm run build         # Production build test
```

**Guidelines**:
- Follow existing patterns
- Update README if adding features
- Keep it simple - this is for learning
- Test with `ensureDevUser` flow

---

## 🌟 Next Steps

### For New Engineers
1. ✅ Complete the Notes feature assignment
2. ✅ Read through `CLAUDE.md` for detailed guidelines
3. ✅ Explore the authentication flow
4. ✅ Try adding a second feature (e.g., "Tasks" or "Bookmarks")

### For Production Use
1. Replace mock auth with real Django backend
2. Configure Stripe for billing
3. Add your domain-specific features
4. Deploy to Vercel/Netlify
5. Set up production Convex deployment

---

## 📄 License

This boilerplate is extracted from a production application and provided for educational and testing purposes.

---

<div align="center">

**Built with ❤️ for learning and rapid prototyping**

[Report Issues](https://github.com/your-repo/issues) • [Documentation](./docs)

</div>
