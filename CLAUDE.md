### VERY VERY IMPORATANT:
For all tasks unless user explicitly states the word "ultrathink", you must prioritize speed and not think too hard however if user mentions "ultrathink" that means that user is asking you to deeply trace and think about the problem so do that and gather and trace through entire data flow and context, In all other cases, just prioritize speed to the maximum so user can quickly experiment and don't think too hard.
If the user doesn't type "ultrathink" treat their query as a simple problem and don't spend too much time on it.
----------------------------------------




## 🧱 Code Structure & Modularity
We are using Next.js (w/ app router) so we will use Next.js best practices.

1. **UI Component System**: Use shadcn/ui for ALL UI components. shadcn/ui has been implemented and configured in this project. Always use shadcn/ui components for buttons, forms, dialogs, cards, etc. For customizations, use Tailwind CSS classes - never use JSX styling.


3. **Styling Guidelines**: Keep styling consistent across the app using shadcn/ui's design system. Use design system tokens for all theming needs. This ensures components are reusable and the design stays consistent across the entire application.

4. Keep Logic and UI Seperate:
    a. Use logic folder to create custom react hooks to seperate functionality from UI

    b. Use components folder inside a route folder to store custom components relevant to that route

    c. For features using Convex: Access Convex data directly via useQuery/useMutation hooks. DO NOT create intermediate Zustand stores for Convex data.

    d. For features NOT using Convex: Use store folder for Zustand states in separate files (e.g., historyStore.tsx, commandStore.tsx)

    e. Child components must never call parent state via prop drilling unless absolutely necessary. Use Convex hooks or Zustand directly in child components.

    f. React hooks should mainly return only functions and be used to trigger useEffect() hooks etc. They should not be used as a way to serve data via global state.


5. Type Management:
    a. For Convex-powered features: DO NOT create custom TypeScript interfaces. Use Convex's automatic type inference from schema definitions. Convex functions should directly return and accept raw documents (Doc types). The schema.ts is the single source of truth.

    b. For non-Convex features: Use interfaces.tsx in app/interfaces.tsx for shared types like Message, ChatStreamOptions etc. This file should only contain high-level data flow types, not component props.

6. Try to reuse types and components to keep DRY principles intact and don't create duplicate types or components or highly similar types or components.

Never create a file longer than 500 lines of code. If a file approaches this limit, break it down and names files (component, hooks, stores, utils, etc) according to their function.


## Convex Integration & Authentication Architecture

### **🔐 Authentication System**
This app uses **Django User IDs** for authentication, NOT Convex's built-in auth system. Here's how it works:

1. **Frontend Authentication Flow:**
   ```typescript
   // Get current user from Django User ID store
   const convexUser = useCurrentConvexUser(); // Returns Convex user doc

   // convexUser contains: _id, djangoUserId, email, credits, etc.
   ```

2. **Convex Function Authentication Pattern:**
   ```typescript
   // ❌ NEVER use this in our app:
   const identity = await ctx.auth.getUserIdentity(); // This will fail!

   // ✅ ALWAYS use this pattern instead:
   export const createSomething = mutation({
     args: {
       userId: v.id("users"), // ALWAYS require userId from frontend
       // ... other args
     },
     handler: async (ctx, args) => {
       // Validate user exists
       const user = await ctx.db.get(args.userId);
       if (!user) {
         throw new Error("User not found");
       }

       // Use args.userId for all operations
       await ctx.db.insert("table", {
         userId: args.userId, // Use passed userId
         // ... other fields
       });
     }
   });
   ```

3. **Component Integration Pattern:**
   ```typescript
   // In React components:
   const convexUser = useCurrentConvexUser();
   const createProject = useCreateProject();

   const handleCreate = async () => {
     if (!convexUser) return;

     await createProject({
       userId: convexUser._id, // ALWAYS pass user ID
       name: "Project Name",
       // ... other data
     });
   };
   ```

### **💳 Credit Management Pattern**
```typescript
// In Convex mutations - handle credits before main operation:
const CREDITS_PER_OPERATION = 200;
const creditsRequired = args.testMode ? 0 : args.domains.length * CREDITS_PER_OPERATION;

// Check credits
if (!args.testMode && creditsRequired > user.currentCycleCreditsAvailable) {
  throw new Error(`Insufficient credits. Required: ${creditsRequired}, Available: ${user.currentCycleCreditsAvailable}`);
}

// Deduct credits
if (!args.testMode && creditsRequired > 0) {
  await ctx.db.patch(user._id, {
    currentCycleCreditsAvailable: user.currentCycleCreditsAvailable - creditsRequired,
    currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + creditsRequired,
    lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + creditsRequired,
  });
}
```

