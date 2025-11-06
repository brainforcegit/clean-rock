# Engineer Testing Guide

> Complete guide for testing new engineers using this boilerplate

## 🎯 Purpose

This testing assignment evaluates a candidate's ability to:
- Understand and work with a modern full-stack architecture
- Follow established patterns and conventions
- Implement features with proper credit management
- Write clean, maintainable TypeScript code
- Use real-time database systems effectively

## ⏱️ Time Allocation

**Recommended**: 2-4 hours for experienced developers
**Includes**: Reading documentation, implementation, testing

## 📋 Assignment: Build a Notes Feature

### Requirements

Create a complete notes management feature with the following capabilities:

1. **Database Layer** (Convex)
   - Create a `notes` table in `schema.ts`
   - Implement CRUD operations (create, read, update, delete)
   - Charge 10 credits per note creation
   - Charge 5 credits per note update

2. **Backend Functions** (Convex)
   - `createNote` - Create a new note
   - `getUserNotes` - List all user notes
   - `updateNote` - Edit an existing note
   - `deleteNote` - Remove a note

3. **Frontend** (Next.js + React)
   - Dashboard route at `/dashboard/notes`
   - Display notes in a list/grid
   - Add new note functionality (dialog/modal)
   - Edit note functionality (inline or modal)
   - Delete note with confirmation
   - Show loading states
   - Handle errors gracefully

4. **UI Requirements**
   - Use shadcn/ui components (Button, Card, Dialog, Input, Textarea)
   - Responsive design (mobile-first)
   - Consistent with existing design system
   - Show user's remaining credits

### Detailed Specifications

#### 1. Schema Definition

```typescript
// In convex/schema.ts

export const notesTableFields = {
  userId: v.id("users"),
  title: v.string(),
  content: v.string(),
  createdAt: v.number(),
  updatedAt: v.number(),
};

// Add to schema export
notes: defineTable(notesTableFields)
  .index("by_user", ["userId"])
  .index("by_created", ["userId", "createdAt"]),
```

#### 2. Convex Functions

```typescript
// In convex/notes.ts

import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { notesTableFields } from "./schema";

// Credits configuration
const CREDITS_PER_CREATE = 10;
const CREDITS_PER_UPDATE = 5;

export const createNote = mutation({
  args: {
    userId: v.id("users"),
    title: notesTableFields.title,
    content: notesTableFields.content,
  },
  handler: async (ctx, args) => {
    // 1. Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");

    // 2. Check credits
    if (CREDITS_PER_CREATE > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${CREDITS_PER_CREATE}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    // 3. Create note
    const noteId = await ctx.db.insert("notes", {
      userId: args.userId,
      title: args.title,
      content: args.content,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // 4. Charge credits
    await ctx.db.patch(user._id, {
      currentCycleCreditsAvailable:
        user.currentCycleCreditsAvailable - CREDITS_PER_CREATE,
      currentCycleCreditsConsumed:
        user.currentCycleCreditsConsumed + CREDITS_PER_CREATE,
    });

    // 5. Log to credit ledger
    await ctx.db.insert("creditLedger", {
      userId: args.userId,
      amount: -CREDITS_PER_CREATE,
      transactionType: "charge",
      operation: "notes",
      operationDetails: "create_note",
      description: `Created note: "${args.title}"`,
      resourceId: noteId,
      resourceType: "note",
      balanceAfter: user.currentCycleCreditsAvailable - CREDITS_PER_CREATE,
      createdAt: Date.now(),
    });

    return noteId;
  },
});

export const getUserNotes = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("notes")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();
  },
});

// TODO: Implement updateNote and deleteNote
```

#### 3. Frontend Component Structure

```
app/dashboard/notes/
├── page.tsx              # Main notes page
├── components/
│   ├── NotesList.tsx    # Grid/list of notes
│   ├── NoteCard.tsx     # Individual note display
│   ├── CreateNoteDialog.tsx  # Modal for creating notes
│   └── EditNoteDialog.tsx    # Modal for editing notes
└── logic/
    └── useNotes.ts      # Custom hook for note operations
```

#### 4. Example Component

```typescript
// app/dashboard/notes/page.tsx

"use client";

import { useState } from "react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { CreateNoteDialog } from "./components/CreateNoteDialog";

export default function NotesPage() {
  const convexUser = useCurrentConvexUser();
  const notes = useQuery(
    api.notes.getUserNotes,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Notes</h1>
          <p className="text-muted-foreground">
            Create and manage your notes
          </p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Note
        </Button>
      </div>

      {/* TODO: Implement notes list */}

      <CreateNoteDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />
    </div>
  );
}
```

### Evaluation Criteria

#### ✅ Must Have (100 points total)

1. **Architecture & Patterns** (30 points)
   - [ ] Follows Django User ID auth pattern (passes `userId`)
   - [ ] Uses exported schema field validators
   - [ ] Separates logic from UI (uses custom hooks)
   - [ ] Implements all CRUD operations

2. **Credit System** (25 points)
   - [ ] Properly checks credits before operations
   - [ ] Correctly deducts credits from user account
   - [ ] Logs transactions to credit ledger
   - [ ] Shows appropriate error messages for insufficient credits

