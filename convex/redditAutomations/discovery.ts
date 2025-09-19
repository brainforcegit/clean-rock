import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import {
  discoverMatchesFromKeywords,
  type KeywordDiscoveryEvent,
} from "./serpPipeline";
import type { DiscoveryLogEvent } from "./logs";

export async function performDiscovery(
  ctx: any,
  meta: { playbookId: Id<"redditAutomationsPlaybooks">; userId: Id<"users"> },
) {
  const { playbookId, userId } = meta;

  await ctx.runMutation(api.redditAutomations.patchPlaybookStatus as any, {
    playbookId,
    values: {
      lastDiscoveryStartedAt: Date.now(),
      latestDiscoveryStatus: "running",
      latestDiscoveryPhase: "collecting-serp",
      updatedAt: Date.now(),
    },
  });

  const playbook = await ctx.runQuery(api.redditAutomations.getPlaybookRaw as any, {
    playbookId,
    userId,
  });
  if (!playbook) throw new Error("Playbook not found");

  const requestedKeywords = playbook.recommendedKeywords ?? [];
  const logContext = { playbookId, userId } as const;

  await appendDiscoveryLog(ctx, logContext, {
    step: "run:start",
    phase: "collecting-serp",
    message: `Discovery run started with ${requestedKeywords.length} keywords`,
  });

  if (!requestedKeywords.length) {
    await appendDiscoveryLog(ctx, logContext, {
      step: "run:keywords:empty",
      level: "warn",
      message: "Playbook has no recommended keywords. Discovery run ended early.",
    });

    await ctx.runMutation(api.redditAutomations.patchPlaybookStatus as any, {
      playbookId,
      values: {
        latestDiscoveryStatus: "completed",
        latestDiscoveryPhase: "completed",
        lastDiscoveryCompletedAt: Date.now(),
        updatedAt: Date.now(),
      },
    });

    await appendDiscoveryLog(ctx, logContext, {
      step: "run:completed",
      phase: "completed",
      message: "Discovery run completed without keywords.",
    });

    return { matchCount: 0 };
  }

  const { matches, seenIds } = await discoverMatchesFromKeywords(
    { userId, playbookId },
    requestedKeywords,
    {
      onPhaseChange: async (phase) => {
        await ctx.runMutation(api.redditAutomations.patchPlaybookStatus as any, {
          playbookId,
          values: { latestDiscoveryPhase: phase, updatedAt: Date.now() },
        });

        await appendDiscoveryLog(ctx, logContext, {
          step: "phase:update",
          phase,
          message: `Phase advanced to ${phase}`,
        });
      },
      onKeywordEvent: async (event: KeywordDiscoveryEvent) => {
        await appendDiscoveryLog(ctx, logContext, {
          keyword: event.keyword,
          step: event.step,
          level: event.level,
          message: event.message,
          metadata: event.metadata,
        });
      },
    },
  );

  await ctx.runMutation(api.redditAutomations.patchPlaybookStatus as any, {
    playbookId,
    values: {
      latestDiscoveryPhase: "saving-results",
      updatedAt: Date.now(),
    },
  });

  await appendDiscoveryLog(ctx, logContext, {
    step: "phase:update",
    phase: "saving-results",
    message: "Persisting hydrated Reddit matches",
  });

  await ctx.runMutation(api.redditAutomations.saveDiscoveryBatch as any, {
    userId,
    playbookId,
    matches,
    seenIds,
  });

  await appendDiscoveryLog(ctx, logContext, {
    step: "results:saved",
    message: `Saved ${matches.length} matches (${seenIds.length} unique threads)`,
    metadata: { matches: matches.length, uniqueThreads: seenIds.length },
  });

  await ctx.runMutation(api.redditAutomations.patchPlaybookStatus as any, {
    playbookId,
    values: {
      lastDiscoveryCompletedAt: Date.now(),
      latestDiscoveryStatus: "completed",
      latestDiscoveryPhase: "completed",
      updatedAt: Date.now(),
    },
  });

  await appendDiscoveryLog(ctx, logContext, {
    step: "run:completed",
    phase: "completed",
    message: "Discovery run completed successfully.",
  });

  return { matchCount: seenIds.length };
}

async function appendDiscoveryLog(
  ctx: any,
  meta: { playbookId: Id<"redditAutomationsPlaybooks">; userId: Id<"users"> },
  event: DiscoveryLogEvent,
) {
  await ctx.runMutation(api.redditAutomations.appendDiscoveryLog as any, {
    playbookId: meta.playbookId,
    userId: meta.userId,
    keyword: event.keyword,
    phase: event.phase,
    step: event.step,
    level: event.level,
    message: event.message,
    metadata: event.metadata,
  });
}
