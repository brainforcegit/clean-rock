import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { api, internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { openRouterJSON } from "../utils/openrouter";
import { submitComment, commentStatus } from "../utils/buyupvotes";

type Kind = "thread" | "post";

function getAutopilotProjectIds(): Id<"redditAutomationProjects">[] {
  const raw = process.env.AUTOPILOT_PROJECT_IDS || ""; // CSV of Convex IDs
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean) as unknown as Id<"redditAutomationProjects">[];
}

const MAX_ITEMS_PER_PROJECT = Number(process.env.AUTOPILOT_MAX_ITEMS || 3);

export const runAutopilotCron = internalAction({
  args: {},
  handler: async (ctx) => {
    if (!process.env.BUYUPVOTES_API_KEY && !process.env.NEXT_PUBLIC_BUYUPVOTES_KEY) {
      await ctx.runMutation(internal.redditAutomations.createRedditLog, {
        projectId: ("000000000000000000000000" as unknown) as Id<"redditAutomationProjects">,
        step: "autopilot.disabled",
        level: "warn",
        message: "BUYUPVOTES_API_KEY missing; skipping cron",
      });
      return;
    }

    const projects = getAutopilotProjectIds();
    if (!projects.length) return; // nothing to do

    for (const projectId of projects) {
      try {
        await processProject(ctx, projectId);
        // Small gap between projects
        await new Promise((r) => setTimeout(r, 400));
      } catch (err: any) {
        await ctx.runMutation(internal.redditAutomations.createRedditLog, {
          projectId,
          step: "autopilot.error",
          level: "error",
          message: `Project autopilot failed: ${err?.message || "Unknown"}`,
        });
      }
    }
  },
});

async function processProject(ctx: any, projectId: Id<"redditAutomationProjects">) {
  // 1) Generate+submit comments for items with no AI reply
  const targets = await findTargets(ctx, projectId, MAX_ITEMS_PER_PROJECT);
  for (const t of targets) {
    try {
      const aiReply = await generateReply(ctx, t);
      if (!aiReply) continue;

      // Save AI reply on the record
      if (t.kind === "thread") {
        await ctx.runMutation(api.redditAutomations.saveAIReply, {
          threadId: t.id as Id<"redditThreads">,
          userId: t.userId,
          aiReply,
        });
      } else {
        await ctx.runMutation(api.realtimeRedditMonitors.saveAIReply, {
          postId: t.id as Id<"realtimeRedditPosts">,
          userId: t.userId,
          aiReply,
        });
      }

      const submitRes = await submitComment(t.url, aiReply);
      if (submitRes.ok) {
        await ctx.runMutation(internal.redditAutomations.createRedditLog, {
          projectId,
          step: "autopilot.comment.submitted",
          level: "info",
          message: `Submitted comment order ${submitRes.data.order_number}`,
          data: JSON.stringify({
            kind: t.kind,
            entityId: t.id,
            url: t.url,
            orderNumber: submitRes.data.order_number,
          }),
        });
      } else {
        await ctx.runMutation(internal.redditAutomations.createRedditLog, {
          projectId,
          step: "autopilot.comment.submit_error",
          level: "error",
          message: submitRes.error,
          data: JSON.stringify({ kind: t.kind, entityId: t.id, url: t.url }),
        });
      }
      await new Promise((r) => setTimeout(r, 250));
    } catch (e: any) {
      await ctx.runMutation(internal.redditAutomations.createRedditLog, {
        projectId,
        step: "autopilot.generate_or_submit_error",
        level: "error",
        message: e?.message || "Unknown error",
      });
    }
  }

  // 2) Check pending orders
  await checkPendingOrders(ctx, projectId);
}

