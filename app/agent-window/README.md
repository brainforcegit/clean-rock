# Agent Window

AI-powered chat interface for complex tasks and problem-solving.

## Features
- Real-time streaming responses from OpenRouter API
- Persistent message history linked to user accounts via Convex DB
- Terminal-style UI with markdown support
- User authentication required
- Full type safety via Convex's automatic type inference

## Data Flow

### Authentication
- Uses localStorage `uid` to identify authenticated users
- Messages are linked to user accounts in Convex DB
- Each user has isolated conversation history

### Message Persistence
- All messages stored in Convex `agentMessages` table
- Messages linked to user via `userId` field (foreign key to users table)
- Automatic sync across sessions and devices
- Messages persist even after browser refresh
- Indexed by `userId` and `timestamp` for efficient queries

### Components
- `AgentTerminalChat.tsx` - Main UI component
- `useAgentChatConvex.ts` - Hook managing Convex integration and chat logic

### Convex Functions (convex/agentMessages.ts)
- `getMessages` - Fetch user's message history (ordered by timestamp)
- `addMessage` - Add new message to DB (returns message ID)
- `updateLastMessage` - Stream update assistant responses using message ID (optimized - no query needed!)
- `updateMessage` - Generic update with optional fields
- `clearMessages` - Clear user's message history
- `getRecentMessages` - Optional pagination support

### Type Safety - The Ultimate Pattern!
Pure Convex approach with exported field definitions:
- **Table field validators are exported from schema.ts**
- **Reuse validators across all queries and mutations**
- **Single source of truth for both schema AND validators**
- Raw Convex documents passed directly from DB to UI
- Zero custom interfaces or type duplication

Example of the pattern:
```typescript
// schema.ts
export const agentMessagesTableFields = {
  userId: v.id("users"),
  role: v.union(v.literal("user"), v.literal("assistant")),
  content: v.string(),
  timestamp: v.number(),
}

// agentMessages.ts
import { agentMessagesTableFields } from "./schema";
mutation({
  args: {
    userId: agentMessagesTableFields.userId,  // Reuse!
    content: agentMessagesTableFields.content, // Reuse!
  }
})
```

### Commands
- `/clear` - Clears all messages for the current user

## Database Schema
```typescript
agentMessages: defineTable({
  userId: v.id("users"),        // Foreign key to users table
  role: v.union(v.literal("user"), v.literal("assistant")),
  content: v.string(),
  timestamp: v.number(),
})
.index("by_user", ["userId"])
.index("by_user_timestamp", ["userId", "timestamp"])
```

## Why Separate Table Design?
- **Efficient streaming updates** - Can update individual messages without rewriting arrays
- **No document size limits** - Users can have unlimited conversation history
- **Better performance** - Indexed queries are fast and scalable
- **Supports pagination** - Can load messages in chunks

## Dependencies
- Convex for database and real-time sync
- OpenRouter for AI responses
- User authentication via OTP system