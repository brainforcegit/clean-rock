# Reddit Automations (VA Outreach) — Route Documentation

This route implements "Reddit Automations" — a user‑facing, VA‑driven outreach tool that monitors Reddit for relevant posts/comments and coordinates replies to improve product visibility and organic traffic.

Goals
- Let each user create Playbooks (watchlists) with subreddits and keywords.
- Auto‑collect matching Reddit items (posts + comments) and notify a Discord channel.
- Track Discord replies from VAs and mark items completed when a trigger word is posted (e.g., DONE).
- Provide a simple workspace to review, filter, and close out items.

Terminology
- Playbook: A user’s configuration describing subreddits, exclusions, keywords, NSFW policy, and completion trigger.
- Match: A Reddit post/comment that matched any keyword in a Playbook.
- Reply: A Discord message posted in response to the alert about a Match.
- Completion Trigger: Exact text that marks a Match as completed (default: “DONE”).

User Flow (VA‑oriented)
1) Create Playbook: Provide subreddit slugs (comma‑separated), optional exclusions, keywords, and trigger.
2) Polling: Backend polls Reddit every 1 minute; matched items are stored and optionally posted to Discord via webhook.
3) VA Action: VA opens the Discord link, crafts a reply, then posts back in Discord.
4) Completion: If the VA posts the trigger word (e.g., DONE), the Match is marked completed in real time.
5) Review: Users filter by Pending/Responded/Completed and export insights later (future work).

UI Structure
- Landing (app/dashboard/reddit-automations)
  - Hero input asking for comma-separated keywords. Primary CTA “Start automation”.
  - Modal collects company, website, elevator pitch, and target subreddits before creating an automation.
  - Active automation list rendered as simple rows (no shadcn cards), each showing status, keyword/subreddit preview, and open/respond/completed counts.
- Detail View (app/dashboard/reddit-automations/[id])
  - Header summarises automation status, keywords/subreddits, and aggregate stats with a prominent “Sync now” button.
  - Conversation list (tabs: Pending, Responded, Completed) with redesigned tickets showing Reddit score, reply count, and last reply timestamp.
  - Match details panel surfaces full Reddit metadata (score, ratio, comments, author), Discord signal timestamps, matched keywords, and reply timeline.

Input Format (Create Playbook)
- Include subreddits: Comma‑separated slugs without r/ (e.g., ChatGPT, MachineLearning). Case‑insensitive.
- Exclude subreddits (optional): Comma‑separated slugs.
- Keywords: Comma‑separated terms. Matching semantics:
  - Single words match whole words
  - Phrases match as substrings (case‑insensitive)
- Allow NSFW: Boolean toggle; if off, NSFW subreddits/items are skipped when detectable.
- Completion Trigger: Exact word; replies equal to this (case‑insensitive comparison applied) mark completed.

Data Model (Convex)
- redditPlaybooks
  - userId, name, description?, includeSubreddits[], excludeSubreddits[]?, keywords[], allowNsfw (bool), status: active|paused|archived, completionTrigger (string)
  - createdAt, updatedAt
- redditMatches
  - userId, playbookId, redditId (dedupe key), subreddit, kind: post|comment, title?, body?, permalink, matchedKeywords[], status: pending|responded|completed|ignored
  - discordMessageId?, discordChannelId?, firstSeenAt, lastUpdatedAt
- redditReplies
  - userId, playbookId, matchId, discordMessageId, discordAuthorId?, discordAuthorName?, content, completionDetected (bool), createdAt

Backend Processes
- Cron: redditPoller (every 10 minutes)
  - OAuth Client Credentials → fetch /r/{sub}/new (posts) + /r/{sub}/comments (comments), limit 25 each.
  - Apply include/exclude, NSFW check where possible, keyword match, dedupe by (playbookId, redditId).
  - Insert/patch redditMatches; optionally POST to Discord via DISCORD_WEBHOOK_URL.
- Cron: discordRepliesPoller (every 10 minutes, optional)
  - If DISCORD_BOT_TOKEN set and a match has discordChannelId/discordMessageId, fetch recent messages and store replies that reference the alert.
  - If reply content equals completionTrigger, set match.status = completed.
- HTTP Ingest (optional): POST /api/reddit/event
  - For external pushers if we later use workers; secured by REDDIT_AUTOMATION_SECRET.

Environment (Convex env)
- Required: REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USER_AGENT
- Notifications (optional): DISCORD_WEBHOOK_URL (single webhook for alerts)
- Reply polling (optional): DISCORD_BOT_TOKEN
- Ingest security (optional): REDDIT_AUTOMATION_SECRET

Matching Rules
- Words vs phrases as noted above; case‑insensitive.
- Dedupe: If a (playbookId, redditId) already exists, we merge new keyword hits and refresh lastUpdatedAt.
- Exclusions: excludeSubreddits are checked per item; NSFW filtering is best‑effort based on metadata availability.

Rate Limits & Cadence
- Reddit polling every 10 minutes (1 minute during local testing) over several subreddits with limit=25.
- Discord replies poll every 10 minutes in production (1 minute while testing) capturing inline + thread replies.
- Consider per-playbook pacing or nextPollAt if scale requires.

