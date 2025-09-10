import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../convex/_generated/api";

// Hardcoded to production Convex deployment
const CONVEX_URL = "https://proper-chicken-113.convex.cloud";

// Helper to check if a domain is a Vertex AI redirect
const isVertexRedirect = (domain: string): boolean => {
  return domain.includes('vertexaisearch') || 
         domain.includes('grounding-api-redirect') || 
         domain.includes('vertexaisearch.cloud.google.com');
};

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
    
    // Filter out Vertex redirect URLs from Gemini results
    if (data && data.gemini) {
      data.gemini = data.gemini.filter((source: any) => !isVertexRedirect(source.domain));
    }
    
    return NextResponse.json(data, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to load data" }, { status: 500 });
  }
}
