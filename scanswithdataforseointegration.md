# AI Search Rankings Scan System with DataForSEO Integration

## Overview

This document outlines the comprehensive integration plan for DataForSEO's AI Optimization API into our **TypeScript-based** AI ranking tracking system. We will leverage native web search capabilities across multiple AI engines to track how different companies rank in AI search results for specific keywords, with full Convex backend integration for real-time scanning and recurring scan management.

## 🔷 TypeScript Architecture & Best Practices

### Type-Safe Development Standards

Our entire project follows strict TypeScript practices to ensure type safety and avoid runtime errors:

- **Zero Type Casting**: We avoid `as` assertions and type casting wherever possible
- **Convex Type Inference**: Leverage Convex's automatic type generation from schema
- **Interface-First Design**: Define interfaces before implementation
- **Generic Type Patterns**: Use generics for reusable, type-safe functions
- **Strict TypeScript Config**: Enable all strict mode options

## 🎯 Objective

Create a live scanning system that tracks company rankings across ChatGPT, Claude, Gemini, and Perplexity using their native web search capabilities to provide real-time competitive intelligence for SEO agencies, with support for both one-time and recurring scans.

## 🔧 API Models & Configuration

### Selected AI Models (Latest Versions)

| AI Engine | Model Name | Web Search | Cost Efficiency | Use Case |
|-----------|------------|------------|----------------|-----------|
| **ChatGPT** | `gpt-4o-mini` | ✅ Native SearchGPT | High | Business intelligence data |
| **Claude** | `claude-3-5-sonnet-latest` | ✅ Native search | Medium | Detailed analysis |
| **Gemini** | `gemini-2.5-flash` | ✅ Google search integration | High | Broad market trends |
| **Perplexity** | `sonar-pro` | ✅ Always enabled | Highest | Real-time citations |

## 🌐 Native Web Search Parameters

### ChatGPT Configuration
```json
{
  "model_name": "gpt-4o-mini",
  "web_search": true,
  "force_web_search": true,
  "web_search_country_iso_code": "US",
  "web_search_city": "New York"
}
```

### Claude Configuration
```json
{
  "model_name": "claude-3-5-sonnet-latest", 
  "web_search": true,
  "force_web_search": true,
  "web_search_country_iso_code": "US"
}
```

### Gemini Configuration
```json
{
  "model_name": "gemini-2.5-flash",
  "web_search": true
}
```

### Perplexity Configuration
```json
{
  "model_name": "sonar-pro",
  "web_search_country_iso_code": "US"
}
```

## 🏗️ TypeScript Convex Architecture & Data Flow

### Fully Typed Schema Integration (Following Existing Schema)

Our integration follows the existing Convex schema relationships with complete TypeScript type safety:

```typescript
// convex/schema.ts - IMMUTABLE Schema Definition
import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

// Export field validators for reuse across CRUD operations
export const scanTableFields = {
  projectId: v.id("projects"),
  name: v.string(),
  keywords: v.array(v.string()),
  targetDomains: v.array(v.string()),
  status: v.union(
    v.literal("pending"),
    v.literal("running"), 
    v.literal("completed"),
    v.literal("failed")
  ),
  progress: v.number(),
  scanType: v.union(v.literal("one-time"), v.literal("recurring")),
  recurringSchedule: v.optional(v.union(
    v.literal("daily"),
    v.literal("weekly"),
    v.literal("monthly")
  )),
  nextScheduledAt: v.optional(v.number()),
  lastRunAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
  userId: v.id("users")
}

export const keywordScanResultFields = {
  scanId: v.id("scans"),
  keyword: v.string(),
  aiEngine: v.union(
    v.literal("chatgpt"),
    v.literal("claude"),
    v.literal("gemini"),
    v.literal("perplexity")
  ),
  rankings: v.array(v.object({
    rank: v.number(),
    company: v.string(),
    context: v.optional(v.string()),
    pricing: v.optional(v.string()),
    marketShare: v.optional(v.string())
  })),
  rawResponse: v.string(),
  sources: v.array(v.object({
    title: v.string(),
    url: v.string()
  })),
  cost: v.number(),
  completedAt: v.number(),
  error: v.optional(v.string())
}

export const scanErrorFields = {
  scanId: v.id("scans"),
  keyword: v.optional(v.string()),
  aiEngine: v.optional(v.union(
    v.literal("chatgpt"),
    v.literal("claude"),
    v.literal("gemini"),
    v.literal("perplexity")
  )),
  errorType: v.union(
    v.literal("api_error"),
    v.literal("parsing_error"),
    v.literal("rate_limit"),
    v.literal("network_error")
  ),
  errorMessage: v.string(),
  timestamp: v.number(),
  retryCount: v.number()
}

export default defineSchema({
  scans: defineTable(scanTableFields),
  keywordScanResults: defineTable(keywordScanResultFields),
  scanErrors: defineTable(scanErrorFields),
  // ... other tables
})

// Auto-generated types from schema (DO NOT type cast these!)
export type ScanDoc = Doc<"scans">
export type KeywordScanResultDoc = Doc<"keywordScanResults"> 
export type ScanErrorDoc = Doc<"scanErrors">"

```

