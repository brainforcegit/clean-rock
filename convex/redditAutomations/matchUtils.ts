import type { Doc, Id } from "../_generated/dataModel";

export const normalizeMatchStatus = (
  status: Doc<"redditAutomationsMatches">["status"] | undefined,
): "pending" | "replied" | "archived" => {
  if (!status) return "pending";
  if (status === "responded" || status === "completed") return "replied";
  if (status === "ignored") return "archived";
  return status;
};

export async function aggregateMatchCounts(
  ctx: any,
  playbookId: Id<"redditAutomationsPlaybooks">,
) {
  const statusBuckets: Record<string, Doc<"redditAutomationsMatches">["status"][]> = {
    pending: ["pending"],
    replied: ["replied", "responded", "completed"],
    archived: ["archived", "ignored"],
  };

  const counts = {
    pending: 0,
    replied: 0,
    archived: 0,
  };

  await Promise.all(
    Object.entries(statusBuckets).map(async ([bucket, statuses]) => {
      const totalForBucket = await Promise.all(
        statuses.map(async (status) => {
          const results = await ctx.db
            .query("redditAutomationsMatches")
            .withIndex("by_playbook_status", (q: any) =>
              q.eq("playbookId", playbookId).eq("status", status),
            )
            .collect();
          return results.length;
        }),
      );

      counts[bucket as keyof typeof counts] = totalForBucket.reduce(
        (sum, value) => sum + value,
        0,
      );
    }),
  );

  const total = counts.pending + counts.replied + counts.archived;
  return { ...counts, total };
}

export async function archiveMissingMatches(
  ctx: any,
  playbookId: Id<"redditAutomationsPlaybooks">,
  seenIds: Set<string>,
) {
  const existingMatches = await ctx.db
    .query("redditAutomationsMatches")
    .withIndex("by_playbook", (q: any) => q.eq("playbookId", playbookId))
    .collect();

  for (const match of existingMatches) {
    if (!seenIds.has(match.redditId) && match.status !== "archived") {
      await ctx.db.patch(match._id, {
        status: "archived",
        discoveryRunAt: Date.now(),
      });
    }
  }
}
