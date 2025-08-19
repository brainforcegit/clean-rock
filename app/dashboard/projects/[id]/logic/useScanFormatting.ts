"use client";

import { useMemo } from "react";

interface ScanData {
  _id?: any;
  type: "recurring" | "one-time";
  status: string;
  keywords: string[];
  recurringInterval?: "daily" | "weekly" | "monthly";
  nextRunAt?: number;
  lastRunCompletedAt?: number;
  createdAt: number;
}

/**
 * Pure formatting functions for scan data
 * Extracted from UI components to logic layer
 */
export function useScanFormatting() {
  return useMemo(() => ({
    formatScanDescription: (scan: ScanData) => {
      const { type, status, keywords, recurringInterval } = scan;
      
      const keywordCount = keywords?.length || 0;
      const typeText = type === "recurring" ? `Recurring ${recurringInterval}` : "One-time";
      const statusText = status === "completed" ? "completed" : 
                       status === "running" ? "in progress" :
                       status === "failed" ? "failed" :
                       status === "scheduled" ? "scheduled" :
                       status === "pending" ? "pending" :
                       status === "paused" ? "paused" : status;
      
      return `${typeText} scan ${statusText} • ${keywordCount} keywords`;
    },

    formatTimeAgo: (scan: ScanData) => {
      const { status, nextRunAt, lastRunCompletedAt } = scan;
      
      if (status === "scheduled" && nextRunAt) {
        const nextRun = new Date(nextRunAt);
        const now = new Date();
        const diffHours = Math.round((nextRun.getTime() - now.getTime()) / (1000 * 60 * 60));
        
        if (diffHours < 24) {
          return `Next run in ${diffHours} hours`;
        } else {
          const diffDays = Math.round(diffHours / 24);
          return `Next run in ${diffDays} days`;
        }
      }
      
      if (status === "running") {
        return "Currently running";
      }
      
      const scanTime = lastRunCompletedAt || scan.createdAt;
      const diffMs = Date.now() - scanTime;
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffHours / 24);
      
      if (diffHours < 1) return "Just completed";
      if (diffHours < 24) return `Completed ${diffHours} hours ago`;
      if (diffDays < 7) return `Completed ${diffDays} days ago`;
      return `Completed ${new Date(scanTime).toLocaleDateString()}`;
    },

    formatUpcomingTime: (nextRunAt: number) => {
      const nextRun = new Date(nextRunAt);
      const now = new Date();
      const diffHours = Math.round((nextRun.getTime() - now.getTime()) / (1000 * 60 * 60));
      const diffDays = Math.round(diffHours / 24);
      
      return diffHours < 24 ? `Starting in ${diffHours} hours` : `Starting in ${diffDays} days`;
    },

    sortScans: (scans: any[]) => {
      return [...scans].sort((a: any, b: any) => {
        const statusOrder = { running: 0, scheduled: 1, completed: 2, failed: 3, pending: 4, paused: 5 };
        const aOrder = statusOrder[a.status as keyof typeof statusOrder] ?? 6;
        const bOrder = statusOrder[b.status as keyof typeof statusOrder] ?? 6;
        
        if (aOrder !== bOrder) return aOrder - bOrder;
        
        return (b.lastRunCompletedAt || b.createdAt) - (a.lastRunCompletedAt || a.createdAt);
      });
    },

    getUpcomingRuns: (scans: any[]) => {
      return scans
        .filter((scan: any) => scan.type === "recurring" && scan.nextRunAt)
        .filter((scan: any) => {
          const nextRun = new Date(scan.nextRunAt!);
          const now = new Date();
          const diffDays = (nextRun.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
          return diffDays > 0 && diffDays <= 7;
        })
        .sort((a: any, b: any) => a.nextRunAt! - b.nextRunAt!);
    }
  }), []);
}