### **📊 Schema & Function Best Practices**
1. **EXPORT TABLE FIELD DEFINITIONS FROM SCHEMA!** This is the ultimate pattern:
   ```typescript
   // In schema.ts
   export const agentMessagesTableFields = {
     userId: v.id("users"),
     role: v.union(v.literal("user"), v.literal("assistant")),
     content: v.string(),
     timestamp: v.number(),
   }

   // SIMPLEST APPROACH - just use fields inline!
   import { agentMessagesTableFields } from "./schema";

   // For create mutations - pick fields you need:
   mutation({
     args: {
       userId: v.id("users"), // ALWAYS include userId
       content: agentMessagesTableFields.content,
       // Don't include server-generated fields like timestamp
     }
   })

   // For update mutations - wrap with v.optional() inline:
   mutation({
     args: {
       messageId: v.id("agentMessages"),
       content: v.optional(agentMessagesTableFields.content), // Optional!
       role: v.optional(agentMessagesTableFields.role), // Optional!
     }
   })
   ```

2. **Query Pattern with User ID:**
   ```typescript
   export const getUserData = query({
     args: {
       userId: v.id("users"),
     },
     handler: async (ctx, args) => {
       const user = await ctx.db.get(args.userId);
       if (!user) throw new Error("User not found");

       return await ctx.db
         .query("table")
         .withIndex("by_user", (q) => q.eq("userId", args.userId))
         .collect();
     }
   });
   ```

3. **Hook Pattern:**
   ```typescript
   // Custom hooks ALWAYS accept userId parameter
   export const useUserProjects = (userId: Id<"users"> | undefined) => {
     return useQuery(
       api.projects.getUserProjects,
       userId ? { userId } : "skip"
     );
   };

   // Usage in components:
   const convexUser = useCurrentConvexUser();
   const projects = useUserProjects(convexUser?._id);
   ```

### **🚨 Critical Rules**
1. **NEVER use `ctx.auth.getUserIdentity()`** - it will always fail
2. **ALWAYS pass `userId` from frontend** to Convex functions
3. **ALWAYS validate user exists** with `await ctx.db.get(args.userId)`
4. **ALWAYS handle credits** before performing operations
5. **ALWAYS use test mode** for testing without credit charges

### **✅ Benefits of This Architecture**
- Single source of truth for validators
- Perfect reusability across all functions
- No duplication of field definitions
- Automatic consistency between schema and functions
- Seamless credit management integration
- Return raw documents from queries - no transformation needed
- The schema.ts file exports both schema AND reusable field validators

## Naming Conventions
1. **API Integration Functions**: Use descriptive names that include the service name
   - Example: `sendOpenRouterMessage` instead of generic `sendMessage`
   - This makes it clear which external service is being called
2. **Hook Naming**: Custom hooks should start with `use` and be descriptive
   - Example: `useOpenRouterChatStream`, `useAgentChatConvex`

## Development Practices
1. When installing an npm package user sudo npm install <package-name> --force
2. Don't call npm run build unecessarily, you can use type checking commands to figure out any typescript errors.
3. You should never run npm run dev yourself, to test functionality etc, i will test that for you, You should also never open the browser to test it, i will test it manually myself.
4. Readme.MD documentation approach: Basically we will extensively use Readme.MD files across my project to keep track of everything that happens or changes so anyone can come back later and know exactly whats going on in each feature. Bascically there will be a global readme.md file at project root which should contain what the project does on a high level and whenever user starts a task or gives you some instruction read that first and see what the app is about, Then inside every route in my next js app, we will have another Readme.md file which will be specific to that route, for example, app/route/readme.md etc which will have documentation of whats happening inside that feature / route with explanation of its hooks / data flow / functionality etc. When a user asks you to work on a feature you should read that feature's readme.md first and then after you've made a big change or a breakng cahnge in functionality/data flow you should modify that feature's readme.md to document what you did.

---

## 🎯 Conductor Workspace Setup - Complete Guide

### **What is Conductor?**

Conductor is a Mac app that allows developers to run multiple parallel coding workspaces for the same repository. Each workspace is an isolated clone where you can work on different features simultaneously without branch conflicts or context switching. Think of it like having multiple machines, each working on a different task in parallel.

### **Why We Use Conductor**

**Problem Without Conductor:**
- Working on multiple features requires constant branch switching
- Long-running dev servers (Next.js, Convex) must be restarted when switching branches
- Can't test multiple features simultaneously without multiple machine setups
- Context switching between branches breaks development flow

**Solution With Conductor:**
- Each workspace is a separate git clone in `.conductor/<workspace-name>/`
- Each workspace has its own dev servers, dependencies, and environment
- Work on 5 different features in parallel without any conflicts
- Each workspace connects to the SAME Convex deployment (shared database)
- Test multiple features side-by-side in different browser tabs

### **Our Conductor Architecture**

```
/Users/hamza/Desktop/llm-tracker/              # Main repository (origin)
├── .env.local                                  # Main environment file (source of truth)
├── package.json                                # Main dependencies
├── convex/                                     # Convex functions (synced to deployment)
└── .conductor/                                 # Conductor workspaces directory
    ├── cahokia/                                # Workspace 1 (e.g., auth-bypass feature)
    │   ├── .env.local                          # Copy of root .env.local + DEV_AUTH_BYPASS
    │   ├── convex/.env.local                   # Convex-specific env (CONVEX_DEPLOYMENT, API keys)
    │   ├── conductor.json                      # Conductor lifecycle scripts
    │   ├── conductor-setup.sh                  # Setup automation script
    │   ├── node_modules/                       # Separate dependencies per workspace
    │   └── [full repo clone]
    └── another-feature/                        # Workspace 2 (different branch/feature)
        └── [same structure as above]
```

