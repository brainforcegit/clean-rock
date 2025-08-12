# Convex Database Layer

This folder contains all Convex backend functions, schema definitions, and database operations for crude.space.

## 🎯 Key Innovation: Reusable Field Validators Pattern

We discovered that by **exporting table field definitions from schema.ts**, we can achieve:
- **Single source of truth** for both schema AND validators
- **Zero duplication** of field definitions
- **Perfect type safety** with automatic inference
- **Reusable validators** across all mutations and queries

### The Pattern:

```typescript
// schema.ts - Define once, use everywhere!
export const agentMessagesTableFields = {
  userId: v.id("users"),
  role: v.union(v.literal("user"), v.literal("assistant")),
  content: v.string(),
  timestamp: v.number(),
}

// Use in schema
defineTable(agentMessagesTableFields)

// Reuse in any mutation/query
import { agentMessagesTableFields } from "./schema";
mutation({
  args: {
    userId: agentMessagesTableFields.userId,  // Reuse!
    content: agentMessagesTableFields.content, // Reuse!
  }
})
```

## 📁 File Structure

```
convex/
├── schema.ts           # Database schema + EXPORTED field validators
├── agentMessages.ts    # Agent chat message operations
├── auth.ts             # Authentication (OTP via email)
├── users.ts            # User management
└── _generated/         # Auto-generated Convex types (DO NOT EDIT)
```

## 🗄️ Database Schema

### Users Table
```typescript
export const usersTableFields = {
  email: v.string()
}
```
- Stores user accounts
- Indexed by email for quick lookups

### Agent Messages Table
```typescript
export const agentMessagesTableFields = {
  userId: v.id("users"),        // Foreign key to users
  role: v.union(v.literal("user"), v.literal("assistant")),
  content: v.string(),
  timestamp: v.number(),
}
```
- Stores chat history for agent window
- Indexed by `userId` and `timestamp` for efficient queries
- Each message linked to a specific user

## 🚀 Optimization Strategies

### 1. Direct ID Updates (No Queries!)
Instead of querying for messages to update:
```typescript
// ❌ OLD - Expensive query every time
const lastMessage = await ctx.db.query("agentMessages")
  .withIndex("by_user_timestamp", q => q.eq("userId", userId))
  .order("desc").first();

// ✅ NEW - Direct ID lookup
const message = await ctx.db.get(messageId);
```

### 2. Return IDs from Mutations
```typescript
// addMessage returns the message ID
const messageId = await addMessageMutation({ ... });

// Use ID for efficient updates during streaming
await updateLastMessageMutation({ 
  messageId,  // Direct reference!
  content: chunk 
});
```

### 3. Inline Field Definitions
```typescript
// For required fields - use directly
args: {
  userId: agentMessagesTableFields.userId,
  content: agentMessagesTableFields.content,
}

// For optional fields - wrap inline
args: {
  content: v.optional(agentMessagesTableFields.content),
  role: v.optional(agentMessagesTableFields.role),
}
```

## 🔧 Functions

### agentMessages.ts

| Function | Purpose | Args | Returns |
|----------|---------|------|---------|
| `getMessages` | Fetch user's message history | `userId` | Array of messages |
| `addMessage` | Create new message | `userId, role, content` | Message ID |
| `updateLastMessage` | Stream update (optimized) | `messageId, content` | Message ID |
| `updateMessage` | Generic partial update | `messageId, content?, role?` | Message ID |
| `clearMessages` | Delete all user messages | `userId` | Deleted count |
| `getRecentMessages` | Get last N messages | `userId, limit?` | Array of messages |

### auth.ts

| Function | Purpose | Args | Returns |
|----------|---------|------|---------|
| `sendOtp` | Send OTP email via Resend | `email, otpCode` | Success status |
| `findOrCreateUser` | Get or create user | `email` | User ID |

### users.ts

| Function | Purpose | Args | Returns |
|----------|---------|------|---------|
| `findByEmail` | Find user by email | `email` | User or null |
| `getUserById` | Get user by ID | `userId` | User or null |

## 💡 Best Practices

### 1. Export Field Validators
Always export table field definitions for reuse:
```typescript
export const tableNameFields = {
  field1: v.string(),
  field2: v.number(),
}
```

### 2. Use Raw Documents
Return raw documents from queries - no transformation needed:
```typescript
return await ctx.db.query("table").collect(); // That's it!
```

### 3. Type Safety Without Custom Types
- Let Convex infer all types from schema
- Use `Doc<"tableName">` only when needed
- No custom interfaces for Convex data

### 4. Efficient Updates
- Return IDs from create mutations
- Use IDs for subsequent updates
- Avoid queries when you have an ID

### 5. Partial Updates Pattern
```typescript
// Create reusable partial update functions
args: {
  id: v.id("tableName"),
  field1: v.optional(tableFields.field1),
  field2: v.optional(tableFields.field2),
}
```

## 🔐 Security & Data Flow

### Authentication Flow
1. User enters email in LoadingScreen
2. Frontend generates OTP locally
3. `sendOtp` action sends email via Resend API
4. User enters OTP for verification
5. Frontend verifies OTP locally
6. `findOrCreateUser` mutation creates/finds user
7. User ID stored in localStorage

### Data Isolation
- All queries filtered by `userId`
- Users can only access their own data
- No cross-user data leakage
- Foreign key constraints ensure data integrity

## 🎓 Learning & Insights

### The Journey to Perfect Type Safety

1. **Started with**: Manual type definitions and custom interfaces
2. **Discovered**: Convex provides automatic type inference
3. **Optimized**: Export validators from schema for reuse
4. **Result**: Zero duplication, perfect type safety, single source of truth

### Key Realization
By exporting field validators from `schema.ts`, we created a pattern that:
- Eliminates all duplicate type definitions
- Ensures schema and functions stay in sync
- Provides full IDE autocomplete
- Makes the codebase incredibly maintainable

### Performance Wins
- **Direct ID lookups** instead of queries (O(1) vs O(log n))
- **Streaming updates** using message IDs
- **Indexed queries** for user data isolation
- **Raw document returns** (no transformation overhead)

This pattern should be the standard for all Convex projects!