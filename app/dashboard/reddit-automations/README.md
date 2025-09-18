# Reddit Automations — Feature Documentation

This feature (internally referred to as **reddit automations**) lets a user specify keywords and subreddits they care about, automatically monitors Reddit for matching conversations, pushes alerts to Discord, and tracks follow-up replies until completion.

---

## 1. Product Summary
- **Goal**: Surface Reddit conversations worth engaging, route them to a VA, and confirm completion once the VA reports back.
- **Audience**: Agency operators and VAs who need a prioritized, auditable queue.
- **Primary Experience**:
  1. User enters keywords on the lander and confirms details in a modal.
  2. System creates a playbook (watchlist) and begins polling Reddit.
  3. Matches are sent to Discord (bot) and stored in Convex with rich metadata.
  4. Conversations are reviewed in a two-pane dashboard; replies are harvested from Discord threads.

---

## 2. UX Architecture

### 2.1 Landing (app/dashboard/reddit-automations/page.tsx)
- Hero masthead with keyline input (`Input`) and single CTA (`Start automation`).
- Modal collects:
  - Company name (labelled text input)
  - Website
  - Open-text "About" paragraph
  - Target subreddits (comma separated)
- Active automations list renders as lightweight div rows (`AutomationCard`). Each row shows:
  - Status copy (Active / Paused / Archived)
  - Created/updated timestamps
  - Pending/responded/completed counts
  - Keyword + subreddit preview (first three + overflow badge)
- No shadcn cards or button-like badges; layout relies on borders/spacing.

### 2.2 Detail Page (app/dashboard/reddit-automations/[id]/page.tsx)
- Header:
  - Back link to landing
  - Title + keywords/subreddits summary
  - Status chip + `Sync now` CTA (triggers pipeline action)
  - Stat strip: pending/responded/completed/total
- Conversation pane:
  - Tabs: Pending / Responded / Completed
  - `TicketCard` redesign emphasises status, last reply, Reddit score, matched keywords, open link.
- Match details pane (`MatchDetails`):
  - Reddit metadata (score, ratio, comments, author) & Discord event timeline (alert sent, first reply, last reply, reply count).
  - Full content rendered with whitespace preserved.
  - Reply history list with timestamp + completion indicator.

---

## 3. Data Model (Convex)

### 3.1 Tables
- **redditAutomationsPlaybooks**
  - `userId`, `name`, `description`, `includeSubreddits`, `excludeSubreddits`, `keywords`, `allowNsfw`, `status`, `completionTrigger`, `discordChannelId?`, `discordWebhookUrl?`, timestamps.
- **redditAutomationsMatches** (rich metadata)
  - Core: `userId`, `playbookId`, `redditId`, `subreddit`, `kind`, `title?`, `body?`, `permalink`, `matchedKeywords`, `status`, `firstSeenAt`, `lastUpdatedAt`.
  - Discord: `discordMessageId?`, `discordChannelId?`, `discordThreadId?`, `discordNotifiedAt?`, `replyCount?`, `firstReplyAt?`, `lastReplyAt?`.
  - Reddit extras: `redditAuthor?`, `redditAuthorId?`, `subredditId?`, `createdUtc?`, `score?`, `upvoteRatio?`, `numComments?`, `url?`, `flairText?`, `over18?`, `isSelf?`, `linkId?`, `parentId?`, `commentDepth?`, `media?` (stringified JSON), `redditRaw?` (full JSON snapshot).
- **redditAutomationsReplies**
  - `userId`, `playbookId`, `matchId`, `discordMessageId`, `channelId?`, `threadId?`, `discordAuthorId?`, `discordAuthorName?`, `content`, `completionDetected`, `createdAt`.

### 3.2 Validators
- Validators exported from `convex/schema.ts` under `redditAutomations*TableFields`. Import and reuse inside functions (create/update).

---

## 4. Backend Pipeline

### 4.1 Core Actions & Queries
- `runPlaybookPipelineOnce` (internal action)
  - Calls `runPlaybookOnce` (fetch Reddit, record matches) then `pollDiscordRepliesForPlaybook` (harvest replies).
  - Used by cron and `Sync now` button.
