
## VERY VERY IMPORTANT

### 🚫 NEVER MODIFY CONVEX SCHEMA
**UNDER NO CIRCUMSTANCES should you ever modify the convex/schema.ts file**. The schema is the immutable foundation of the application. If you encounter limitations or need functionality that seems to require schema changes:
1. First, work with the existing data structure - mould the application to fit the schema
2. Find creative workarounds using the current schema
3. If absolutely no workaround exists, inform the user about the limitation but DO NOT modify the schema yourself
4. The schema is sacred - all functionality must be built around it, not the other way around


## 🧱 Code Structure & Modularity
We are using Next.js (w/ app router) so we will use Next.js best practices.

1. **UI Component System**: Use shadcn/ui for ALL UI components. shadcn/ui has been implemented and configured in this project. Always use shadcn/ui components for buttons, forms, dialogs, cards, etc. For customizations, use Tailwind CSS classes - never use JSX styling.

2. **Design System & Theming Rules**: 
   - **NEVER override shadcn/ui components with custom Tailwind CSS classes** (e.g., avoid `className="bg-gray-800 border-gray-700 text-white"`)
   - **ALWAYS use centralized design system tokens** like `bg-primary`, `text-muted-foreground`, `border-border`
   - **Edit shadcn/ui theme in globals.css** by modifying CSS variables in `:root` and `.dark` selectors
   - **Use semantic color tokens**: `primary`, `secondary`, `muted`, `accent`, `foreground`, `background`, `border`, `input`, `ring`
   - **Example of CORRECT approach**:
     ```typescript
     // ❌ BAD - Custom overrides
     <Button className="bg-[#fb6f92] text-white hover:bg-[#e55d85]">
     
     // ✅ GOOD - Design system tokens
     <Button className="w-full h-9 text-sm font-light">
     ```
   - **Theming changes should be made in globals.css**:
     ```css
     :root {
       --primary: 330 81% 70%; /* #fb6f92 */
       --accent: 330 81% 70%;
     }
     ```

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


## Convex Best Practices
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
       userId: agentMessagesTableFields.userId,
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
2. This gives you:
   - Single source of truth for validators
   - Perfect reusability across all functions
   - No duplication of field definitions
   - Automatic consistency between schema and functions
3. Return raw documents from queries - no transformation needed
4. The schema.ts file exports both schema AND reusable field validators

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