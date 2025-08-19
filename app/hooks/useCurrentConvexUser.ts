"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useDjangoUserId } from "../store/djangoUserIdStore";

/**
 * Hook to get the current user from Convex with real-time updates
 * Uses the djangoUserId from Zustand store to query Convex
 * @returns The current user document from Convex or null if not found
 */
export function useCurrentConvexUser() {
  const { djangoUserId } = useDjangoUserId();
  
  // Real-time subscription to user document in Convex
  // Will automatically update when user data changes in Convex
  const user = useQuery(
    api.users.getUserByDjangoId, 
    djangoUserId ? { djangoUserId } : "skip"
  );
  
  return user;
}