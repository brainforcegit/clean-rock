import { httpAction } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";
import { logAudit, logError, logInfo } from "./utils/logger";

// Helper function to validate update subscription input
const validateUpdateSubscriptionInput = (input: any) => {
  if (!input || typeof input !== 'object') {
    return { isValid: false, error: "Request body must be a JSON object" };
  }
  
  if (!input.djangoUserId || typeof input.djangoUserId !== 'string') {
    return { isValid: false, error: "djangoUserId is required and must be a string" };
  }
  
  if (input.currentCycleCreditsAvailable !== undefined) {
    if (typeof input.currentCycleCreditsAvailable !== 'number' || input.currentCycleCreditsAvailable < 0) {
      return { isValid: false, error: "currentCycleCreditsAvailable must be a non-negative number" };
    }
  }

  if (input.currentCycleCreditsConsumed !== undefined) {
    if (typeof input.currentCycleCreditsConsumed !== 'number' || input.currentCycleCreditsConsumed < 0) {
      return { isValid: false, error: "currentCycleCreditsConsumed must be a non-negative number" };
    }
  }

  if (input.subscriptionTier !== undefined) {
    if (typeof input.subscriptionTier !== 'string' || input.subscriptionTier.trim() === '') {
      return { isValid: false, error: "subscriptionTier must be a non-empty string" };
    }
  }
  
  if (input.subscriptionInterval !== undefined) {
    if (!["monthly", "annual"].includes(input.subscriptionInterval)) {
      return { isValid: false, error: "subscriptionInterval must be 'monthly' or 'annual'" };
    }
  }
  
  if (input.subscriptionStatus !== undefined) {
    if (!["active", "cancelled", "expired"].includes(input.subscriptionStatus)) {
      return { isValid: false, error: "subscriptionStatus must be 'active', 'cancelled', or 'expired'" };
    }
  }
  
  return { isValid: true, data: input };
};

// Helper function to format error responses
const formatErrorResponse = (message: string, statusCode: number = 400, details?: string) => {
  return new Response(JSON.stringify({ 
    success: false,
    error: message,
    ...(details && { details })
  }), {
    status: statusCode,
    headers: { "Content-Type": "application/json" },
  });
};

