"use client";

import { useState, useMemo, useCallback } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useCurrentConvexUser } from "./useCurrentConvexUser";
import { toast } from "sonner";

export function useSentiment() {
  const user = useCurrentConvexUser();
  const userId = user?._id;
  const [brand, setBrand] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const brandSentimentApi = (api as any).brandSentiment;
  const reports = useQuery(brandSentimentApi.listReports as any, userId ? { userId, limit: 50 } : "skip");
  const historyLoading = reports === undefined;
  const run = useMutation(brandSentimentApi.createReport as any);

  const history = useMemo(() => (reports || []).map((r: any) => ({ id: r._id as unknown as string, brand: r.brand, status: r.status, createdAt: r.createdAt })), [reports]);

  const start = useCallback(async () => {
    if (!userId || !brand.trim()) return;
    setIsRunning(true);
    try {
      const res: any = await run({ userId, brand: brand.trim() });
      if (res?.ok && res.reportId) {
        setBrand("");
        return res;
      } else {
        toast.error(res?.error || "Not enough credits.");
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to start report.");
    } finally {
      setIsRunning(false);
    }
  }, [userId, brand, run]);

  return {
    brand, setBrand,
    isRunning,
    history,
    historyLoading,
    start,
  };
}