3. **TypeScript & Code Quality** (20 points)
   - [ ] No TypeScript errors (`npm run type-check` passes)
   - [ ] Proper type safety throughout
   - [ ] Clean, readable code
   - [ ] Follows existing naming conventions

4. **UI/UX Implementation** (15 points)
   - [ ] Uses shadcn/ui components correctly
   - [ ] Responsive design works on mobile
   - [ ] Loading states implemented
   - [ ] Error handling with user-friendly messages

5. **Testing & Functionality** (10 points)
   - [ ] All features work as expected
   - [ ] No console errors
   - [ ] Handles edge cases (empty states, errors)
   - [ ] Credit deduction verified in UI

#### 🌟 Bonus Points (20 points extra)

- [ ] **Search/Filter** - Add search functionality for notes (+5)
- [ ] **Sorting** - Sort by date, title, etc. (+3)
- [ ] **Tags/Categories** - Implement note categorization (+7)
- [ ] **Markdown Support** - Rich text or markdown editor (+5)

### Submission Checklist

Before submitting, ensure:

```bash
# 1. No TypeScript errors
npm run type-check

# 2. Code builds successfully
npm run build

# 3. Convex schema is synced
npx convex dev

# 4. Test in browser
# - Create a note (verify 10 credits deducted)
# - Edit a note (verify 5 credits deducted)
# - Delete a note (verify deletion)
# - Check credit ledger in settings
```

### Common Pitfalls to Avoid

1. **❌ Using `ctx.auth.getUserIdentity()`**
   - This app uses Django User IDs, not Convex auth
   - Always pass `userId` from frontend

2. **❌ Forgetting credit validation**
   - Check credits BEFORE performing operation
   - Show error if insufficient

3. **❌ Hardcoding field validators**
   ```typescript
   // ❌ BAD
   args: { title: v.string() }

   // ✅ GOOD
   args: { title: notesTableFields.title }
   ```

4. **❌ Not logging to credit ledger**
   - All credit charges must be logged
   - Provides transparency for users

5. **❌ Inline styles or custom colors**
   ```typescript
   // ❌ BAD
   <div className="bg-[#fb6f92]">

   // ✅ GOOD
   <div className="bg-primary">
   ```

### Hints & Resources

#### Helpful Files to Reference

1. **Authentication Pattern**
   - See: `app/hooks/useCurrentConvexUser.ts`
   - See: `convex/users.ts`

2. **Credit Management**
   - See: `convex/creditLedger.ts`
   - See: `app/dashboard/settings/credit-history/page.tsx`

3. **UI Components**
   - See: `app/dashboard/settings/*`
   - See: `components/ui/*` (shadcn/ui)

4. **Schema Patterns**
   - See: `convex/schema.ts` (existing tables)
   - See: `convex/users.ts` (exported field usage)

#### Quick Tips

```typescript
// Get current user in component
const convexUser = useCurrentConvexUser();

// Use Convex query
const data = useQuery(api.module.function, args);

// Use Convex mutation
const mutate = useMutation(api.module.function);
await mutate({ userId: convexUser._id, ... });

// shadcn/ui Dialog
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";

// Loading states
if (notes === undefined) return <Skeleton />;
```

### Expected Time Breakdown

- **Setup & Reading** (30 min)
  - Read README.md and TESTING.md
  - Explore existing code patterns
  - Set up development environment

- **Backend Implementation** (60 min)
  - Schema definition
  - Convex functions (CRUD)
  - Credit management

- **Frontend Implementation** (90 min)
  - Page layout
  - Components (list, cards, dialogs)
  - Custom hooks
  - UI polish

- **Testing & Debugging** (30 min)
  - Test all features
  - Fix TypeScript errors
  - Verify credit system
  - Edge case handling

### Success Indicators

A passing submission should demonstrate:

1. ✅ **Understanding of architecture** - Proper use of Convex, auth pattern, credit system
2. ✅ **Code quality** - Clean, typed, follows conventions
3. ✅ **Attention to detail** - Error handling, loading states, UX polish
4. ✅ **Problem-solving** - Handles edge cases and errors gracefully

### Next Steps After Completion

Once you've completed the notes feature:

1. **Review with mentor** - Walk through your implementation
2. **Discuss improvements** - What would you change? Why?
3. **Explore codebase** - Read other features to learn patterns
4. **Plan next feature** - What would you build next?

---

## 📚 Additional Resources

- **Convex Documentation**: https://docs.convex.dev
- **shadcn/ui Components**: https://ui.shadcn.com
- **Next.js App Router**: https://nextjs.org/docs/app
- **TypeScript Best Practices**: TypeScript handbook

## 🤔 Questions?

If you're stuck:

1. Check the README.md for architecture overview
2. Look at similar patterns in `convex/users.ts`
3. Review `app/dashboard/settings` for UI patterns
4. Ask your mentor for clarification

---

**Remember**: This is a learning exercise. Focus on understanding the patterns and architecture, not just completing the task quickly. Quality over speed!

Good luck! 🚀
