import type { Doc } from "../_generated/dataModel";

export function findComment(
  comments: Doc<"redditAutomationsMatches">["topComments"] | undefined,
  commentId: string,
) {
  if (!comments) return undefined;

  for (const comment of comments) {
    if (comment.id === commentId) return comment;
    const replies = comment.replies;
    if (replies) {
      const found = replies.find((reply) => reply.id === commentId);
      if (found) return found;
    }
  }

  return undefined;
}

export function buildReplyPrompt({
  playbook,
  match,
  comment,
}: {
  playbook: Doc<"redditAutomationsPlaybooks">;
  match: Doc<"redditAutomationsMatches">;
  comment?: ReturnType<typeof findComment>;
}) {
  const lines = [
    `Company domain: ${playbook.domain}`,
    playbook.businessSummary && `Business summary: ${playbook.businessSummary}`,
    match.title && `Reddit post title: ${match.title}`,
    match.body && `Reddit post body: ${match.body}`,
    comment && `Comment to reply: ${comment.body}`,
    "Instructions: Write a concise, friendly Reddit reply that offers help, lightly mentions the product if relevant, and avoids sounding like an ad.",
  ].filter(Boolean);

  return lines.join("\n\n");
}
