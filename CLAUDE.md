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