// Helper function to format success responses
const formatSuccessResponse = (data: any, message?: string) => {
  return new Response(JSON.stringify({ 
    success: true,
    ...(message && { message }),
    ...data
  }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};


/**
 * HTTP Action to update user credits, plan, and subscription interval
 * POST /api/user/update-subscription
 *
 * @description Updates user subscription details including credits, tier, interval, and status
 *
 * @param {string} djangoUserId - Required. The Django user ID from your auth system
 * @param {number} currentCycleCreditsAvailable - Optional. Number of credits available (must be >= 0)
 * @param {number} currentCycleCreditsConsumed - Optional. Number of credits consumed this cycle (must be >= 0)
 * @param {string} subscriptionTier - Optional. One of: "free", "pro", "enterprise"
 * @param {string} subscriptionInterval - Optional. One of: "monthly", "annual"
 * @param {string} subscriptionStatus - Optional. One of: "active", "cancelled", "expired"
 * 
 * @example Python request:
 * ```python
 * import requests
 * 
 * # Full update example
 * response = requests.post('https://your-convex-site.convex.site/api/user/update-subscription', 
 *     json={
 *         "djangoUserId": "user_123456",
 *         "currentCycleCreditsAvailable": 5500,
 *         "subscriptionTier": "pro",
 *         "subscriptionInterval": "monthly", 
 *         "subscriptionStatus": "active"
 *     }
 * )
 * 
 * # Partial update example (only credits)
 * response = requests.post('https://your-convex-site.convex.site/api/user/update-subscription',
 *     json={
 *         "djangoUserId": "user_123456",
 *         "currentCycleCreditsAvailable": 1000
 *     }
 * )
 * 
 * # Check response
 * if response.status_code == 200:
 *     data = response.json()
 *     print(f"Success: {data['message']}")
 *     print(f"Updated user: {data['user']}")
 * else:
 *     error = response.json()
 *     print(f"Error: {error['error']}")
 *     if 'details' in error:
 *         print(f"Details: {error['details']}")
 * ```
 * 
 * @returns Success (200):
 * {
 *   "success": true,
 *   "message": "User subscription updated successfully",
 *   "user": { ... user object with updated fields ... }
 * }
 * 
 * @returns Error (400/404/500):
 * {
 *   "success": false,
 *   "error": "Error message",
 *   "details": "Additional error details (optional)"
 * }
 */
export const updateUserSubscription = httpAction(async (ctx, request) => {
  try {
    // Parse request body
    let requestBody;
    try {
      requestBody = await request.json();
    } catch {
      return formatErrorResponse("Invalid JSON in request body");
    }

    // Validate input structure
    const validation = validateUpdateSubscriptionInput(requestBody);
    if (!validation.isValid) {
      return formatErrorResponse(validation.error || "Invalid input", 400);
    }

    const { djangoUserId, currentCycleCreditsAvailable, currentCycleCreditsConsumed, subscriptionTier, subscriptionInterval, subscriptionStatus } = validation.data;

    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || undefined;
    logAudit("http.user.update_subscription.request", { djangoUserId }, {
      ip,
      body: { currentCycleCreditsAvailable, currentCycleCreditsConsumed, subscriptionTier, subscriptionInterval, subscriptionStatus },
    });

    // Additional business logic validation
    if (currentCycleCreditsAvailable !== undefined && currentCycleCreditsAvailable < 0) {
      return formatErrorResponse("Credits cannot be negative");
    }

    // Call the internal mutation to update user
    const result = await ctx.runMutation(api.users.updateUserSubscription, {
      djangoUserId,
      currentCycleCreditsAvailable,
      currentCycleCreditsConsumed,
      subscriptionTier,
      subscriptionInterval,
      subscriptionStatus,
    });

    logAudit("http.user.update_subscription.success", { djangoUserId }, { updatedUserId: (result as any)?._id });
    return formatSuccessResponse(
      { user: result }, 
      "User subscription updated successfully"
    );

  } catch (error) {
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || undefined;
    logError("http.user.update_subscription.error", undefined, {
      ip,
      error: error instanceof Error ? error.message : "Unknown error",
    });
    if (error instanceof Error && error.message === "User not found") {
      return formatErrorResponse("User not found", 404);
    }
    
    return formatErrorResponse(
      "Failed to update user subscription", 
      500, 
      error instanceof Error ? error.message : "Unknown error"
    );
  }
});

/**
 * HTTP Action to get user information including credits, plan, and usage
 * GET /api/user/info?djangoUserId=<id>
 * 
 * @description Retrieves complete user profile including subscription details and credit usage
 * 
 * @param {string} djangoUserId - Required query parameter. The Django user ID from your auth system
 * 
 * @example Python request:
 * ```python
 * import requests
 * 
 * # Get user info
 * django_user_id = "user_123456"
 * response = requests.get(
 *     f'https://your-convex-site.convex.site/api/user/info?djangoUserId={django_user_id}'
 * )
 * 
 * # Check response
 * if response.status_code == 200:
 *     data = response.json()
 *     user = data['user']
 *     print(f"User email: {user['email']}")
 *     print(f"Credits available: {user['currentCycleCreditsAvailable']}")
 *     print(f"Credits consumed: {user['currentCycleCreditsConsumed']}")
 *     print(f"Subscription tier: {user['subscriptionTier']}")
 *     print(f"Subscription status: {user['subscriptionStatus']}")
 * elif response.status_code == 404:
 *     print("User not found")
 * else:
 *     error = response.json()
 *     print(f"Error: {error['error']}")
 * 
 * # Alternative with requests.params for cleaner URL handling
 * response = requests.get(
 *     'https://your-convex-site.convex.site/api/user/info',
 *     params={'djangoUserId': 'user_123456'}
 * )
 * ```
 * 
 * @returns Success (200):
 * {
 *   "success": true,
 *   "user": {
 *     "djangoUserId": "user_123456",
 *     "email": "user@example.com",
 *     "currentCycleCreditsAvailable": 1000,
 *     "currentCycleCreditsConsumed": 250,
 *     "lifetimeCreditsUsed": 2750,
 *     "subscriptionTier": "pro",
 *     "subscriptionInterval": "monthly",
 *     "subscriptionStatus": "active",
 *     "createdAt": 1640995200000,
 *     "updatedAt": 1640995200000
 *   }
 * }
 * 
 * @returns Error (400/404/500):
 * {
 *   "success": false,
 *   "error": "Error message",
 *   "details": "Additional error details (optional)"
 * }
 */
export const getUserInfo = httpAction(async (ctx, request) => {
  try {
    // Parse URL and validate query parameters
    const url = new URL(request.url);
    const djangoUserId = url.searchParams.get("djangoUserId");

    // Validate required parameters
    if (!djangoUserId) {
      return formatErrorResponse("djangoUserId query parameter is required");
    }

    // Validate djangoUserId format (should be non-empty string)
    if (typeof djangoUserId !== "string" || djangoUserId.trim() === "") {
      return formatErrorResponse("djangoUserId must be a valid non-empty string");
    }

    // Call the internal query to get user info
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || undefined;
    logInfo("http.user.info.request", { djangoUserId: djangoUserId.trim() || undefined }, { ip });
    const user = await ctx.runQuery(api.users.getUserByDjangoId, {
      djangoUserId: djangoUserId.trim(),
    });

    if (!user) {
      logInfo("http.user.info.not_found", { djangoUserId: djangoUserId.trim() || undefined }, { ip });
      return formatErrorResponse("User not found", 404);
    }

    logInfo("http.user.info.success", { convexUserId: user._id, djangoUserId: user.djangoUserId, email: user.email }, { ip });
    return formatSuccessResponse({
      user: {
        djangoUserId: user.djangoUserId,
        email: user.email,
        currentCycleCreditsAvailable: user.currentCycleCreditsAvailable,
        currentCycleCreditsConsumed: user.currentCycleCreditsConsumed,
        lifetimeCreditsUsed: user.lifetimeCreditsUsed,
        subscriptionTier: user.subscriptionTier,
        subscriptionInterval: user.subscriptionInterval,
        subscriptionStatus: user.subscriptionStatus,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }
    });

  } catch (error) {
    return formatErrorResponse(
      "Failed to retrieve user information", 
      500, 
      error instanceof Error ? error.message : "Unknown error"
    );
  }
});