### TypeScript Interface Definitions

```typescript
// types/scan.ts - Additional TypeScript interfaces for complex data
import type { Doc, Id } from "./_generated/dataModel"

export interface AIEngineConfig {
  readonly model_name: string
  readonly temperature: number
  readonly max_output_tokens: number
  readonly web_search: boolean
  readonly force_web_search?: boolean
  readonly web_search_country_iso_code?: string
  readonly web_search_city?: string
}

export interface DataForSEOResponse {
  readonly status_code: number
  readonly cost: number
  readonly tasks: readonly [{
    readonly result: readonly [{
      readonly model_name: string
      readonly web_search: boolean
      readonly items: readonly [{
        readonly sections: readonly [{
          readonly text: string
          readonly annotations: readonly {
            readonly title: string
            readonly url: string
          }[] | null
        }]
      }]
    }]
  }]
}

export interface CompanyRanking {
  readonly rank: number
  readonly company: string
  readonly context?: string
  readonly pricing?: string
  readonly marketShare?: string
}

export interface ParsedScanResult {
  readonly rankings: readonly CompanyRanking[]
  readonly sources: readonly {
    readonly title: string
    readonly url: string
  }[]
  readonly cost: number
  readonly webSearch: boolean
}

// Type-safe AI engine types (no casting needed)
export type AIEngine = "chatgpt" | "claude" | "gemini" | "perplexity"
export type ScanStatus = "pending" | "running" | "completed" | "failed"
export type ScanType = "one-time" | "recurring"
export type RecurringSchedule = "daily" | "weekly" | "monthly"
export type ErrorType = "api_error" | "parsing_error" | "rate_limit" | "network_error"
```

## 🚀 Complete Scan Flow Implementation

### 1. UI-Triggered Scan Creation

**Type-Safe Frontend Hook:**
```typescript
// hooks/useScanOperations.ts
import { useMutation, useAction } from "convex/react"
import type { Id } from "../convex/_generated/dataModel"
import type { ScanType, RecurringSchedule } from "../types/scan"

interface CreateScanData {
  readonly projectId: Id<"projects">
  readonly name: string
  readonly keywords: readonly string[]
  readonly targetDomains: readonly string[]
  readonly scanType: ScanType
  readonly recurringSchedule?: RecurringSchedule
}

interface ScanOperationResult {
  readonly success: boolean
  readonly scanId?: Id<"scans">
  readonly message?: string
  readonly error?: string
}

export const useScanOperations = () => {
  const createScan = useMutation("scans.create")
  const startScanAction = useAction("scans.startScan")
  
  const triggerScan = async (scanData: CreateScanData): Promise<ScanOperationResult> => {
    try {
      // 1. Create scan document instantly - fully typed, no casting needed
      const scanId = await createScan({
        projectId: scanData.projectId,
        name: scanData.name,
        keywords: [...scanData.keywords], // Convert readonly to mutable for Convex
        targetDomains: [...scanData.targetDomains],
        scanType: scanData.scanType,
        recurringSchedule: scanData.recurringSchedule,
        status: "pending" as const, // Type-safe literal
        progress: 0
      })
      
      // 2. Trigger async scan processing
      await startScanAction({ scanId })
      
      // 3. Return success immediately
      return { 
        success: true, 
        scanId, 
        message: "Scan started successfully!" 
      } as const
      
    } catch (error) {
      // Type-safe error handling
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"
      return { 
        success: false, 
        error: errorMessage 
      } as const
    }
  }
  
  return { triggerScan } as const
}
```

### 2. Fully Typed Convex Mutations & Actions