### **Environment Variable Flow**

**Why We Use Root `.env.local` Instead of `.env`:**

The root `.env.local` file contains the **actual Convex deployment URL** that `npx convex dev` writes when you first run it. The `.env` file is often outdated or doesn't contain the deployment info.

**Environment Setup Process:**
1. **Root `.env.local`** (main repo): Contains `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL`, and all API keys
2. **Workspace `.env.local`**: Full copy of root + `NEXT_PUBLIC_DEV_AUTH_BYPASS=true`
3. **Workspace `convex/.env.local`**: Filtered copy with only Convex-related vars (`CONVEX_*`, `DATAFORSEO_*`, `GROQ_*`, `OPENROUTER_*`)

**Why This Approach:**
- ✅ Ensures all workspaces connect to the same Convex deployment (no project selection prompts)
- ✅ All API keys are consistent across workspaces
- ✅ Dev auth bypass only enabled in Conductor workspaces, not in main repo
- ✅ Convex CLI can read its config from `convex/.env.local`

### **The Three Core Files**

#### **1. `conductor.json` - Conductor Lifecycle Scripts**

```json
{
  "scripts": {
    "setup": "./conductor-setup.sh && npx convex dev --once && npx convex run users:ensureDevUser",
    "run": "npm run dev",
    "archive": ""
  }
}
```

**Purpose:** Defines what Conductor should run at each lifecycle stage.

**Script Breakdown:**

- **`setup`**: Runs ONCE when workspace is created
  1. `./conductor-setup.sh` - Copies environment, installs dependencies
  2. `npx convex dev --once` - One-time sync of Convex functions (no persistent server)
  3. `npx convex run users:ensureDevUser` - Creates dev user with Enterprise tier + 200k credits

- **`run`**: Starts the Next.js dev server (user clicks "Run" button in Conductor UI)

- **`archive`**: Cleanup when workspace is deleted (currently empty)

**Why This Design:**
- ✅ `setup` is short-running (3-5 minutes) - installs everything needed
- ✅ `npx convex dev --once` syncs functions without keeping server running
- ✅ Dev user is auto-created, so workspace is ready instantly
- ✅ Long-running `npx convex dev` is started MANUALLY by user in terminal (see logs)

**Why Not Auto-Start `npx convex dev`?**
- Conductor's `setup` script is meant for provisioning, not long-running processes
- Running `npx convex dev &` in background causes issues with process cleanup
- User needs to see Convex logs for debugging (starting manually shows logs in terminal)
- Conductor has separate buttons for different long-running processes ("Run" for Next.js)

#### **2. `conductor-setup.sh` - Environment & Dependency Setup**

**Purpose:** Automates workspace initialization - copies environment files, installs dependencies, validates setup.

**Script Flow:**

```bash
#!/bin/bash
set -e  # Exit immediately if any command fails

# 1. Check prerequisites (Node.js, npm)
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed"
    exit 1
fi

# 2. Copy environment from root .env.local (NOT .env)
if [ -f "../../.env.local" ]; then
    cp ../../.env.local .env.local

    # Add dev auth bypass for Conductor workspaces
    if ! grep -q "NEXT_PUBLIC_DEV_AUTH_BYPASS" .env.local; then
        echo "NEXT_PUBLIC_DEV_AUTH_BYPASS=true" >> .env.local
    fi
fi

# 3. Create Convex-specific environment file
if [ ! -f "convex/.env.local" ]; then
    # Extract only Convex-related variables
    grep -E "CONVEX_|DATAFORSEO_|GROQ_|OPENROUTER_" .env.local > convex/.env.local
fi

# 4. Install npm dependencies
npm install

# 5. Validate TypeScript setup
npm run type-check

# 6. Print next steps for user
echo "1️⃣ Start Convex: npx convex dev"
echo "2️⃣ Create dev user: npx convex run users:ensureDevUser"
echo "3️⃣ Start Next.js: npm run dev"
```

**Why These Steps:**

1. **Prerequisites Check:** Fail fast if Node.js/npm missing (better UX than cryptic errors)
2. **Root `.env.local` Copy:** Ensures workspace has correct Convex deployment URL
3. **Dev Auth Bypass:** Skips Django JWT validation, sets `djangoUserId: "dev-user-bypass"`
4. **Convex Environment:** Separate file so Convex CLI can read API keys for server-side operations
5. **Dependency Install:** Each workspace has its own `node_modules` (isolated)
6. **Type Check:** Validates setup before user starts coding (catches config issues early)

#### **3. Dev User Provisioning - `convex/users.ts:ensureDevUser`**

**Purpose:** Creates a development user in Convex database that bypasses authentication.

**Why We Need This:**

In production, the flow is:
1. User logs in → Django issues JWT token
2. Frontend stores JWT → sends to Convex via HTTP API
3. Convex validates JWT → looks up user by `djangoUserId`
4. User must exist in Convex to see their credits/projects

