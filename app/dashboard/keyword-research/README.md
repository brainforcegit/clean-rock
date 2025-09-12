# Keyword Research

High-level route placeholder for keyword research workflows.

What exists now
- Sidebar tab: `Keyword Research` at `/dashboard/keyword-research`.
- Centered layout matching dashboard, constrained content width.
- Form for comma-separated keywords and a results table.
- Right-side History panel sourced from Convex sessions.
- Convex integration: sessions/results persisted; DFS executed off-sync via Convex action.
- No Next.js API routes used; DFS calls run via Convex internal action.

Planned data flow
- Add filters/sorting and CSV export on results.

UI/UX notes
- Follow shadcn/ui tokens for styling. Do not override with arbitrary colors.
- Extend components in this route under `app/dashboard/keyword-research/components/` when functionality grows.

Next steps
- Replace AI traffic estimate with a proper metric or provider field if available.

Credits
- Charges 10 credits per successfully populated keyword (initial, related, and edits). UI reflects 10 credits/keyword.