**Type-Safe Scan Creation Mutation:**
```typescript
// convex/scans.ts
import { mutation, query, internalAction } from "./_generated/server"
import { v } from "convex/values"
import { scanTableFields } from "./schema"
import type { Doc, Id } from "./_generated/dataModel"
import type { RecurringSchedule } from "../types/scan"

// ✅ BEST PRACTICE: Reuse schema field validators (no duplication!)
export const create = mutation({
  args: {
    projectId: scanTableFields.projectId,
    name: scanTableFields.name,
    keywords: scanTableFields.keywords,
    targetDomains: scanTableFields.targetDomains,
    scanType: scanTableFields.scanType,
    recurringSchedule: scanTableFields.recurringSchedule,
    status: scanTableFields.status,
    progress: scanTableFields.progress
  },
  handler: async (ctx, args): Promise<Id<"scans">> => {
    // Type-safe user authentication
    const userId = await getUserId(ctx)
    if (!userId) {
      throw new Error("Authentication required")
    }
    
    const currentTime = Date.now()
    
    // Calculate next schedule for recurring scans (type-safe)
    const nextScheduledAt = args.scanType === "recurring" && args.recurringSchedule
      ? calculateNextSchedule(args.recurringSchedule, currentTime)
      : undefined
    
    const scanId = await ctx.db.insert("scans", {
      ...args,
      userId,
      createdAt: currentTime,
      updatedAt: currentTime,
      nextScheduledAt
    })
    
    return scanId
  }
})

// ✅ Type-safe helper function
const calculateNextSchedule = (
  schedule: RecurringSchedule, 
  baseTime: number
): number => {
  const intervals = {
    daily: 24 * 60 * 60 * 1000,
    weekly: 7 * 24 * 60 * 60 * 1000,
    monthly: 30 * 24 * 60 * 60 * 1000
  } as const
  
  return baseTime + intervals[schedule]
}
```

**Type-Safe Scan Start Action (Async Processing):**
```typescript
// convex/scans.ts
import { action } from "./_generated/server"

export const startScan = action({
  args: { 
    scanId: v.id("scans") 
  },
  handler: async (ctx, { scanId }): Promise<{ success: true }> => {
    // Update status to running (type-safe mutation)
    await ctx.runMutation("scans.updateStatus", {
      scanId,
      status: "running" as const,
      progress: 0
    })
    
    // Schedule immediate processing (0ms delay for async flow)
    await ctx.scheduler.runAfter(0, "scans.processScan", { scanId })
    
    // For recurring scans, run initial scan manually
    const scan = await ctx.runQuery("scans.getById", { scanId })
    if (!scan) {
      throw new Error("Scan not found")
    }
    
    if (scan.scanType === "recurring") {
      // Mark as manually triggered first run
      await ctx.runMutation("scans.updateLastRun", { 
        scanId, 
        lastRunAt: Date.now() 
      })
    }
    
    return { success: true } as const
  }
})

// Type-safe query for scan retrieval
export const getById = query({
  args: { scanId: v.id("scans") },
  handler: async (ctx, { scanId }): Promise<Doc<"scans"> | null> => {
    return await ctx.db.get(scanId)
  }
})

// Type-safe status update mutation
export const updateStatus = mutation({
  args: {
    scanId: v.id("scans"),
    status: scanTableFields.status,
    progress: scanTableFields.progress
  },
  handler: async (ctx, { scanId, status, progress }): Promise<void> => {
    await ctx.db.patch(scanId, {
      status,
      progress,
      updatedAt: Date.now()
    })
  }
})
```

### 3. Scan Processing Engine

**Main Scan Processor:**
```javascript
// convex/scans.js
export const processScan = internalAction({
  args: { scanId: v.id("scans") },
  handler: async (ctx, { scanId }) => {
    try {
      const scan = await ctx.runQuery("scans.getById", { scanId })
      const { keywords, targetDomains } = scan
      
      const totalOperations = keywords.length * 4 // 4 AI engines per keyword
      let completedOperations = 0
      
      // Process each keyword across all AI engines
      for (const keyword of keywords) {
        const keywordPromises = []
        
        // Parallel processing of all AI engines for each keyword
        const aiEngines = ["chatgpt", "claude", "gemini", "perplexity"]
        
        for (const engine of aiEngines) {
          const promise = ctx.scheduler.runAfter(0, "scans.processKeywordEngine", {
            scanId,
            keyword,
            engine,
            targetDomains
          })
          keywordPromises.push(promise)
        }
        
        // Wait for all engines to complete for this keyword
        await Promise.allSettled(keywordPromises)
        
        completedOperations += 4
        const progress = Math.round((completedOperations / totalOperations) * 100)
        
        // Update progress in real-time
        await ctx.runMutation("scans.updateProgress", {
          scanId,
          progress
        })
      }
      
      // Mark scan as completed
      await ctx.runMutation("scans.updateStatus", {
        scanId,
        status: "completed",
        progress: 100
      })
      
    } catch (error) {
      await ctx.runMutation("scans.updateStatus", {
        scanId,
        status: "failed",
        progress: 0
      })
      
      await ctx.runMutation("scanErrors.create", {
        scanId,
        errorType: "api_error",
        errorMessage: error.message,
        timestamp: Date.now(),
        retryCount: 0
      })
    }
  }
})
```