In development (Conductor workspaces):
1. ❌ No Django backend running (too heavy for parallel workspaces)
2. ❌ No JWT token generation
3. ✅ Frontend bypasses auth with `NEXT_PUBLIC_DEV_AUTH_BYPASS=true`
4. ✅ Sets `djangoUserId: "dev-user-bypass"` in Zustand store
5. ✅ Convex queries for user with this ID
6. ✅ `ensureDevUser` creates/updates this user with Enterprise tier + 200k credits

**Implementation:**

```typescript
export const ensureDevUser = mutation({
  args: {},
  handler: async (ctx) => {
    const DEV_DJANGO_ID = "dev-user-bypass";
    const DEV_EMAIL = "hassanhamza930@gmail.com";

    // Check if dev user already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_django_user_id", (q) => q.eq("djangoUserId", DEV_DJANGO_ID))
      .first();

    if (existingUser) {
      // User exists, just ensure they have credits and enterprise tier
      await ctx.db.patch(existingUser._id, {
        subscriptionTier: "Enterprise",
        subscriptionInterval: "annual",
        subscriptionStatus: "active",
        currentCycleCreditsAvailable: 200000, // 200k credits
        updatedAt: Date.now(),
      });
      return existingUser._id;
    }

    // Create new dev user with enterprise tier
    const now = Date.now();
    const userId = await ctx.db.insert("users", {
      djangoUserId: DEV_DJANGO_ID,
      email: DEV_EMAIL,
      subscriptionTier: "Enterprise",
      subscriptionInterval: "annual",
      subscriptionStatus: "active",
      currentCycleCreditsAvailable: 200000,
      currentCycleCreditsConsumed: 0,
      lifetimeCreditsUsed: 0,
      createdAt: now,
      updatedAt: now,
    });
    return userId;
  },
});
```

**Why Enterprise Tier:**
- ✅ Unlimited access to all features during development
- ✅ 200k credits is enough for extensive testing
- ✅ Matches production enterprise users (better testing parity)

**Why Idempotent (Safe to Run Multiple Times):**
- ✅ Checks if user exists before creating
- ✅ If exists, just updates credits/tier (ensures correct values)
- ✅ Can be run in multiple workspaces without conflicts

### **Dev Authentication Bypass Flow**

**Production Authentication:**
```typescript
// app/contexts/AuthContext.tsx (Production Mode)
useEffect(() => {
  const verifyToken = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      setIsAuthenticated(false);
      return;
    }

    // Verify JWT with Django backend
    const response = await fetch('http://localhost:8000/api/verify-token/', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (response.ok) {
      const { django_user_id } = await response.json();
      setDjangoUserId(django_user_id);
      setIsAuthenticated(true);
    }
  };
  verifyToken();
}, []);
```

**Development Authentication (Conductor Workspaces):**
```typescript
// app/contexts/AuthContext.tsx (Dev Mode)
const DEV_BYPASS = process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === 'true';

useEffect(() => {
  const verifyToken = async () => {
    // Development auth bypass - skip Django validation
    if (DEV_BYPASS) {
      setDjangoUserId('dev-user-bypass');
      setIsAuthenticated(true);
      setIsLoading(false);
      return;
    }

    // ... production code ...
  };
  verifyToken();
}, []);
```

**Frontend Hook Usage:**
```typescript
// app/hooks/useCurrentConvexUser.ts
export const useCurrentConvexUser = () => {
  const { djangoUserId } = useDjangoUserId(); // "dev-user-bypass" in dev mode

  const convexUser = useQuery(
    api.users.getUserByDjangoId,
    djangoUserId ? { djangoUserId } : "skip"
  );

  return convexUser; // Returns dev user doc with Enterprise tier + 200k credits
};
```

### **Convex Deployment Strategy**

**One Deployment, Many Workspaces:**

All Conductor workspaces connect to the **same Convex deployment** (shared database):

```
Root Convex Deployment: https://your-project.convex.cloud
├── Connected: Main repo workspace
├── Connected: Workspace 1 (cahokia - auth bypass feature)
├── Connected: Workspace 2 (another-feature branch)
└── Connected: Workspace 3 (testing PR)
```

**Why Single Deployment:**
- ✅ All workspaces share the same data (can test cross-feature interactions)
- ✅ No need to seed data per workspace
- ✅ Convex Dev Mode syncs functions from whichever workspace is active
- ✅ Cost-effective (one deployment instead of N workspaces)

**How Functions Are Synced:**

When you run `npx convex dev` in ANY workspace:
1. Convex CLI watches the `convex/` directory
2. On file change → compiles TypeScript → pushes to deployment
3. **All other workspaces immediately see the updated functions**
4. Only ONE workspace should run `npx convex dev` at a time (avoid conflicts)

**Data Isolation Strategy:**

Since all workspaces share the same database, we use the `dev-user-bypass` pattern:
- ✅ Dev users have `djangoUserId: "dev-user-bypass"`
- ✅ Real users have `djangoUserId: "123"` (Django user ID)
- ✅ Queries filter by `userId` so dev users only see their own data
- ✅ No risk of dev operations affecting production users

### **Common Workflows**

