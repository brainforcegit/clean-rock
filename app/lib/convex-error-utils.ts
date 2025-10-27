/**
 * Extract clean, user-friendly error message from Convex error wrappers
 *
 * Handles formats like:
 * - "[CONVEX M(...)] [Request ID: ...] Server Error <message>"
 * - "Uncaught Error: <message> at handler..."
 *
 * @param error - Error object from Convex mutation/action
 * @param fallback - Default message if extraction fails
 * @returns Clean error message suitable for toast notifications
 */
export function extractConvexError(error: unknown, fallback = "An error occurred"): string {
  if (!(error instanceof Error)) {
    return fallback;
  }

  const msg = error.message;

  // Try to extract from "[CONVEX M(...)] [Request ID: ...] Server Error <message>" format
  const convexMatch = msg.match(/\[CONVEX[^\]]*\]\s*\[Request ID:[^\]]*\]\s*(?:Server Error\s*)?(?:Called by client\s*)?(.*?)(?:\s+at\s+|$)/s);
  if (convexMatch && convexMatch[1].trim()) {
    return convexMatch[1].trim();
  }

  // Try to extract from "Uncaught Error: <message>" format
  const uncaughtMatch = msg.match(/Uncaught Error:\s*(.+?)(?:\s+at\s+handler|$)/s);
  if (uncaughtMatch && uncaughtMatch[1].trim()) {
    return uncaughtMatch[1].trim();
  }

  // Return original message if no pattern matched
  return msg || fallback;
}