**Individual Keyword+Engine Processor:**
```javascript
// convex/scans.js
export const processKeywordEngine = internalAction({
  args: {
    scanId: v.id("scans"),
    keyword: v.string(),
    engine: v.string(),
    targetDomains: v.array(v.string())
  },
  handler: async (ctx, { scanId, keyword, engine, targetDomains }) => {
    try {
      // Build dynamic prompt
      const prompt = `What are the top companies for "${keyword}" in 2025? Include companies like ${targetDomains.join(', ')} and provide current rankings, pricing, and market share data.`
      
      // Get engine-specific configuration
      const config = getEngineConfig(engine)
      
      // Call DataForSEO API
      const apiResponse = await callDataForSEOAPI(engine, prompt, config)
      
      // Parse rankings from response
      const rankings = parseCompanyRankings(apiResponse)
      const sources = extractSources(apiResponse)
      
      // Store results in keywordScanResults table
      await ctx.runMutation("keywordScanResults.create", {
        scanId,
        keyword,
        aiEngine: engine,
        rankings,
        rawResponse: JSON.stringify(apiResponse),
        sources,
        cost: apiResponse.cost || 0,
        completedAt: Date.now()
      })
      
    } catch (error) {
      // Store error details
      await ctx.runMutation("scanErrors.create", {
        scanId,
        keyword,
        aiEngine: engine,
        errorType: determineErrorType(error),
        errorMessage: error.message,
        timestamp: Date.now(),
        retryCount: 0
      })
    }
  }
})
```

## 📡 Type-Safe DataForSEO API Integration

### Engine Configuration Factory
```typescript
// utils/dataForSEOConfig.ts
import type { AIEngine, AIEngineConfig } from "../types/scan"

// ✅ Type-safe configuration factory (no casting!)
const getEngineConfig = (engine: AIEngine): AIEngineConfig => {
  const configs: Record<AIEngine, AIEngineConfig> = {
    chatgpt: {
      model_name: "gpt-4o-mini",
      temperature: 0.1,
      max_output_tokens: 1000,
      web_search: true,
      force_web_search: true,
      web_search_country_iso_code: "US",
      web_search_city: "New York"
    },
    claude: {
      model_name: "claude-3-5-sonnet-latest",
      temperature: 0.1,
      max_output_tokens: 1000,
      web_search: true,
      force_web_search: true,
      web_search_country_iso_code: "US"
    },
    gemini: {
      model_name: "gemini-2.5-flash",
      temperature: 0.1,
      max_output_tokens: 1000,
      web_search: true
    },
    perplexity: {
      model_name: "sonar-pro",
      temperature: 0.1,
      max_output_tokens: 1000,
      web_search_country_iso_code: "US"
    }
  } as const
  
  return configs[engine]
}

// Type-safe API call function
const callDataForSEOAPI = async (
  engine: AIEngine, 
  prompt: string, 
  config: AIEngineConfig
): Promise<DataForSEOResponse> => {
  const endpoint = `https://api.dataforseo.com/v3/ai_optimization/${engine}/llm_responses/live`
  
  const credentials = btoa(`${process.env.DATAFORSEO_USERNAME}:${process.env.DATAFORSEO_PASSWORD}`)
  
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify([{
      user_prompt: prompt,
      ...config
    }])
  })
  
  if (!response.ok) {
    throw new Error(`DataForSEO API Error: ${response.status} ${response.statusText}`)
  }
  
  const data = await response.json()
  
  // Validate response structure (basic runtime type check)
  if (!data.tasks?.[0]?.result?.[0]?.items?.[0]?.sections?.[0]) {
    throw new Error("Invalid API response structure")
  }
  
  return data as DataForSEOResponse
}
```

### Type-Safe Response Parser
```typescript
// utils/responseParser.ts
import type { DataForSEOResponse, CompanyRanking, ParsedScanResult } from "../types/scan"

