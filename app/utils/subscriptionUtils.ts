/**
 * Subscription utility functions for handling plan tier comparisons
 * Supports both legacy title case ("Starter") and new all-caps ("STARTER") formats
 */

/**
 * Normalize subscription tier for comparison
 * @param tier - Subscription tier (e.g., "Starter", "STARTER", "free", "FREE")
 * @returns Normalized uppercase tier (e.g., "STARTER", "FREE")
 */
export function normalizeSubscriptionTier(tier: string | undefined | null): string {
  if (!tier) return "FREE";
  return tier.toUpperCase();
}

/**
 * Check if user is on free tier
 * @param tier - User's subscription tier
 * @returns True if user is on free tier
 */
export function isFreeTier(tier: string | undefined | null): boolean {
  const normalized = normalizeSubscriptionTier(tier);
  return normalized === "FREE";
}

/**
 * Check if user's plan matches a specific tier
 * @param userTier - User's current subscription tier
 * @param targetTier - Target tier to compare against
 * @returns True if tiers match (case-insensitive)
 */
export function isPlanTier(userTier: string | undefined | null, targetTier: string): boolean {
  return normalizeSubscriptionTier(userTier) === normalizeSubscriptionTier(targetTier);
}

/**
 * Check if user has access to a specific tier or higher
 * @param userTier - User's current subscription tier
 * @param requiredTier - Minimum required tier
 * @returns True if user has sufficient access
 */
export function hasTierAccess(userTier: string | undefined | null, requiredTier: string): boolean {
  const tierHierarchy = ["FREE", "STARTER", "GROWTH", "SCALE", "ENTERPRISE"];
  const userLevel = tierHierarchy.indexOf(normalizeSubscriptionTier(userTier));
  const requiredLevel = tierHierarchy.indexOf(normalizeSubscriptionTier(requiredTier));

  return userLevel >= requiredLevel;
}
