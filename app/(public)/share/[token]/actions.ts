'use server';

import axios from "@/lib/axios";

/** Default (legacy) public scan – latest mutable scan row */
export async function getPublicScan(token: string) {
  try {
    const resp = await axios.get(`/api/scans/public/${token}/`);
    return { data: resp.data, error: null };
  } catch (error) {
    console.error("Failed loading public scan:", error);
    return { data: null, error: "Failed to load public scan data" };
  }
}

export async function getPublicScanByDate(token: string, date: string) {
  try {
    const url = `/api/scans/public/${token}/?date=${date}`;
    const resp = await axios.get(url);
    return { data: resp.data, error: null };
  } catch (error) {
    console.error("Failed loading public scan for date:", error);
    return { data: null, error: "Failed to load scan data" };
  }
}

/* ------------------------------------------------------------------
 * V2 execution-based helpers
 * ------------------------------------------------------------------*/

// List all executions (immutable snapshots) for this public share token
export async function getPublicExecutionHistory(token: string) {
  try {
    const resp = await axios.get(`/api/scans/public/${token}/execution_history/`);
    // API returns { count, results: [...] }
    return { data: resp.data, error: null };
  } catch (error) {
    console.error("Failed loading public execution history:", error);
    return { data: null, error: "Failed to load execution history" };
  }
}

// Get a single execution snapshot (date in YYYY-MM-DD ISO form)
export async function getPublicExecutionByDate(token: string, dateISO: string) {
  try {
    const resp = await axios.get(`/api/scans/public/${token}/history/${dateISO}/`);
    return { data: resp.data, error: null };
  } catch (error) {
    console.error("Failed loading public execution by date:", error);
    return { data: null, error: "Failed to load execution snapshot" };
  }
}