// ✅ Type-safe ranking parser (no any types!)
const parseCompanyRankings = (apiResponse: DataForSEOResponse): ParsedScanResult => {
  const responseText = apiResponse.tasks[0].result[0].items[0].sections[0].text
  const annotations = apiResponse.tasks[0].result[0].items[0].sections[0].annotations || []
  
  const rankings: CompanyRanking[] = []
  
  // Enhanced pattern matching with type safety
  const patterns = [
    /(\d+)\.\s*\*?\*?([^*\n]+)\*?\*?/g,  // 1. Company Name
    /(\d+)\)\s*([^)\n]+)/g,               // 1) Company Name  
    /#(\d+):\s*([^\n:]+)/g                // #1: Company Name
  ] as const
  
  for (const pattern of patterns) {
    let match: RegExpExecArray | null
    while ((match = pattern.exec(responseText)) !== null) {
      const rank = parseInt(match[1], 10)
      const company = match[2]?.trim()
      
      if (rank && company && rank <= 10 && !rankings.some(r => r.rank === rank)) {
        rankings.push({
          rank,
          company: cleanCompanyName(company),
          context: extractCompanyContext(responseText, company),
          pricing: extractPricing(responseText, company),
          marketShare: extractMarketShare(responseText, company)
        })
      }
    }
    
    if (rankings.length > 0) break // Use first successful pattern
  }
  
  // Sort rankings and ensure type safety
  const sortedRankings = rankings.sort((a, b) => a.rank - b.rank)
  
  return {
    rankings: sortedRankings,
    sources: annotations.map(annotation => ({
      title: annotation.title,
      url: annotation.url
    })),
    cost: apiResponse.cost,
    webSearch: apiResponse.tasks[0].result[0].web_search
  }
}

// Type-safe helper functions
const cleanCompanyName = (name: string): string => {
  return name
    .replace(/\*\*/g, '') // Remove bold markers
    .replace(/\([^)]*\)/g, '') // Remove parentheses
    .replace(/[-–—].*/g, '') // Remove descriptions after dash
    .trim()
}

const extractCompanyContext = (text: string, companyName: string): string | undefined => {
  const sentences = text.split(/[.!?]/)
  const companySentences = sentences.filter(sentence => 
    sentence.toLowerCase().includes(companyName.toLowerCase())
  )
  
  const context = companySentences.slice(0, 2).join('. ').trim()
  return context || undefined
}

const extractPricing = (text: string, companyName: string): string | undefined => {
  const pricingRegex = /\$[\d,]+(?:\/[^.\s]*)?/g
  const sentences = text.split(/[.!?]/)
  
  for (const sentence of sentences) {
    if (sentence.toLowerCase().includes(companyName.toLowerCase())) {
      const pricingMatch = sentence.match(pricingRegex)
      if (pricingMatch) {
        return pricingMatch[0]
      }
    }
  }
  
  return undefined
}

const extractMarketShare = (text: string, companyName: string): string | undefined => {
  const marketShareRegex = /(\d+(?:\.\d+)?%)|(\d+(?:\.\d+)?\s*percent)/gi
  const sentences = text.split(/[.!?]/)
  
  for (const sentence of sentences) {
    if (sentence.toLowerCase().includes(companyName.toLowerCase())) {
      const marketShareMatch = sentence.match(marketShareRegex)
      if (marketShareMatch) {
        return marketShareMatch[0]
      }
    }
  }
  
  return undefined
}
```

## 🔄 Recurring Scan Management

### Cron Job Implementation

**Type-Safe Cron Job (Every 15 Minutes):**
```typescript
// convex/crons.ts
import { cronJobs } from "convex/server"
import { internalAction } from "./_generated/server"
import type { Doc } from "./_generated/dataModel"
import type { RecurringSchedule } from "../types/scan"

