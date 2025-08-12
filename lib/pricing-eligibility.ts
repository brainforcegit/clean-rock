/**
 * Utility functions for determining pricing plan eligibility based on user signup date
 */

/**
 * Checks if a user is eligible for the new pricing plan based on their signup date
 * Users who signed up on or after August 6, 2025 are eligible for the new pricing
 * 
 * @param userCreatedAt - The user's creation date (can be string or Date)
 * @returns boolean - true if eligible for new pricing, false otherwise
 */
export function isEligibleForNewPricing(userCreatedAt: string | Date | undefined | null): boolean {
  if (!userCreatedAt) {
    return false;
  }

  try {
    const signupDate = new Date(userCreatedAt);
    const eligibilityDate = new Date('2025-08-06T00:00:00Z'); // August 6, 2025
    
    return signupDate >= eligibilityDate;
  } catch (error) {
    console.error('Error parsing user creation date:', error);
    return false;
  }
}

/**
 * Gets the eligibility cutoff date for new pricing
 * @returns Date - The cutoff date for new pricing eligibility
 */
export function getPricingEligibilityDate(): Date {
  return new Date('2025-08-06T00:00:00Z');
}