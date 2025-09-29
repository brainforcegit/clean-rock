export type SubredditAccessBlock = {
  type: string;
  step: string;
  message: string;
};

const SUBREDDIT_ACCESS_BLOCKS: Record<string, SubredditAccessBlock> = {
  private: {
    type: "private",
    step: "skip_private_subreddit",
    message: "🚷 Skipping private subreddit discussion",
  },
  restricted: {
    type: "restricted",
    step: "skip_restricted_subreddit",
    message: "🚷 Skipping restricted subreddit discussion (membership required)",
  },
  gold_only: {
    type: "gold_only",
    step: "skip_gold_only_subreddit",
    message: "🥇 Skipping Reddit Premium-only subreddit discussion",
  },
  gold_restricted: {
    type: "gold_restricted",
    step: "skip_gold_restricted_subreddit",
    message: "🥇 Skipping Reddit Premium-only subreddit discussion",
  },
  employees_only: {
    type: "employees_only",
    step: "skip_employees_only_subreddit",
    message: "🏢 Skipping employees-only subreddit discussion",
  },
  archived: {
    type: "archived",
    step: "skip_archived_subreddit",
    message: "🗄️ Skipping archived subreddit discussion (read-only community)",
  },
};

export function getSubredditAccessBlock(subredditType?: string | null): SubredditAccessBlock | null {
  if (!subredditType) {
    return null;
  }

  const normalized = subredditType.toLowerCase();
  return SUBREDDIT_ACCESS_BLOCKS[normalized] ?? null;
}

type ThreadBody = { selftext?: string | null };

export function isThreadBodyUnavailable(thread: ThreadBody): boolean {
  if (!thread.selftext) {
    return false;
  }

  const normalized = thread.selftext.trim().toLowerCase();
  return normalized === "[removed]" || normalized === "[deleted]";
}

type ThreadCommentabilityShape = {
  isArchived?: boolean | null;
  isLocked?: boolean | null;
  isRemoved?: boolean | null;
  isQuarantined?: boolean | null;
  subredditType?: string | null;
  selftext?: string | null;
};

export function isThreadCommentable(thread: ThreadCommentabilityShape): boolean {
  if (thread.isArchived || thread.isLocked || thread.isRemoved || thread.isQuarantined) {
    return false;
  }

  if (getSubredditAccessBlock(thread.subredditType)) {
    return false;
  }

  return !isThreadBodyUnavailable(thread);
}