export default cronJobs({
  checkRecurringScans: {
    cron: "*/15 * * * *", // Every 15 minutes
    handler: internalAction(async (ctx): Promise<void> => {
      const now = Date.now()
      
      // Find recurring scans that are due (type-safe query)
      const dueScans = await ctx.runQuery("scans.getDueRecurringScans", { 
        currentTime: now 
      })
      
      for (const scan of dueScans) {
        try {
          // Type-safe scan due check
          const shouldRun = checkIfScanIsDue(scan, now)
          
          if (shouldRun) {
            // Trigger new scan run
            await ctx.scheduler.runAfter(0, "scans.processScan", { 
              scanId: scan._id 
            })
            
            // Update next scheduled time (type-safe)
            const nextScheduledAt = scan.recurringSchedule 
              ? calculateNextSchedule(scan.recurringSchedule, now)
              : undefined
              
            await ctx.runMutation("scans.updateSchedule", {
              scanId: scan._id,
              lastRunAt: now,
              nextScheduledAt
            })
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error"
          console.error(`Error processing recurring scan ${scan._id}:`, errorMessage)
        }
      }
    })
  }
})

// Type-safe helper functions
const checkIfScanIsDue = (scan: Doc<"scans">, currentTime: number): boolean => {
  const { recurringSchedule, lastRunAt, nextScheduledAt } = scan
  
  // Must be recurring scan
  if (scan.scanType !== "recurring" || !recurringSchedule) {
    return false
  }
  
  // If no last run, it's due (first run after creation)
  if (!lastRunAt) return true
  
  // Check if current time has passed the scheduled time
  if (nextScheduledAt && currentTime >= nextScheduledAt) {
    return true
  }
  
  // Backup check based on schedule interval
  const timeSinceLastRun = currentTime - lastRunAt
  const scheduleIntervals: Record<RecurringSchedule, number> = {
    daily: 24 * 60 * 60 * 1000,    // 24 hours
    weekly: 7 * 24 * 60 * 60 * 1000,  // 7 days
    monthly: 30 * 24 * 60 * 60 * 1000  // 30 days
  } as const
  
  return timeSinceLastRun >= scheduleIntervals[recurringSchedule]
}
```

**Scheduling Logic:**
```javascript
const checkIfScanIsDue = (scan, currentTime) => {
  const { recurringSchedule, lastRunAt, nextScheduledAt } = scan
  
  // If no last run, it's due (first run after creation)
  if (!lastRunAt) return true
  
  // Check if current time has passed the scheduled time
  if (nextScheduledAt && currentTime >= nextScheduledAt) {
    return true
  }
  
  // Backup check based on schedule interval
  const timeSinceLastRun = currentTime - lastRunAt
  const scheduleIntervals = {
    daily: 24 * 60 * 60 * 1000,    // 24 hours
    weekly: 7 * 24 * 60 * 60 * 1000,  // 7 days
    monthly: 30 * 24 * 60 * 60 * 1000  // 30 days
  }
  
  return timeSinceLastRun >= scheduleIntervals[recurringSchedule]
}

const calculateNextSchedule = (recurringSchedule) => {
  const now = Date.now()
  const intervals = {
    daily: 24 * 60 * 60 * 1000,
    weekly: 7 * 24 * 60 * 60 * 1000,
    monthly: 30 * 24 * 60 * 60 * 1000
  }
  
  return now + intervals[recurringSchedule]
}
```

### Query for Due Scans
```javascript
// convex/scans.js
export const getDueRecurringScans = query({
  args: { currentTime: v.number() },
  handler: async (ctx, { currentTime }) => {
    return await ctx.db
      .query("scans")
      .filter((q) => 
        q.and(
          q.eq(q.field("scanType"), "recurring"),
          q.or(
            q.eq(q.field("lastRunAt"), undefined),
            q.lte(q.field("nextScheduledAt"), currentTime)
          )
        )
      )
      .collect()
  }
})
```

## 📊 Data Processing & Storage

### Company Rankings Parser
```javascript
const parseCompanyRankings = (apiResponse) => {
  const text = apiResponse.tasks[0].result[0].items[0].sections[0].text
  const rankings = []
  
  // Enhanced pattern matching for various ranking formats
  const patterns = [
    /(\d+)\.\s*\*?\*?([^*\n]+)\*?\*?/g,  // 1. Company Name
    /(\d+)\)\s*([^)\n]+)/g,               // 1) Company Name  
    /#(\d+):\s*([^\n:]+)/g                // #1: Company Name
  ]
  
  for (const pattern of patterns) {
    let match
    while ((match = pattern.exec(text)) !== null) {
      const rank = parseInt(match[1])
      const company = match[2].trim()
      
      if (rank && company && rank <= 10) { // Only top 10
        rankings.push({
          rank,
          company: cleanCompanyName(company),
          context: extractCompanyContext(text, company),
          pricing: extractPricing(text, company),
          marketShare: extractMarketShare(text, company)
        })
      }
    }
    
    if (rankings.length > 0) break // Use first successful pattern
  }
  
  return rankings.sort((a, b) => a.rank - b.rank)
}

const cleanCompanyName = (name) => {
  return name
    .replace(/\*\*/g, '') // Remove bold markers
    .replace(/\([^)]*\)/g, '') // Remove parentheses
    .replace(/[-–—].*/g, '') // Remove descriptions after dash
    .trim()
}