Security
- Secrets live in Convex env; never in UI.
- Optional ingest endpoint requires Bearer REDDIT_AUTOMATION_SECRET.

Files
- Schema: convex/schema.ts (redditPlaybooks, redditMatches, redditReplies)
- Functions: convex/redditEngagement.ts (CRUD + recordMatch/recordReply + listings)
- Pollers: convex/redditPoller.ts (Reddit OAuth polling + optional Discord replies)
- Crons: convex/crons.ts (10m redditPoller, 10m discordRepliesPoller)
- HTTP: convex/http.ts (/api/reddit/event)
- Hooks: app/logic/useRedditEngagement.ts
- UI: app/dashboard/reddit-automations/*

Operational Notes
- Start/Pause: set playbook.status to paused to temporarily stop polling it (future: add toggle in UI).
- Completion: auto via trigger; manual override via “Mark Completed”.
- Discord: alerts use DISCORD_WEBHOOK_URL; if not set, no notifications are sent (storage still happens).

Roadmap
- Assignment & SLAs: owner, due date, priority columns per Match.
- Per‑playbook cadence and time windows; per‑subreddit quotas.
- Analytics: completion rate by subreddit/keyword, median time‑to‑complete.
- Guidance: suggest reply snippets via LLM (OpenRouter) and pre‑fill in Discord.
- CSV export and webhook to external CRMs.
- Robust NSFW/subreddit metadata handling across API versions.

Known Limitations
- Reply polling needs discordMessageId/channelId to be present; current implementation posts to a single webhook, which does not provide those IDs (only bot messages do). For full reply tracking per alert, we can add a tiny Discord bot action to post the alert and capture IDs.
- Reddit API can throttle; we may need backoff and stateful cursors per subreddit if volume grows.

Example Ingest Payloads (optional)
- Match:
  {
    "type": "match",
    "data": { "playbookId": "...", "redditId": "abc123", "subreddit": "ChatGPT", "kind": "post", "title": "...", "body": "...", "permalink": "/r/ChatGPT/comments/...", "matchedKeywords": ["ChatGPT"] }
  }
- Reply:
  {
    "type": "reply",
    "data": { "matchId": "...", "discordMessageId": "...", "discordAuthorId": "...", "discordAuthorName": "...", "content": "DONE" }
  }

Testing Checklist
- Set Convex envs (client id/secret/user agent, webhook, bot token if used).
- Create a Playbook with a common keyword (e.g., ChatGPT) and 1–2 subreddits.
- Wait for the cron (1 min) and verify Matches appear; if webhook set, verify Discord alert.
- Reply in Discord with DONE and verify status transition to Completed.

---

Deep Dive

Personas & Outcomes
- Agency Owner: wants measurable outreach throughput and completion rates per client. Outcome: weekly report of “tickets completed” and subreddits producing traffic.
- VA / Analyst: needs a prioritized queue of relevant Reddit items, quick open‑on‑Reddit, and a clear DONE condition.
- Client PM: wants transparency on what was engaged where; exportable logs and links.

End‑to‑End Lifecycle
1) Configure
   - User creates a Playbook with subreddits, keywords, NSFW policy, completion trigger.
   - Status “active” enables polling; “paused” disables without deletion.
2) Discover
   - Cron polls each included subreddit: newest posts + newest comments (limit 25 each) using OAuth.
   - Items filtered by exclude list and NSFW (best‑effort).
   - Keyword matching performed client‑side (words=whole‑word; phrases=substring; case‑insensitive).
   - De‑duplication: redditId + playbookId uniqueness; if seen, keywords are merged and timestamps updated.
3) Notify
   - If DISCORD_WEBHOOK_URL configured, a message is sent with header [POST|COMMENT] r/<sub> | <keywords>, 200‑char snippet, and Reddit URL.
   - (Optional future) If a bot posts, we can capture discordMessageId/channelId for precise reply tracking.
4) Act
   - VA opens the Reddit link and posts an on‑brand reply.
   - VA replies in Discord with the trigger (e.g., DONE) to mark completion (or a manager clicks “Mark Completed”).
5) Review & Report
   - Tabs: Pending / Responded / Completed / All.
   - Future: CSV export, per‑subreddit win rates, time‑to‑complete.

Security & Multitenancy
- All Playbooks/Matches/Replies are scoped by userId and queried with ownership checks.
- Secrets (Reddit/Discord) live in Convex env, not in user‑editable records.
- Optional HTTP ingest is protected by Bearer REDDIT_AUTOMATION_SECRET; omit to disable.

Data Access Rules
- listUserPlaybooks: by userId with stats computed via indexed queries.
- listMatches: by playbookId (+optional status) with order desc; indexes: by_playbook, by_playbook_status, by_reddit_id.
- getRepliesForMatch: by matchId; index by_match.
- recordMatch / recordReply: idempotent on (playbookId, redditId) and exact discordMessageId respectively; safe to retry.

Rate Limiting & Backoff Strategy
- Current cadence: 1‑minute cron; each included subreddit fetches 25 posts + 25 comments.
- We keep the CLI UA string unique (REDDIT_USER_AGENT) and use OAuth client credentials.
- Future backoff: if HTTP 429/5xx, stagger playbooks and store per‑playbook nextPollAt.

Matching Semantics (exact rules)
- For each keyword k:
  - If k contains whitespace, treat as literal substring (regex escape, /i).
  - Else, enforce word boundaries: \b<k>\b.
  - Apply to `title + "\n" + body` (post) or `body` (comment).

Discord Integration Modes
- Webhook (current): fast to set up; cannot read replies programmatically back to a specific message. We still support reply polling when messages reference an alert posted by a bot message.
- Bot (optional later): post alerts via bot → capture precise discordMessageId/channelId → robust reply threading.

Operational Runbook
- Enable/disable polling: Set playbook.status to paused to stop discovery while preserving data.
- Temporarily disable global polling: comment out cron registrations in convex/crons.ts and redeploy.
- Logs to watch (Convex):
  - reddit.poller.active_count: number of active playbooks processed.
  - discord.poll.error: inability to read messages for reply capture.
  - reddit.automation.*: HTTP ingest success/failure.
- Common errors:
  - Missing OAuth creds → No matches; set REDDIT_CLIENT_ID/SECRET/USER_AGENT and redeploy.
  - “Buffer is not defined” → fixed with TextEncoder‑based base64.
  - ArgumentValidationError title/body → always send undefined, not null.

Performance Notes
- Indexes added for the hot paths (by_playbook_status, by_reddit_id, by_match). Use limited projections in future heavy lists.
- Dedupe prevents DB bloat on frequent polling windows.

Convex Function Catalog (public surface)
- redditEngagement.listUserPlaybooks({ userId }) → [{ playbook, stats }]
- redditEngagement.getPlaybook({ playbookId, userId }) → playbook | null
- redditEngagement.createPlaybook({...}) → Id<"redditPlaybooks">
- redditEngagement.updatePlaybook({...}) → { success: true }
- redditEngagement.deletePlaybook({ playbookId, userId }) → { success: true }
- redditEngagement.listMatches({ playbookId, userId, status?, limit? }) → Match[]
- redditEngagement.getRepliesForMatch({ matchId, userId }) → Reply[]
- redditEngagement.updateMatchStatus({ matchId, userId, status }) → { success: true }

Internal/cron
- redditEngagement.listActivePlaybooks() (internalQuery)
- redditEngagement.getPlaybookInternal({ playbookId }) (internalQuery)
- redditPoller.runAllActivePlaybooks (internalAction)
- redditPoller.runPlaybookOnce({ playbookId }) (internalAction)
- redditPoller.pollDiscordReplies (internalAction)

HTTP Ingest
- POST /api/reddit/event
  - Headers: Authorization: Bearer <REDDIT_AUTOMATION_SECRET>
  - Body (match): { type: "match", data: { playbookId, redditId, subreddit, kind, title?, body?, permalink, matchedKeywords[] } }
  - Body (reply): { type: "reply", data: { matchId, discordMessageId, discordAuthorId?, discordAuthorName?, content } }

Environment Management
- Set secrets:
  - npx convex env set REDDIT_CLIENT_ID "..."
  - npx convex env set REDDIT_CLIENT_SECRET "..."
  - npx convex env set REDDIT_USER_AGENT "trackings.ai-reddit/1.0 (+email)"
  - npx convex env set DISCORD_WEBHOOK_URL "https://discord.com/api/webhooks/..."
  - npx convex env set DISCORD_BOT_TOKEN "..." (optional)
  - npx convex env set REDDIT_AUTOMATION_SECRET "..." (optional)
- Validate: npx convex env list

Testing Recipes
- Smoke test: create Playbook (“ChatGPT” keyword, sub: ChatGPT). Wait 1–2 mins → Match appears.
- Completion: reply DONE in Discord where alerts post → Completed in UI.
- Ingest: curl POST to /api/reddit/event with a fake match, verify record appears in All tab.
- Load: add 5–10 Playbooks, 2–3 subs each; observe logs and ensure DB size stable via dedupe.

Migration Guidance
- To move from single webhook to per‑playbook delivery and reply capture:
  1) Add discordWebhookUrl/discordChannelId back to Playbooks (already present optional fields in schema).
  2) Switch notifications to use per‑playbook config if present, else global fallback.
  3) Introduce a small Discord bot action to post alerts and store returned message/channel IDs.
  4) Disable webhook mode as needed.

Design & Theming Compliance
- Uses shadcn/ui exclusively with design tokens (bg/background/foreground/primary/etc.).
- No custom color overrides; all styling through tokens and components.
- Logic extracted into app/logic/useRedditEngagement.ts; no prop drilling for server data.

Future Enhancements
- Owner assignment, tags, and notes on Matches.
- Smart keyword suggestions and subreddit recommendations.
- Per‑playbook quiet hours and per‑subreddit pacing.
- LLM‑assisted reply templates with compliance guardrails.
