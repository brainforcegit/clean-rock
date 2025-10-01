/**
 * Smart Reply Detection - UI-only detection to highlight user's comment replies
 * that are already published on Reddit even when status hasn't updated yet.
 * This is VISUAL ONLY - does not modify database status.
 */

export interface Comment {
  _id: string;
  redditId: string;
  parentId?: string;
  body: string;
  author: string;
  depth: number;
}

export interface DetectionResult {
  isDetected: boolean;
  matchedComment?: Comment;
  matchScore?: number;
  matchReason?: string;
}

/**
 * Calculate similarity score between two strings (0-1)
 * Uses normalized Levenshtein distance for fuzzy matching
 */
function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();

  if (s1 === s2) return 1.0;

  // Levenshtein distance
  const matrix: number[][] = [];
  for (let i = 0; i <= s2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= s1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1, // insertion
          matrix[i - 1][j] + 1 // deletion
        );
      }
    }
  }

  const maxLength = Math.max(s1.length, s2.length);
  if (maxLength === 0) return 1.0;

  const distance = matrix[s2.length][s1.length];
  return 1 - distance / maxLength;
}

/**
 * Detect if a comment reply is already published in the Reddit thread
 * This is UI-only and does NOT update the database status
 *
 * @param parentCommentRedditId - Reddit ID of the parent comment (e.g., "t1_abc123" or "abc123")
 * @param expectedReplyText - The AI-generated reply text we're looking for
 * @param allComments - All comments in the thread
 * @returns Detection result with matched comment if found
 */
export function detectPublishedReply(
  parentCommentRedditId: string,
  expectedReplyText: string,
  allComments: Comment[]
): DetectionResult {
  if (!expectedReplyText || expectedReplyText.trim().length === 0) {
    return { isDetected: false };
  }

  // Find all direct children of the parent comment
  const childComments = allComments.filter(
    (c) => c.parentId === parentCommentRedditId || c.parentId === `t1_${parentCommentRedditId}`
  );

  if (childComments.length === 0) {
    return { isDetected: false };
  }

  // Look for exact or near-exact match
  let bestMatch: Comment | undefined;
  let bestScore = 0;
  let matchReason = "";

  const normalizedExpected = expectedReplyText.toLowerCase().trim();

  for (const comment of childComments) {
    const normalizedBody = comment.body.toLowerCase().trim();

    // 1. Exact match (case-insensitive)
    if (normalizedBody === normalizedExpected) {
      return {
        isDetected: true,
        matchedComment: comment,
        matchScore: 1.0,
        matchReason: "exact_match",
      };
    }

    // 2. Fuzzy match (95%+ similarity)
    const similarity = calculateSimilarity(normalizedBody, normalizedExpected);
    if (similarity >= 0.95 && similarity > bestScore) {
      bestMatch = comment;
      bestScore = similarity;
      matchReason = "fuzzy_match";
    }

    // 3. Contains full expected text (for cases where reply has extra formatting)
    if (normalizedBody.includes(normalizedExpected) && normalizedExpected.length > 50) {
      if (similarity > bestScore) {
        bestMatch = comment;
        bestScore = similarity;
        matchReason = "contains_match";
      }
    }

    // 4. Expected text contains the comment (for cases where submission was truncated)
    if (normalizedExpected.includes(normalizedBody) && normalizedBody.length > 50) {
      if (similarity > bestScore) {
        bestMatch = comment;
        bestScore = similarity;
        matchReason = "partial_match";
      }
    }
  }

  // Return best match if score is high enough (95%+ confidence)
  if (bestMatch && bestScore >= 0.95) {
    return {
      isDetected: true,
      matchedComment: bestMatch,
      matchScore: bestScore,
      matchReason,
    };
  }

  return { isDetected: false };
}

/**
 * Check if a specific comment in the tree matches the expected reply text
 * Used for highlighting comments that match pending replies
 */
export function isCommentMatchingReply(
  comment: Comment,
  expectedReplyText: string,
  parentCommentRedditId: string
): boolean {
  // Check if this comment is a direct child of the parent
  const isDirectChild =
    comment.parentId === parentCommentRedditId ||
    comment.parentId === `t1_${parentCommentRedditId}`;

  if (!isDirectChild) return false;

  // Check text similarity
  const normalizedComment = comment.body.toLowerCase().trim();
  const normalizedExpected = expectedReplyText.toLowerCase().trim();

  // Exact match
  if (normalizedComment === normalizedExpected) return true;

  // High similarity match (95%+)
  const similarity = calculateSimilarity(normalizedComment, normalizedExpected);
  return similarity >= 0.95;
}