#### **Starting a New Workspace**

```bash
# 1. Create workspace in Conductor UI (select branch/feature)
# 2. Conductor automatically runs the setup script:
#    - Copies .env.local
#    - Installs dependencies
#    - Syncs Convex functions
#    - Creates dev user

# 3. Start Convex backend (in workspace terminal)
npx convex dev

# 4. Start Next.js dev server (click "Run" in Conductor UI)
# OR manually: npm run dev
```

#### **Switching Between Workspaces**

```bash
# Scenario: Working on workspace A, need to check workspace B

# Workspace A terminal:
# 1. Stop npx convex dev (Ctrl+C)

# Workspace B terminal:
# 2. Start Convex in new workspace
npx convex dev

# 3. Next.js dev server for both workspaces can run simultaneously
#    - Workspace A: http://localhost:3000
#    - Workspace B: http://localhost:3001 (auto port increment)
```

#### **Debugging Workspace Issues**

**Issue: "Account Not Found" or "Free Plan" displayed**

**Cause:** Dev user not created or wrong `djangoUserId`

**Fix:**
```bash
# 1. Check dev user exists
npx convex run users:ensureDevUser

# 2. Check .env.local has bypass enabled
grep "NEXT_PUBLIC_DEV_AUTH_BYPASS" .env.local
# Should output: NEXT_PUBLIC_DEV_AUTH_BYPASS=true

# 3. Restart Next.js dev server
# Stop npm run dev and start again
```

**Issue: Convex prompts for project selection**

**Cause:** `CONVEX_DEPLOYMENT` not in environment files

**Fix:**
```bash
# 1. Check root .env.local has deployment URL
grep "CONVEX_DEPLOYMENT" ../../.env.local

# 2. Re-run setup to copy environment
./conductor-setup.sh

# 3. Verify convex/.env.local was created
cat convex/.env.local | grep CONVEX_DEPLOYMENT
```

**Issue: TypeScript errors about missing types**

**Cause:** Dependencies not installed or Convex types not generated

**Fix:**
```bash
# 1. Ensure dependencies are installed
npm install

# 2. Run Convex dev to generate types
npx convex dev

# 3. Run type check
npm run type-check
```

### **Best Practices**

1. **Always run `npx convex dev` before starting Next.js dev server**
   - Convex generates TypeScript types that Next.js needs
   - Without it, you'll get type errors