async function findTargets(ctx: any, projectId: Id<"redditAutomationProjects">, limit: number) {
  const threads = await ctx.db
    .query("redditThreads")
    .withIndex("by_project", (q: any) => q.eq("projectId", projectId))
    .order("desc")
    .collect();

  const posts = await ctx.db
    .query("realtimeRedditPosts")
    .withIndex("by_project", (q: any) => q.eq("projectId", projectId))
    .order("desc")
    .collect();

  type Target = { kind: Kind; id: Id<any>; userId: Id<"users">; url: string; title: string; selftext?: string; sample?: string[] };
  const pick = (arr: any[], kind: Kind): Target[] =>
    arr
      .filter((x) => !x.isArchived && !x.isArchivedByUser && !x.isLocked && !x.aiReplyGeneratedAt)
      .slice(0, limit)
      .map((x) => ({
        kind,
        id: x._id,
        userId: x.userId,
        url: x.url,
        title: x.title,
        selftext: x.selftext,
        sample: (x.sampleComments || []).slice(0, 3).map((c: any) => `${c.author}: ${c.body}`),
      }));

  const list = [...pick(threads, "thread"), ...pick(posts, "post")];
  return list.slice(0, limit);
}

async function generateReply(ctx: any, t: { title: string; selftext?: string; sample?: string[] }) {
  const system = "You craft concise, friendly Reddit replies that add value and avoid salesy tone. Keep 1-3 sentences, under 60 words.";
  const user = JSON.stringify({
    title: t.title,
    body: t.selftext?.slice(0, 800) || "",
    examples: t.sample || [],
    guidelines: [
      "Be genuinely helpful and specific to the discussion.",
      "No hard selling; one subtle CTA or tip at most.",
      "Use plain language; no emojis; no hashtags.",
    ],
  });
  const res = await openRouterJSON(system, user);
  if (!res.ok || !res.content) return null;
  // Keep it tight; strip code fences if any
  return String(res.content).trim().replace(/^```(json)?/i, "").replace(/```$/i, "").trim().slice(0, 600);
}

async function checkPendingOrders(ctx: any, projectId: Id<"redditAutomationProjects">) {
  // Find submitted orders that aren’t completed yet
  const submitted = await ctx.db
    .query("redditAutomationLogs")
    .withIndex("by_project", (q: any) => q.eq("projectId", projectId))
    .order("desc")
    .collect();

  const submittedOrders = submitted.filter((l: Doc<"redditAutomationLogs">) => l.step === "autopilot.comment.submitted");
  const completedSet = new Set(
    submitted.filter((l: Doc<"redditAutomationLogs">) => l.step === "autopilot.comment.completed").map((l) => {
      try { return JSON.parse(l.data || "{}").orderNumber as string; } catch { return undefined; }
    }).filter(Boolean) as string[]
  );

  for (const s of submittedOrders) {
    let payload: any = {};
    try { payload = JSON.parse(s.data || "{}"); } catch {}
    const order = payload.orderNumber as string | undefined;
    if (!order || completedSet.has(order)) continue;
    const status = await commentStatus(order);
    if (!status.ok) {
      await ctx.runMutation(internal.redditAutomations.createRedditLog, {
        projectId,
        step: "autopilot.comment.status_error",
        level: "error",
        message: status.error,
        data: JSON.stringify({ orderNumber: order }),
      });
      continue;
    }

    if (status.data.status === "Completed") {
      // Mark entity as replied
      try {
        if (payload.kind === "thread") {
          await ctx.db.patch(payload.entityId as Id<"redditThreads">, {
            isReplied: true,
            repliedAt: Date.now(),
            updatedAt: Date.now(),
          });
        } else if (payload.kind === "post") {
          await ctx.db.patch(payload.entityId as Id<"realtimeRedditPosts">, {
            isReplied: true,
            repliedAt: Date.now(),
            updatedAt: Date.now(),
          });
        }
      } catch {}
      await ctx.runMutation(internal.redditAutomations.createRedditLog, {
        projectId,
        step: "autopilot.comment.completed",
        level: "info",
        message: `Order completed ${order}`,
        data: JSON.stringify({ orderNumber: order }),
      });
    }
    await new Promise((r) => setTimeout(r, 200));
  }
}

