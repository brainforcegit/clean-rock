/**
 * Stripe Product Configuration - Environment-Aware
 *
 * Single source of truth for Stripe product-to-plan mappings and credit allocations.
 * Automatically detects TEST vs LIVE mode from STRIPE_SECRET_KEY environment variable.
 * Ported from Django: buildfast-core/apps/articles/config/plans.py
 *
 * Usage:
 *   getPlanConfig(productId)    - Automatically uses correct environment
 *   getCreditPack(productId)    - Automatically uses correct environment
 *   isTestMode()                - Check current environment
 */

export interface PlanConfig {
  planKey: string;
  planName: string;
  displayName: string;
  description: string;
  creditsMonthly: number;
  creditsYearly: number;
}

export interface OneTimeCreditPack {
  name: string;
  credits: number;
}

/**
 * Detect if we're in TEST mode based on Stripe secret key
 * Returns true if using sk_test_*, false if using sk_live_*
 */
export function isTestMode(): boolean {
  const stripeKey = process.env.STRIPE_SECRET_KEY || "";
  return stripeKey.startsWith("sk_test_");
}

/**
 * Get current environment name for logging
 */
export function getEnvironmentName(): "TEST" | "LIVE" {
  return isTestMode() ? "TEST" : "LIVE";
}

// ============================================================================
// PLAN CONFIGURATIONS (shared between TEST and LIVE)
// ============================================================================

const STARTER_PLAN: Omit<PlanConfig, "planKey"> = {
  planName: "Starter",
  displayName: "Starter",
  description: "Perfect for solo site owners or small projects.",
  creditsMonthly: 700,
  creditsYearly: 8400, // 700 × 12 (monthly drip)
};

const GROWTH_PLAN: Omit<PlanConfig, "planKey"> = {
  planName: "Growth",
  displayName: "Growth",
  description: "Best for growing teams managing multiple sites.",
  creditsMonthly: 5500,
  creditsYearly: 66000, // 5,500 × 12 (monthly drip)
};

const SCALE_PLAN: Omit<PlanConfig, "planKey"> = {
  planName: "Scale",
  displayName: "Scale",
  description: "Built for agencies & enterprises.",
  creditsMonthly: 30000,
  creditsYearly: 360000, // 30,000 × 12 (monthly drip)
};

const ENTERPRISE_PLAN: Omit<PlanConfig, "planKey"> = {
  planName: "Enterprise",
  displayName: "Enterprise",
  description: "For high-volume teams with custom workflows.",
  creditsMonthly: 150000,
  creditsYearly: 1800000, // 150,000 × 12 (monthly drip)
};

// ============================================================================
// CREDIT PACK CONFIGURATIONS (shared between TEST and LIVE)
// ============================================================================

const MINI_PACK: OneTimeCreditPack = {
  name: "LEAD_CREDITS_MINI",
  credits: 1000,
};

const GROWTH_PACK: OneTimeCreditPack = {
  name: "LEAD_CREDITS_GROWTH",
  credits: 5000,
};

const AGENCY_PACK: OneTimeCreditPack = {
  name: "LEAD_CREDITS_AGENCY",
  credits: 15000,
};

const ENTERPRISE_PACK: OneTimeCreditPack = {
  name: "LEAD_CREDITS_ENTERPRISE_PACK",
  credits: 80000,
};

// ============================================================================
// LIVE MODE PRODUCT IDS
// ============================================================================

const LIVE_SUBSCRIPTION_PRODUCTS: Record<string, PlanConfig> = {
  "prod_Sv0ANaUtyrKvNp": { ...STARTER_PLAN, planKey: "STARTER" },
  "prod_Sv0B0W5Q9clZLl": { ...GROWTH_PLAN, planKey: "GROWTH" },
  "prod_Sv0ChP9bTA3Y8v": { ...SCALE_PLAN, planKey: "SCALE" },
  "prod_T77w98mekSTeMV": { ...ENTERPRISE_PLAN, planKey: "ENTERPRISE" },
};

const LIVE_CREDIT_PACKS: Record<string, OneTimeCreditPack> = {
  "prod_TBZUr5wSuCVfW8": MINI_PACK,
  "prod_TBZVmvXrAvI1Iu": GROWTH_PACK,
  "prod_TBZVYhNSjQu3fL": AGENCY_PACK,
  "prod_TBZWiYme3GmsGp": ENTERPRISE_PACK,
};

// ============================================================================
// TEST MODE PRODUCT IDS
// ============================================================================

const TEST_SUBSCRIPTION_PRODUCTS: Record<string, PlanConfig> = {
  "prod_TJqicfCBkSbZ0X": { ...STARTER_PLAN, planKey: "STARTER" },
  "prod_TJqjGdtoynO1qx": { ...GROWTH_PLAN, planKey: "GROWTH" },
  "prod_TJqjqTRZ5vJUVc": { ...SCALE_PLAN, planKey: "SCALE" },
  "prod_TJqj6zCnbqX54H": { ...ENTERPRISE_PLAN, planKey: "ENTERPRISE" },
};

