"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useCurrentConvexUser } from "./useCurrentConvexUser";
import type { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

export function useSentiment() {
  const user = useCurrentConvexUser();
  const userId = user?._id;
  const [brand, setBrand] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [selectedId, setSelectedId] = useState<Id<"brandSentimentReports"> | null>(null);

  const reports = useQuery(api.brandSentiment.listReports as any, userId ? { userId, limit: 50 } : "skip");
  const run = useMutation(api.brandSentiment.createReport as any);
  const current = useQuery(api.brandSentiment.getReport as any, userId && selectedId ? { reportId: selectedId, userId } : "skip");

  const history = useMemo(() => (reports || []).map((r: any) => ({ id: r._id as unknown as string, brand: r.brand, status: r.status, createdAt: r.createdAt })), [reports]);

  useEffect(() => {
    if (!selectedId && reports && reports.length > 0) setSelectedId(reports[0]._id as Id<"brandSentimentReports">);
  }, [reports, selectedId]);

  const start = useCallback(async () => {
    if (!userId || !brand.trim()) return;
    setIsRunning(true);
    try {
      const res: any = await run({ userId, brand: brand.trim() });
      if (res?.ok && res.reportId) {
        setSelectedId(res.reportId as Id<"brandSentimentReports">);
        setBrand("");
      } else {
        toast.error(res?.error || "Not enough credits.");
      }
    } catch (e: any) {
      toast.error(e?.message || "Failed to start report.");
    } finally { setIsRunning(false); }
  }, [userId, brand, run]);

  return {
    brand, setBrand,
    isRunning,
    history,
    selectedId,
    setSelectedId: (id: string) => setSelectedId(id as any),
    current,
    start,
  };
}
