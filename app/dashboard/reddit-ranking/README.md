# Reddit Ranking Automation

This route powers the Reddit engagement automation feature. Users create "Reddit Playbooks" that define subreddits, keywords, and Discord routing so virtual assistants can reply on-brand.

## Data Flow
- Playbooks are stored in Convex (`redditPlaybooks`) tied to the authenticated user.
- Incoming Reddit matches and Discord replies are persisted via Convex mutations (`redditMatches`, `redditReplies`).
- The dashboard queries Convex in real time to show open matches, reply history, and completion state.
- External worker processes (e.g., Python streamers) push events into Convex through the `/api/reddit/event` HTTP endpoint using a shared secret.

## UI Structure
- **Playbook list**: left column showing all playbooks with status counts.
- **Match workspace**: right column with filter tabs (Pending/Responded/Completed/All) and actionable cards.
- **Create playbook dialog**: collects subreddits, keywords, Discord info, and completion trigger phrase.
- **Reply viewer dialog**: surfaces Discord responses linked to a match and highlights completion markers.

## Hooks
- `useRedditPlaybooks` (app/logic/useRedditEngagement.ts) returns playbooks + live stats.
- `useRedditMatches` and `useRedditReplies` power real-time updates for the workspace.
- Mutation helpers expose create/update/delete for playbooks and status updates for matches.

## Next Steps
- Ensure environment variables in Convex:
  - `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `REDDIT_USER_AGENT` (required for Reddit OAuth)
  - `DISCORD_BOT_TOKEN` (optional, enables reply polling)
  - `REDDIT_AUTOMATION_SECRET` (optional, to secure `/api/reddit/event` if you later use a worker)
- The built-in Convex crons poll Reddit every 2 minutes and Discord replies every 5 minutes. No separate server needed.
- Add scheduling/assignment for VA workflows (owners, due dates).
- Build analytics summarizing subreddit performance and completion rates.