const TEST_CREDIT_PACKS: Record<string, OneTimeCreditPack> = {
  "prod_TJqjPOYu8vNHjM": MINI_PACK,
  "prod_TJqjg3yAUxQcXi": GROWTH_PACK,
  "prod_TJqjtPOzgw3B9J": AGENCY_PACK,
  "prod_TJqkxiU2hV10n5": ENTERPRISE_PACK,
};

// ============================================================================
// UNIFIED EXPORT (supports both TEST and LIVE automatically)
// ============================================================================

/**
 * All subscription products (TEST + LIVE combined)
 * Use getPlanConfig() for environment-aware lookups
 */
export const SUBSCRIPTION_PRODUCTS: Record<string, PlanConfig> = {
  ...LIVE_SUBSCRIPTION_PRODUCTS,
  ...TEST_SUBSCRIPTION_PRODUCTS,
};

/**
 * All one-time credit packs (TEST + LIVE combined)
 * Use getCreditPack() for environment-aware lookups
 */
export const ONE_TIME_CREDIT_PACKS: Record<string, OneTimeCreditPack> = {
  ...LIVE_CREDIT_PACKS,
  ...TEST_CREDIT_PACKS,
};

// ============================================================================
// ENVIRONMENT-AWARE GETTERS
// ============================================================================

/**
 * Get current environment's subscription products
 */
export function getActiveSubscriptionProducts(): Record<string, PlanConfig> {
  return isTestMode() ? TEST_SUBSCRIPTION_PRODUCTS : LIVE_SUBSCRIPTION_PRODUCTS;
}

/**
 * Get current environment's credit packs
 */
export function getActiveCreditPacks(): Record<string, OneTimeCreditPack> {
  return isTestMode() ? TEST_CREDIT_PACKS : LIVE_CREDIT_PACKS;
}

/**
 * Get plan configuration for a subscription product
 * Works with both TEST and LIVE product IDs
 */
export function getPlanConfig(productId: string): PlanConfig | null {
  return SUBSCRIPTION_PRODUCTS[productId] || null;
}

/**
 * Get credit pack configuration for a one-time purchase
 * Works with both TEST and LIVE product IDs
 */
export function getCreditPack(productId: string): OneTimeCreditPack | null {
  return ONE_TIME_CREDIT_PACKS[productId] || null;
}

/**
 * Check if product is a subscription plan (TEST or LIVE)
 */
export function isSubscriptionProduct(productId: string): boolean {
  return productId in SUBSCRIPTION_PRODUCTS;
}

/**
 * Check if product is a one-time credit pack (TEST or LIVE)
 */
export function isCreditPack(productId: string): boolean {
  return productId in ONE_TIME_CREDIT_PACKS;
}

/**
 * Get credits for a plan based on billing interval
 */
export function getCreditsForInterval(
  productId: string,
  interval: "month" | "year"
): number {
  const config = getPlanConfig(productId);
  if (!config) return 0;

  return interval === "year" ? config.creditsYearly : config.creditsMonthly;
}

/**
 * Validate that a product ID belongs to the current environment
 * Useful for webhook validation
 */
export function isValidForCurrentEnvironment(productId: string): boolean {
  const activeProducts = isTestMode()
    ? { ...TEST_SUBSCRIPTION_PRODUCTS, ...TEST_CREDIT_PACKS }
    : { ...LIVE_SUBSCRIPTION_PRODUCTS, ...LIVE_CREDIT_PACKS };

  return productId in activeProducts;
}

/**
 * Get all product IDs for the current environment
 */
export function getAllProductIds(): string[] {
  const activeSubscriptions = getActiveSubscriptionProducts();
  const activePacks = getActiveCreditPacks();
  return [...Object.keys(activeSubscriptions), ...Object.keys(activePacks)];
}

// ============================================================================
// PRODUCT ID MAPPING (for migrations and debugging)
// ============================================================================

/**
 * Map TEST product ID to LIVE product ID (for reference)
 */
export const TEST_TO_LIVE_MAP: Record<string, string> = {
  // Subscription Plans
  "prod_TJqicfCBkSbZ0X": "prod_Sv0ANaUtyrKvNp", // Starter
  "prod_TJqjGdtoynO1qx": "prod_Sv0B0W5Q9clZLl", // Growth
  "prod_TJqjqTRZ5vJUVc": "prod_Sv0ChP9bTA3Y8v", // Scale
  "prod_TJqj6zCnbqX54H": "prod_T77w98mekSTeMV", // Enterprise
  // Credit Packs
  "prod_TJqjPOYu8vNHjM": "prod_TBZUr5wSuCVfW8", // Mini
  "prod_TJqjg3yAUxQcXi": "prod_TBZVmvXrAvI1Iu", // Growth
  "prod_TJqjtPOzgw3B9J": "prod_TBZVYhNSjQu3fL", // Agency
  "prod_TJqkxiU2hV10n5": "prod_TBZWiYme3GmsGp", // Enterprise
};

/**
 * Map LIVE product ID to TEST product ID (for reference)
 */
export const LIVE_TO_TEST_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(TEST_TO_LIVE_MAP).map(([test, live]) => [live, test])
);