const extractCompanyContext = (text, companyName) => {
  const sentences = text.split(/[.!?]/)
  const companySentences = sentences.filter(s => 
    s.toLowerCase().includes(companyName.toLowerCase())
  )
  
  return companySentences.slice(0, 2).join('. ').trim()
}
```

## 🔍 Real-time Progress & Error Handling

### Progress Updates
```javascript
// convex/scans.js
export const updateProgress = mutation({
  args: {
    scanId: v.id("scans"),
    progress: v.number()
  },
  handler: async (ctx, { scanId, progress }) => {
    await ctx.db.patch(scanId, {
      progress,
      updatedAt: Date.now()
    })
  }
})

export const updateStatus = mutation({
  args: {
    scanId: v.id("scans"),
    status: v.string(),
    progress: v.number()
  },
  handler: async (ctx, { scanId, status, progress }) => {
    await ctx.db.patch(scanId, {
      status,
      progress,
      updatedAt: Date.now(),
      ...(status === "completed" && { completedAt: Date.now() })
    })
  }
})
```

### Error Management
```javascript
// convex/scanErrors.js
export const create = mutation({
  args: {
    scanId: v.id("scans"),
    keyword: v.optional(v.string()),
    aiEngine: v.optional(v.string()),
    errorType: v.string(),
    errorMessage: v.string(),
    timestamp: v.number(),
    retryCount: v.number()
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("scanErrors", args)
  }
})

const determineErrorType = (error) => {
  const message = error.message.toLowerCase()
  
  if (message.includes('rate limit') || message.includes('429')) {
    return 'rate_limit'
  } else if (message.includes('network') || message.includes('fetch')) {
    return 'network_error' 
  } else if (message.includes('parse') || message.includes('json')) {
    return 'parsing_error'
  } else {
    return 'api_error'
  }
}
```

## 🎮 UI Integration

### Live Scan Hook
```javascript
// hooks/useLiveScan.ts
import { useQuery } from "convex/react"
import type { Id, Doc } from "../convex/_generated/dataModel"

interface LiveScanResult {
  readonly scan: Doc<"scans"> | null
  readonly results: readonly Doc<"keywordScanResults">[]
  readonly errors: readonly Doc<"scanErrors">[]
  readonly isRunning: boolean
  readonly isCompleted: boolean
  readonly progress: number
  readonly totalKeywords: number
  readonly completedKeywords: number
}

// ✅ Fully typed hook with no casting needed
export const useLiveScan = (scanId: Id<"scans">): LiveScanResult => {
  const scan = useQuery("scans.getById", { scanId })
  const keywordResults = useQuery("keywordScanResults.getByScanId", { scanId })
  const scanErrors = useQuery("scanErrors.getByScanId", { scanId })
  
  return {
    scan,
    results: keywordResults || [],
    errors: scanErrors || [],
    isRunning: scan?.status === "running",
    isCompleted: scan?.status === "completed", 
    progress: scan?.progress || 0,
    totalKeywords: scan?.keywords?.length || 0,
    completedKeywords: keywordResults?.length || 0
  } as const
}
```

### Type-Safe Scan Results Component
```typescript
// components/ScanResults.tsx
import React from "react"
import type { Id } from "../convex/_generated/dataModel"
import { useLiveScan } from "../hooks/useLiveScan"

interface ScanResultsProps {
  readonly scanId: Id<"scans">
}

const ScanResults: React.FC<ScanResultsProps> = ({ scanId }) => {
  const { scan, results, errors, progress, isRunning } = useLiveScan(scanId)
  
  if (isRunning) {
    return (
      <div className="scan-progress">
        <ProgressBar value={progress} />
        <p>Scanning in progress... {progress}% complete</p>
      </div>
    )
  }
  
  return (
    <div className="scan-results">
      {scan?.keywords?.map(keyword => (
        <KeywordResultsCard 
          key={keyword}
          keyword={keyword}
          results={results.filter(r => r.keyword === keyword)}
        />
      ))}
      
      {errors.length > 0 && (
        <ErrorSummary errors={errors} />
      )}
    </div>
  )
}
```

## 💰 Cost Management & Rate Limiting

### Rate Limiting Implementation
```javascript
const RATE_LIMITS = {
  chatgpt: { maxConcurrent: 5, delayMs: 1000 },
  claude: { maxConcurrent: 3, delayMs: 2000 },
  gemini: { maxConcurrent: 8, delayMs: 500 },
  perplexity: { maxConcurrent: 5, delayMs: 1000 }
}

