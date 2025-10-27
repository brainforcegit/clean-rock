# Error Message Guidelines

## Principles
1. **User-Facing**: Explain WHAT went wrong and WHAT the user can do
2. **Specific**: Give context (e.g., which resource, how many credits needed)
3. **Actionable**: Tell user next steps when possible
4. **Consistent**: Use similar language for similar errors

## Error Categories & Patterns

### 1. Credit Errors ✅ (Already Good)
**Pattern**: `Insufficient credits: X needed, Y available`

Examples:
```typescript
// ✅ GOOD - Specific and actionable
throw new Error(`Insufficient credits: ${needed} needed, ${available} available`);

// ✅ GOOD - Context about what operation
throw new Error(`Insufficient credits for Reddit scan: ${cost} credits needed, ${user.currentCycleCreditsAvailable} available`);
```

### 2. Authentication Errors ⚠️ (Needs Improvement)

**Current (Bad)**:
```typescript
throw new Error("User not found");
throw new Error("Unauthorized");
```

**Improved**:
```typescript
// ✅ GOOD - Tells user what to do
throw new Error("Your session has expired. Please refresh the page and try again.");

// ✅ GOOD - Explains ownership issue
throw new Error("You don't have permission to access this project");

// ✅ GOOD - Clear action
throw new Error("This thread belongs to another user");
```

### 3. Validation Errors (Mixed)

**Current (Bad)**:
```typescript
throw new Error("Invalid Reddit URL format");
```

**Improved**:
```typescript
// ✅ GOOD - Shows expected format
throw new Error("Invalid Reddit URL. Expected: https://www.reddit.com/r/subreddit/comments/abc123/title/");

// ✅ GOOD - Specific requirement
throw new Error("Comment text is required and cannot be empty");
```

### 4. Reddit API Errors ⚠️ (Needs Context)

**Current (Bad)**:
```typescript
throw new Error("Thread not found");
```

**Improved**:
```typescript
// ✅ GOOD - Explains possible causes
throw new Error("Reddit thread not found. It may have been deleted or the URL is incorrect.");

// ✅ GOOD - Actionable next step
throw new Error("This Reddit thread is no longer accessible. Try adding a different thread.");
```

### 5. Rate Limit / API Errors

**Current (Bad)**:
```typescript
throw new Error(\`API error: \${status}\`);
```

**Improved**:
```typescript
// ✅ GOOD - Explains retry
throw new Error("Reddit is temporarily unavailable. Your request will be retried automatically.");

// ✅ GOOD - Tells user to wait
throw new Error("Reddit rate limit exceeded. Please wait a few minutes and try again.");
```

## Quick Reference Table

| Scenario | ❌ Bad Message | ✅ Good Message |
|----------|--------------|----------------|
| No credits | "Insufficient credits" | "Insufficient credits: 50 needed, 20 available" |
| Not logged in | "User not found" | "Your session has expired. Please refresh the page." |
| Wrong owner | "Unauthorized" | "You don't have permission to access this project" |
| Missing field | "Required" | "Project name is required" |
| Invalid format | "Invalid URL" | "Invalid Reddit URL. Expected: reddit.com/r/sub/comments/..." |
| Deleted thread | "Thread not found" | "Reddit thread not found. It may have been deleted." |
| API down | "API error: 503" | "Reddit is temporarily unavailable. Try again in a few minutes." |

## Implementation Strategy

1. ✅ Use `extractConvexError()` on frontend to clean Convex wrappers
2. ⚠️ Write clear error messages in backend (this guide)
3. ✅ Include context in error: resource name, needed values, next steps
4. ⚠️ For API errors, hide technical details, show user-friendly explanation
