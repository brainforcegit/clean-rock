import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../convex/_generated/api";

// Hardcoded Convex URL as requested
const CONVEX_URL = "https://brave-chinchilla-40.convex.cloud";

export async function GET() {
  try {
    const client = new ConvexHttpClient(CONVEX_URL);
    // Prefer the indexed query if available; fall back to existing
    let data: any;
    try {
      // @ts-ignore dynamic access in case codegen not updated yet
      data = await (client as any).query((api as any).keywordEngineScans.getGlobalMostCitedSourcesByEngineIndexed, {});
    } catch {
      data = await client.query(api.keywordEngineScans.getGlobalMostCitedSourcesByEngine, {});
    }
    return NextResponse.json(data, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to load data" }, { status: 500 });
  }
}

