# Convex Database Layer - airank.so

This folder contains all Convex backend functions, schema definitions, and database operations for airank.so.

## 🎯 Key Innovation: Reusable Field Validators Pattern

We use **exported table field definitions from schema.ts** to achieve:
- **Single source of truth** for both schema AND validators
- **Zero duplication** of field definitions
- **Perfect type safety** with automatic inference
- **Reusable validators** across all mutations and queries

### The Pattern:

```typescript
// schema.ts - Define once, use everywhere!
export const usersTableFields = {
  email: v.string()
}

// Use in schema
defineTable(usersTableFields)

// Reuse in any mutation/query
import { usersTableFields } from "./schema";
mutation({
  args: {
    email: usersTableFields.email,  // Reuse!
  }
})
```

## 📁 File Structure

```
convex/
├── schema.ts           # Database schema + EXPORTED field validators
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
- Stores user accounts for SEO agencies
- Indexed by email for quick lookups

## 🔧 Functions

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

## 🔐 Security & Data Flow

### Authentication Flow
1. User enters email in authentication form
2. Frontend generates OTP locally
3. `sendOtp` action sends email via Resend API
4. User enters OTP for verification
5. Frontend verifies OTP locally
6. `findOrCreateUser` mutation creates/finds user
7. User ID stored for session management

### Data Isolation
- All queries filtered by `userId`
- Users can only access their own data
- No cross-user data leakage
- Foreign key constraints ensure data integrity

## 🚀 Future Extensions

As airank.so grows, this schema will expand to include:
- **Clients** table for agency client management
- **Brands** table for client brands being tracked
- **Rankings** table for AI search ranking data
- **Keywords** table for tracked search terms
- **Reports** table for generated ranking reports

Each new table will follow the same exported field validators pattern for consistency and maintainability.