2. **Only run `npx convex dev` in ONE workspace at a time**
   - Running in multiple workspaces simultaneously causes function sync conflicts
   - Last workspace to push wins (can overwrite others' changes)

3. **Use `npx convex dev --once` for quick testing**
   - Syncs functions without watching for changes
   - Useful when you just need to run a mutation/query

4. **Always run `ensureDevUser` after setup**
   - Without it, you'll appear as "Free" tier with 0 credits
   - It's idempotent, safe to run multiple times

5. **Keep root `.env.local` up to date**
   - All workspaces copy from this file
   - If you add new env vars, update root and re-run setup in workspaces

### **Architecture Decisions & Rationale**

#### **Why Not Auto-Start Convex Dev in Setup Script?**

**Attempted Approach:**
```bash
# conductor-setup.sh (DOESN'T WORK)
npx convex dev > /tmp/convex-dev.log 2>&1 &
```

**Problems:**
1. ❌ Setup script should be short-running (Conductor design principle)
2. ❌ Background processes aren't cleaned up properly when workspace archived
3. ❌ Can't see Convex logs (needed for debugging)
4. ❌ No way to know when Convex is ready before running `ensureDevUser`

**Solution:**
- Use `npx convex dev --once` in setup (syncs without persistent server)
- User manually starts `npx convex dev` when they start working
- Clear instructions printed at end of setup script

#### **Why Copy Root `.env.local` Instead of `.env`?**

**Root `.env` file:**
- Often committed to git (template file)
- May not have actual Convex deployment URL
- May be outdated

**Root `.env.local` file:**
- Gitignored (contains secrets)
- Created by `npx convex dev` on first run
- Contains actual `CONVEX_DEPLOYMENT` URL
- Always up-to-date with latest deployment

#### **Why Separate `convex/.env.local` File?**

**Problem:**
Convex CLI needs certain env vars (API keys) for server-side operations, but shouldn't have all frontend env vars.

**Solution:**
- Workspace `.env.local`: Full copy of root (for Next.js)
- Workspace `convex/.env.local`: Filtered copy (only `CONVEX_*`, `DATAFORSEO_*`, etc.)
- Convex CLI reads from `convex/.env.local` automatically

#### **Why Title Case Tier Names ("Enterprise" not "ENTERPRISE")?**

**Historical Context:**
- V1 system used Django enum values: `PlanChoices.ENTERPRISE = "ENTERPRISE"`
- V2 system uses centralized config display names: `"Enterprise"` (title case)

**Current System:**
- Django webhooks send: `subscriptionTier: "Enterprise"` (from V2 config)
- Convex stores: `subscriptionTier: "Enterprise"` (title case)
- Frontend displays: Compares `"Enterprise" === "Enterprise"` ✅

**Consistency Rule:**
- ✅ ALWAYS use title case in Convex: `"Enterprise"`, `"Starter"`, `"Growth"`, `"Scale"`
- ✅ Django enums are legacy, only used for internal billing logic
- ✅ All user-facing tier names are title case

### **Troubleshooting Guide**

| Symptom | Cause | Solution |
|---------|-------|----------|
| "Account Not Found" | Dev user not created | Run `npx convex run users:ensureDevUser` |
| "Free Plan" / 0 credits | Dev user not created or wrong tier | Run `ensureDevUser`, check it created user with Enterprise tier |
| Convex project selection prompt | Missing `CONVEX_DEPLOYMENT` | Re-run `./conductor-setup.sh` to copy from root `.env.local` |
| TypeScript errors | Convex types not generated | Run `npx convex dev` to generate types |
| "No CONVEX_DEPLOYMENT set" | Ran `npx convex run` before `npx convex dev` | Start `npx convex dev` first, then run mutations |
| Tier name mismatch | Old all-caps tier in DB | Wait for next subscription update OR run migration script |
| Port already in use (3000) | Another workspace using same port | Next.js will auto-increment (3001, 3002, etc.) |

### **Summary: Why This Setup Works**

**Parallel Development:**
- ✅ Multiple feature branches can be tested simultaneously
- ✅ No branch switching or dev server restarts needed
- ✅ Each workspace is fully isolated (dependencies, env, code)

**Shared Database:**
- ✅ All workspaces connect to same Convex deployment
- ✅ Test cross-feature interactions easily
- ✅ No data seeding needed per workspace

**Dev User Pattern:**
- ✅ No Django backend needed in workspaces
- ✅ Instant authentication bypass
- ✅ Full Enterprise tier access for testing

**Automated Setup:**
- ✅ One command creates fully configured workspace
- ✅ Environment auto-copied from root
- ✅ Dev user auto-provisioned
- ✅ Type safety validated before coding starts

**Developer Experience:**
- ✅ Clear instructions printed after setup
- ✅ Manual control over long-running processes
- ✅ Visible logs for debugging
- ✅ Idempotent operations (safe to re-run)

---

## 🔄 Git Workflow in Conductor Workspaces

### **Understanding the Workspace Structure**

**Critical Concept:** Each Conductor workspace is a **separate git clone** of your repository, not a reference to the original. This means:

```
/Users/hamza/Desktop/llm-tracker/              # ORIGINAL REPO (Root)
├── .git/                                       # Root git repository
├── .env.local                                  # Root environment
├── convex/                                     # Root Convex functions
└── .conductor/                                 # Conductor workspaces
    └── cahokia/                                # SEPARATE GIT CLONE
        ├── .git/                               # Separate git repository!
        ├── .env.local                          # Workspace environment
        └── convex/                             # Workspace Convex functions
```

**This workspace structure means:**
- ✅ Each workspace has its own `.git/` directory
- ✅ You can be on different branches in each workspace
- ✅ Changes in workspace DON'T affect root repo automatically
- ✅ You must explicitly push/merge changes to share them
- ❌ Changes in root repo DON'T automatically sync to workspaces

### **Accessing Original Codebase from Workspace**

When you're inside a Conductor workspace at:
```
/Users/hamza/Desktop/llm-tracker/.conductor/cahokia/
```

**To reference the ORIGINAL root repository:**
```bash
# Current workspace path (where you are)
pwd
# Output: /Users/hamza/Desktop/llm-tracker/.conductor/cahokia

# Root repository is TWO levels up
cd ../..
pwd
# Output: /Users/hamza/Desktop/llm-tracker

# Or use absolute path
cd /Users/hamza/Desktop/llm-tracker
```

**Common scenarios:**

1. **Check original .env.local:**
   ```bash
   # From workspace
   cat ../../.env.local

   # Or absolute path
   cat /Users/hamza/Desktop/llm-tracker/.env.local
   ```

2. **Compare workspace branch with root:**
   ```bash
   # Check current workspace branch
   git branch

   # Check root repo branch
   cd ../.. && git branch && cd -
   ```

3. **Copy file from root to workspace:**
   ```bash
   # Copy updated config from root
   cp ../../package.json package.json
   ```

### **Git Workflow: Making Changes and Merging**

#### **Scenario 1: Making Changes in Workspace → Pushing to Remote**

```bash
# 1. Check your current branch
git branch
# * hassanhamza930/auth-bypass-review

# 2. Make your changes (files are edited in workspace)
# ... edit code ...

# 3. Check status
git status

# 4. Stage changes
git add .

# 5. Commit
git commit -m "Fix: Update subscription tier names to title case

- Changed ensureDevUser to use Enterprise (title case)
- Updated credit amounts to match V2 config

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>"

# 6. Push to remote
git push origin hassanhamza930/auth-bypass-review
```

**Why this works:**
- ✅ Workspace has its own `.git/` directory
- ✅ Git doesn't know it's in a Conductor workspace
- ✅ Push goes directly to GitHub/remote
- ✅ Other workspaces (including root) can pull these changes

#### **Scenario 2: Creating a Pull Request from Workspace**

```bash
# 1. Ensure all changes are committed and pushed
git status  # Should be clean
git push origin your-branch-name

# 2. Create PR using GitHub CLI
gh pr create --title "Your PR Title" --body "PR description

🤖 Generated with [Claude Code](https://claude.com/claude-code)"

# 3. Merge PR (after review)
gh pr merge <PR_NUMBER> --squash --delete-branch
```

**Important:** When merging PR to `main`, the changes go to the **remote main branch**, not your local root repository!

#### **Scenario 3: Syncing Root Repo with Merged Changes**

After merging a PR from workspace, the root repository is **NOT automatically updated**. You must update it manually:

```bash
# Option 1: Update from workspace
cd ../..  # Go to root repo
git checkout main
git pull origin main
cd .conductor/cahokia  # Go back to workspace

# Option 2: Update from another workspace
# (Each workspace needs to pull separately)
git checkout main
git pull origin main
```

**Why this is necessary:**
- Conductor workspaces are **independent git clones**
- Merging PR updates **remote main** on GitHub
- Local repositories (root + workspaces) must manually pull

#### **Scenario 4: Handling Merge Conflicts in Workspace**

```bash
# You're in workspace, trying to merge to main
git checkout main
git pull origin main  # Update local main

git checkout your-feature-branch
git merge main

# CONFLICT! Git shows conflicts
# Output: CONFLICT (content): Merge conflict in conductor.json

# 1. Read the conflicted file
cat conductor.json
# Shows:
# <<<<<<< HEAD
# Your changes
# =======
# Main branch changes
# >>>>>>> origin/main

# 2. Fix conflicts (edit file to resolve)
# Remove conflict markers, keep correct code

# 3. Stage resolved files
git add conductor.json

# 4. Complete merge
git commit -m "Resolve merge conflict: remove run-convex script"

# 5. Push resolved branch
git push origin your-feature-branch
```

**Common conflict causes in Conductor:**
- `conductor.json` - Different workspace scripts
- `package.json` - Different dependencies installed
- `.env.local` - Different env vars (this is OK, don't commit!)

#### **Scenario 5: Working on Multiple Features in Parallel**

```bash
# Workspace 1: Feature A
cd /Users/hamza/Desktop/llm-tracker/.conductor/workspace-a
git checkout feature-a
# ... work on feature A, commit, push ...

# Workspace 2: Feature B (DIFFERENT feature)
cd /Users/hamza/Desktop/llm-tracker/.conductor/workspace-b
git checkout feature-b
# ... work on feature B, commit, push ...

# Both workspaces push to different remote branches
# Both can create separate PRs
# Both can be merged independently
```

**This is the POWER of Conductor:**
- ✅ Work on 2+ features simultaneously
- ✅ No branch switching in a single repo
- ✅ No restarting dev servers
- ✅ Test both features side-by-side

### **Important Git Limitations in Conductor**

#### **1. Cannot Checkout Main in Workspace (If Root is on Main)**

```bash
# In workspace, try to checkout main
git checkout main

# ERROR!
# fatal: 'main' is already checked out at '/Users/hamza/Desktop/llm-tracker'
```

**Why this happens:**
- Git prevents multiple working trees from checking out the same branch
- Root repo has `main` checked out
- Workspace (which is a clone) cannot checkout `main` simultaneously

**Solution:**
```bash
# Option 1: Checkout main in root first
cd ../..  # Go to root
git checkout some-other-branch  # Switch away from main

cd .conductor/cahokia  # Back to workspace
git checkout main  # Now it works!

# Option 2: Always work on feature branches in workspaces
git checkout -b feature-name  # Create feature branch
# This avoids the conflict entirely
```

**Best Practice:**
- ✅ Root repo stays on `main` (for reference)
- ✅ Workspaces always use feature branches
- ✅ Never checkout `main` in workspace (avoid errors)

#### **2. Root Changes Don't Auto-Sync to Workspaces**

```bash
# Someone merges PR to main on GitHub
# Root repo is NOT updated automatically
# Workspace is NOT updated automatically

# You must manually update:
cd /Users/hamza/Desktop/llm-tracker  # Root
git pull origin main

cd .conductor/cahokia  # Workspace
git pull origin main  # If on main
# OR
git fetch origin  # Update remote tracking branches
git merge origin/main  # Merge into current branch
```

#### **3. Workspace Changes Don't Affect Root**

```bash
# In workspace, you edit and commit files
git add .
git commit -m "Update feature"

# Root repo is UNAFFECTED
cd ../..
git status  # Shows "nothing to commit" (root is unchanged)

# Only after pushing and pulling will root see changes
git pull origin your-branch-name
```

### **Git Best Practices for Conductor Workspaces**

#### **1. Branch Naming Convention**

```bash
# Use descriptive branch names with your username
git checkout -b hassanhamza930/feature-description

# Examples:
# hassanhamza930/auth-bypass-review
# hassanhamza930/billing-tier-fix
# hassanhamza930/add-reddit-automation
```

**Why:**
- ✅ Avoids conflicts with other developers
- ✅ Easy to identify who owns the branch
- ✅ Matches GitHub username conventions

#### **2. Commit Message Format**

```bash
git commit -m "Type: Brief description (50 chars)

- Detailed change 1
- Detailed change 2
- Detailed change 3

Why this change was necessary (optional).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

**Types:**
- `Fix:` - Bug fixes
- `Feat:` - New features
- `Refactor:` - Code refactoring
- `Docs:` - Documentation changes
- `Style:` - Formatting, no code change
- `Test:` - Adding tests
- `Chore:` - Maintenance tasks

#### **3. Keeping Workspace Updated**

```bash
# Daily routine: Update workspace from remote main
git fetch origin  # Download latest remote changes
git status  # Check current state

# If on feature branch, merge latest main
git merge origin/main

# Or rebase (cleaner history)
git rebase origin/main
```

**Why:**
- ✅ Avoid large merge conflicts later
- ✅ Test your feature with latest main code
- ✅ Catch integration issues early

#### **4. Cleaning Up After Merge**

```bash
# After PR is merged to main:

# 1. Switch to main branch
git checkout main

# 2. Pull latest (includes your merged PR)
git pull origin main

# 3. Delete local feature branch
git branch -d hassanhamza930/feature-name

# 4. Remote branch is already deleted (via --delete-branch flag)
# But if it wasn't:
git push origin --delete hassanhamza930/feature-name
```

### **Common Git Commands for Conductor Workspaces**

```bash
# Check which workspace you're in
pwd
# /Users/hamza/Desktop/llm-tracker/.conductor/cahokia

# Check current branch
git branch
# * hassanhamza930/auth-bypass-review

# View remote URL (should be same as root)
git remote -v
# origin  https://github.com/your-username/llm-tracker.git (fetch)
# origin  https://github.com/your-username/llm-tracker.git (push)

# Check difference between workspace and root
git diff main  # Compare current branch to main

# View commit history
git log --oneline -10  # Last 10 commits

# Check what would be pushed
git log origin/main..HEAD  # Commits not yet pushed

# Undo last commit (keep changes)
git reset --soft HEAD~1

# Discard all local changes (DANGEROUS!)
git reset --hard origin/your-branch-name

# Stash changes temporarily
git stash  # Save changes
git stash pop  # Restore changes

# View all branches (local + remote)
git branch -a
```

### **Troubleshooting Git Issues in Conductor**

#### **Issue: "fatal: 'main' is already checked out"**

```bash
# Symptom
git checkout main
# fatal: 'main' is already checked out at '/Users/hamza/Desktop/llm-tracker'

# Solution: Work on feature branches in workspaces
git checkout -b feature-name
```

#### **Issue: "Your branch is ahead of 'origin/main' by N commits"**

```bash
# You have local commits not pushed to remote
git log origin/main..HEAD  # View unpushed commits

# Push them
git push origin your-branch-name
```

#### **Issue: "Your branch is behind 'origin/main' by N commits"**

```bash
# Remote has changes you don't have locally
git pull origin main  # If on main branch

# Or
git fetch origin
git merge origin/main  # If on feature branch
```

#### **Issue: "merge conflict in package.json"**

```bash
# Happens when workspace and main both modified dependencies

# Option 1: Accept main's version
git checkout --theirs package.json
npm install  # Reinstall dependencies

# Option 2: Accept your version
git checkout --ours package.json

# Option 3: Manually resolve
# Edit package.json, remove conflict markers
git add package.json
git commit
```

#### **Issue: "Push rejected, remote contains work that you do not have"**

```bash
# Someone else pushed to your branch

# Solution: Pull first, then push
git pull origin your-branch-name
# Resolve any conflicts
git push origin your-branch-name
```

### **Git Workflow Summary**

**Starting New Feature:**
```bash
cd /Users/hamza/Desktop/llm-tracker/.conductor/workspace-name
git checkout -b username/feature-name
# ... make changes ...
git add .
git commit -m "Feat: Add feature"
git push origin username/feature-name
gh pr create --title "Add feature"
```

**Merging to Main:**
```bash
gh pr merge <PR_NUMBER> --squash --delete-branch

# Update root repo
cd ../..
git checkout main
git pull origin main

# Update workspace (if needed)
cd .conductor/workspace-name
git checkout main  # Only if root is NOT on main
git pull origin main
```

**Syncing Multiple Workspaces:**
```bash
# After PR merged, update all workspaces
cd /Users/hamza/Desktop/llm-tracker

# Update root
git checkout main
git pull origin main

# Update workspace 1
cd .conductor/workspace-1
git checkout main && git pull origin main

# Update workspace 2
cd ../workspace-2
git checkout main && git pull origin main
```

### **Key Takeaways**

1. **Conductor workspaces are independent git clones** - changes don't automatically sync
2. **Root repo path from workspace:** `../..` or `/Users/hamza/Desktop/llm-tracker`
3. **Always use feature branches in workspaces** - avoid checking out `main`
4. **Push changes to remote, not to root** - PRs merge to remote main
5. **Manually pull in root and other workspaces** - after PR merges
6. **Each workspace can be on a different branch** - this is the benefit!
7. **Git commands work normally** - workspace `.git/` is a full repository