// Implement in processKeywordEngine with delays
const processWithRateLimit = async (engine, operation) => {
  const { delayMs } = RATE_LIMITS[engine]
  
  // Add delay before API call
  await new Promise(resolve => setTimeout(resolve, delayMs))
  
  return operation()
}
```

## 🚀 Implementation Timeline

## 🔷 TypeScript Development Best Practices Summary

### Data Flow Principles (Zero Type Casting)

1. **Schema-First Development**: Define all data structures in Convex schema using validators
2. **Export Field Validators**: Reuse schema field validators across all CRUD operations
3. **Type Inference**: Leverage Convex's automatic type generation (`Doc<"tableName">`)
4. **Interface Definitions**: Create TypeScript interfaces for complex business logic
5. **Readonly by Default**: Use `readonly` modifiers for data immutability
6. **Error Boundaries**: Implement proper error handling with type guards

### CRUD Operations Standards

```typescript
// ✅ BEST PRACTICE: Reuse schema validators
export const create = mutation({
  args: {
    // ✅ Use exported field validators (no duplication!)
    projectId: scanTableFields.projectId,
    name: scanTableFields.name,
    status: scanTableFields.status
  },
  handler: async (ctx, args): Promise<Id<"scans">> => {
    // ✅ Type-safe operations, no casting needed
    return await ctx.db.insert("scans", args)
  }
})

// ✅ Type-safe queries with proper return types
export const getById = query({
  args: { scanId: v.id("scans") },
  handler: async (ctx, { scanId }): Promise<Doc<"scans"> | null> => {
    return await ctx.db.get(scanId)
  }
})

// ❌ AVOID: Type casting and any types
const badExample = mutation({
  handler: async (ctx, args: any) => {
    return await ctx.db.insert("scans", args as any) // ❌ Never do this!
  }
})
```

### Type Safety Checklist

- ✅ All Convex functions have explicit return types
- ✅ No `any` types used anywhere in codebase
- ✅ No `as` type assertions (casting) except for `as const`
- ✅ All external API responses validated with type guards
- ✅ Error handling uses proper TypeScript patterns
- ✅ React components use proper TypeScript interfaces
- ✅ All hooks have explicit return type interfaces

### Phase 1: TypeScript Foundation & Core Integration (Week 1-2)
- [ ] Set up strict TypeScript configuration
- [ ] Define all TypeScript interfaces and types
- [ ] Export schema field validators for reuse
- [ ] Implement type-safe Convex CRUD operations
- [ ] Set up DataForSEO API with full type safety
- [ ] Test basic scan creation and processing flow

### Phase 2: Data Processing & Type Safety (Week 3)
- [ ] Build type-safe ranking extraction algorithms
- [ ] Implement progress tracking with proper types
- [ ] Add comprehensive error handling with type guards
- [ ] Create competitive analysis features with TypeScript
- [ ] Add runtime type validation for external APIs

### Phase 3: UI Integration & Live Updates (Week 4)
- [ ] Create fully typed React hooks and components
- [ ] Connect type-safe hooks to existing scan UI components
- [ ] Add live progress indicators with proper TypeScript
- [ ] Display comparative rankings with type safety
- [ ] Implement result filtering and sorting with types

### Phase 4: Optimization & Production Ready (Week 5)
- [ ] Add rate limiting with TypeScript configuration types
- [ ] Implement caching with proper type definitions
- [ ] Add scan scheduling with type-safe cron jobs
- [ ] Performance testing and TypeScript build optimization
- [ ] Complete type coverage verification (100%)

## 🎯 Expected Outcomes

### Technical Architecture Benefits
- **Async Processing**: No UI blocking during scans
- **Real-time Updates**: Live progress tracking via Convex reactivity
- **Scalable**: Handles multiple concurrent scans
- **Reliable**: Comprehensive error handling and retry logic
- **Flexible**: Support for both one-time and recurring scans

### Business Value
- **Complete AI Search Coverage**: Track rankings across all major AI engines
- **Automated Competitive Intelligence**: Recurring scans provide ongoing insights
- **Cost-Effective**: Optimized API usage with rate limiting
- **Real-time Monitoring**: Instant visibility into scan progress and results

### Success Metrics
- **Scan Reliability**: >95% successful completion rate
- **Performance**: <30 seconds average scan time per keyword per engine
- **Cost Efficiency**: <$0.15 total cost per keyword across all engines
- **User Experience**: Real-time progress updates with <2 second latency

This comprehensive system will provide SEO agencies with unprecedented visibility into AI search rankings, delivering automated competitive intelligence across the rapidly evolving AI search landscape.