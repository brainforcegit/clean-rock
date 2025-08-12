/**
 * Determines if an error is related to subscription restrictions
 * @param error - The error message or object
 * @returns boolean indicating if this is a subscription-related error
 */
export function isSubscriptionError(error: string | null): boolean {
  if (!error) return false;
  
  const errorMessage = error.toLowerCase();
  return (
    errorMessage.includes('forbidden') ||
    errorMessage.includes('403') ||
    errorMessage.includes('upgrade') ||
    errorMessage.includes('premium') ||
    errorMessage.includes('subscription') ||
    errorMessage.includes('plan')
  );
}
