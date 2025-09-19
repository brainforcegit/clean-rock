import type { Id } from "../_generated/dataModel";
import type { DiscoveryPhase } from "./serpPipeline";

export type DiscoveryLogLevel = "info" | "warn" | "error";

export type DiscoveryLogStep =
  | "run:start"
  | "run:keywords:empty"
  | "phase:update"
  | "serp:start"
  | "serp:complete"
  | "reddit:hydrate:start"
  | "reddit:hydrate:success"
  | "reddit:hydrate:skip"
  | "reddit:hydrate:error"
  | "results:saved"
  | "run:completed";

export type DiscoveryLogEvent = {
  keyword?: string;
  phase?: DiscoveryPhase | "queued" | "completed";
  step: DiscoveryLogStep;
  level?: DiscoveryLogLevel;
  message: string;
  metadata?: Record<string, unknown>;
};

export type DiscoveryLogInput = {
  playbookId: Id<"redditAutomationsPlaybooks">;
  userId: Id<"users">;
  keyword?: string;
  phase?: DiscoveryPhase | "queued" | "completed";
  step: DiscoveryLogStep;
  level?: DiscoveryLogLevel;
  message: string;
  metadata?: Record<string, unknown>;
};

export async function insertDiscoveryLog(ctx: any, input: DiscoveryLogInput) {
  const metadata = input.metadata ? safeStringify(input.metadata) : undefined;

  await ctx.db.insert("redditAutomationsLogs", {
    playbookId: input.playbookId,
    userId: input.userId,
    keyword: input.keyword,
    phase: input.phase,
    step: input.step,
    level: input.level ?? "info",
    message: input.message.slice(0, 500),
    metadata,
    createdAt: Date.now(),
  });
}

function safeStringify(value: Record<string, unknown>) {
  try {
    return JSON.stringify(value).slice(0, 2000);
  } catch (error) {
    console.warn("Failed to stringify metadata", error);
    return undefined;
  }
}