- `runPlaybookOncePublic` (public action)
  - Security: ensures playbook belongs to requesting user, then invokes pipeline.
- `runPlaybookOnce` (internal action)
  - For each included subreddit, fetch `/new` posts and `/comments` via OAuth token.
  - Matching rules: escape regex, word-boundary for single words, substring for phrases.
  - `recordMatch` mutation returns `{ id, created }`; Discord alert sent only when `created === true`.
- `pollDiscordReplies` / `pollDiscordRepliesForPlaybook`
  - Reads inline replies referencing the alert and thread replies if the Reddit alert spawns a thread.
  - Dedupes by `discordMessageId` before storing.

### 4.2 Cron Schedule (convex/crons.ts)
- **Temporarily paused** while iterating on Reddit ↔ Discord integration (cron entries commented out).
- Previous cadence: both pollers executed every 10 minutes (swap to `* * * * *` for local rapid testing).

### 4.3 Match Lifecycle
1. **Create** – matched keywords saved, Discord alert posted, metadata captured.
2. **Update** – re-run merges keywords + updates metadata if Reddit item reappears.
3. **Reply** – `recordReply` inserts logs, increments reply counters, advances status (`pending` → `responded` → `completed`).
4. **Completion** – triggered automatically when reply equals `completionTrigger` (case-insensitive) or manually via future UI.

---

## 5. Frontend Components
- `page.tsx` (landing) — hero, modal, automation rows.
- `[id]/page.tsx` — detail layout, includes stats, tabs, and new cards.
- `components/AutomationCard.tsx`
  - Stateless row; handles focus/keyboard accessibility.
- `components/TicketCard.tsx`
  - Highlights Reddit + Discord signals, open link, reply counts.
- `components/MatchDetails.tsx`
  - Renders metadata sections and reply history.
- `logic/useRedditAutomations.ts`
  - Hooks: `useRedditPlaybooks`, `useRedditMatches`, `useRedditReplies`, `useRunPlaybookNow`.

---

## 6. Environment Variables
Configure via `npx convex env set ...` (dev deployment by default).

| Variable | Purpose |
| --- | --- |
| `REDDIT_CLIENT_ID` / `REDDIT_CLIENT_SECRET` | OAuth client credentials |
| `REDDIT_USER_AGENT` | Unique UA string required by Reddit |
| `DISCORD_BOT_TOKEN` | Bot auth token (required for rich flow) |
| `DISCORD_CHANNEL_ID_DEFAULT` | Default channel for alerts when playbook lacks override |
| `DISCORD_WEBHOOK_URL` | Optional fallback webhook |
| `REDDIT_AUTOMATION_SECRET` | Optional shared secret for ingestion endpoint |

Secrets are **not** stored in UI; use Convex env management.

---

## 7. Testing & QA
1. **Smoke**: create an automation with `ChatGPT` keywords and `ChatGPT` subreddit → wait for match.
2. **Discord Reply**: respond “DONE” in Discord thread → status moves to `completed`, reply timeline updates.
3. **Sync button**: click `Sync now` after posting on Reddit to confirm manual trigger.
4. **Thread replies**: reply inside Discord thread; ensure capture + dedupe.
5. **Metadata spot-check**: inspect Convex dashboard to verify `score`, `upvoteRatio`, `replyCount`, `discordNotifiedAt` stored.

---

## 8. Future Enhancements
- Per-playbook Discord destinations in the UI (currently optional fields only).
- Bulk actions (pause/resume) and editing playbooks after creation.
- Export/reporting: CSV of matches + outcomes.
- Automated follow-up reminders if `pending` for N hours.
- Surface response SLAs using `firstReplyAt` / `lastReplyAt` timestamps.

---

## 9. Reference
- Convex functions: `convex/redditAutomations.ts`, `convex/redditAutomationsPoller.ts`.
- UI entry points: `app/dashboard/reddit-automations/page.tsx`, `app/dashboard/reddit-automations/[id]/page.tsx`.
- Hooks: `app/logic/useRedditAutomations.ts`.
- Styling tokens follow global design system (no custom hex overrides).
