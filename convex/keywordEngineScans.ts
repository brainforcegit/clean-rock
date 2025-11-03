import { v } from "convex/values";
import { mutation, query, internalMutation, internalQuery, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { keywordEngineScansTableFields } from "./schema";
import type { Doc, Id } from "./_generated/dataModel";

type AIEngine = "chatgpt" | "claude" | "gemini" | "perplexity" | "google_ai_overview" | "google_organic";

// Create a keyword engine scan result - SIMPLIFIED: No merging, just insert
export const createKeywordEngineScan = internalMutation({
  args: {
    userId: keywordEngineScansTableFields.userId,
    projectId: keywordEngineScansTableFields.projectId,
    projectScanId: keywordEngineScansTableFields.projectScanId,
    projectScanRunId: keywordEngineScansTableFields.projectScanRunId,
    keyword: keywordEngineScansTableFields.keyword,
    engine: keywordEngineScansTableFields.engine,
    rankings: v.union(
      v.array(v.string()), // Broad mention: ["Ahrefs", "Semrush"]
      v.array(v.object({   // Exact URL: [{position, company, url, title}]
        position: v.number(),
        company: v.string(),
        url: v.optional(v.string()),
        title: v.optional(v.string()),
      }))
    ),
    projectRank: v.optional(v.number()),
    sources: v.array(v.object({
      title: v.string(),
      url: v.string(),
    })),
    aiOverviewData: v.optional(v.object({
      summaryText: v.string(),
      hasAsyncContent: v.boolean(),
      referenceCount: v.number(),
    })),
    cost: v.number(),
    status: keywordEngineScansTableFields.status,
    error: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<Id<"keywordEngineScans">> => {
    const currentTime = Date.now();

    // Simple insert - no complex merging logic needed!
    const keywordEngineId = await ctx.db.insert("keywordEngineScans", {
      userId: args.userId,
      projectId: args.projectId,
      projectScanId: args.projectScanId,
      projectScanRunId: args.projectScanRunId,
      keyword: args.keyword,
      engine: args.engine,
      rankings: args.rankings,
      projectRank: args.projectRank,
      sources: args.sources,
      aiOverviewData: args.aiOverviewData,
      cost: args.cost,
      status: args.status,
      error: args.error,
      createdAt: currentTime,
      completedAt: args.status === "completed" ? currentTime : undefined,
    });

    return keywordEngineId;
  },
});

// Get keyword engine scan results for a specific scan run
export const getKeywordEngineResultsByRun = query({
  args: {
    scanRunId: v.id("projectScanRuns"),
    userId: v.id("users"),
  },
  handler: async (ctx, { scanRunId, userId }): Promise<Doc<"keywordEngineScans">[]> => {
    // Verify access to the scan run
    const scanRun = await ctx.db.get(scanRunId);
    if (!scanRun || scanRun.userId !== userId) {
      throw new Error("Scan run not found or access denied");
    }

    return await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", scanRunId))
      .collect();
  },
});

// Get consolidated keyword results for a scan run (grouped by keyword)
export const getConsolidatedKeywordResults = query({
  args: {
    scanRunId: v.union(v.id("projectScanRuns"), v.literal("latest"), v.literal("previous")),
    projectId: v.optional(v.id("projects")), // Required when using "latest" or "previous"
    userId: v.optional(v.id("users")),
    isShareMode: v.optional(v.boolean()),
  },
  handler: async (ctx, { scanRunId, projectId, userId, isShareMode }) => {
    let actualScanRunId: Id<"projectScanRuns"> | null = null;
    
    if (typeof scanRunId === "string" && (scanRunId === "latest" || scanRunId === "previous")) {
      // Handle "latest" or "previous" keywords
      if (!projectId) {
        throw new Error("projectId is required when using 'latest' or 'previous'");
      }
      
      const completedScanRuns = await ctx.db
        .query("projectScanRuns")
        .withIndex("by_project", (q) => q.eq("projectId", projectId))
        .filter((q) => q.eq(q.field("status"), "completed"))
        .order("desc")
        .take(2);
      
      if (scanRunId === "latest") {
        actualScanRunId = completedScanRuns[0]?._id || null;
      } else if (scanRunId === "previous") {
        actualScanRunId = completedScanRuns[1]?._id || null;
      }
      
      if (!actualScanRunId) {
        return []; // No scan run available
      }
    } else {
      actualScanRunId = scanRunId;
    }
    
    // Verify access only if not in share mode
    const scanRun = await ctx.db.get(actualScanRunId);
    if (!scanRun) {
      throw new Error("Scan run not found");
    }
    
    if (!isShareMode) {
      if (!userId || scanRun.userId !== userId) {
        throw new Error("Scan run access denied");
      }
    }

    // Get all engine results for this scan run
    const engineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", actualScanRunId))
      .order("asc") // Consistent ordering
      .collect();

    // Group by keyword
    const keywordMap = new Map<string, {
      keyword: string;
      engines: Record<AIEngine, {
        rankings: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
        projectRank?: number;
        sources: Array<{ title: string; url: string }>;
        status: string;
        error?: string;
      } | null>;
      averageRank: number | null;
      lastScanned: number;
    }>();

    engineResults.forEach(result => {
      if (!keywordMap.has(result.keyword)) {
        keywordMap.set(result.keyword, {
          keyword: result.keyword,
          engines: {
            chatgpt: null,
            claude: null,
            gemini: null,
            perplexity: null,
            google_ai_overview: null,
            google_organic: null,
          },
          averageRank: null,
          lastScanned: 0,
        });
      }

      const keywordData = keywordMap.get(result.keyword)!;
      keywordData.engines[result.engine] = {
        rankings: result.rankings,
        projectRank: result.projectRank,
        sources: result.sources,
        status: result.status,
        error: result.error,
      };

      // Update last scanned time
      if (result.completedAt && result.completedAt > keywordData.lastScanned) {
        keywordData.lastScanned = result.completedAt;
      }
    });

    // Calculate average ranks with consistent ordering
    Array.from(keywordMap.values()).forEach(keywordData => {
      // Ensure consistent ordering by explicitly checking each engine in alphabetical order
      const ranks: number[] = [];
      
      // Process engines in consistent alphabetical order
      const engineOrder: AIEngine[] = ["chatgpt", "claude", "gemini", "perplexity", "google_ai_overview", "google_organic"];
      
      for (const engine of engineOrder) {
        const engineData = keywordData.engines[engine];
        if (engineData && engineData.projectRank) {
          ranks.push(engineData.projectRank);
        }
      }
      
      keywordData.averageRank = ranks.length > 0 
        ? ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length
        : null;
    });

    return Array.from(keywordMap.values()).sort((a, b) => a.keyword.localeCompare(b.keyword));
  },
});

// Get keyword history across all scan runs for a project
export const getKeywordHistory = query({
  args: {
    keyword: v.string(),
    projectId: v.id("projects"),
    userId: v.optional(v.id("users")),
    isShareMode: v.optional(v.boolean()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { keyword, projectId, userId, isShareMode, limit = 30 }) => {
    // Verify project access only if not in share mode
    const project = await ctx.db.get(projectId);
    if (!project) {
      throw new Error("Project not found");
    }
    
    if (!isShareMode) {
      if (!userId || project.userId !== userId) {
        throw new Error("Project access denied");
      }
    }

    // Get all engine results for this keyword in this project
    const engineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_project_keyword", (q) => q.eq("projectId", projectId).eq("keyword", keyword))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .order("desc")
      .take(limit * 6); // 6 engines per scan run

    // Group by scan run
    const scanRunMap = new Map<string, {
      scanRunId: Id<"projectScanRuns">;
      scanDate: number;
      engines: Record<AIEngine, {
        projectRank?: number;
        rankings: string[] | Array<{position: number, company: string, url?: string, title?: string}>
      }>;
    }>();

    engineResults.forEach(result => {
      const scanRunId = result.projectScanRunId;
      if (!scanRunMap.has(scanRunId)) {
        scanRunMap.set(scanRunId, {
          scanRunId,
          scanDate: result.completedAt || result.createdAt,
          engines: {
            chatgpt: { rankings: [] },
            claude: { rankings: [] },
            gemini: { rankings: [] },
            perplexity: { rankings: [] },
            google_ai_overview: { rankings: [] },
            google_organic: { rankings: [] },
          },
        });
      }

      const scanData = scanRunMap.get(scanRunId)!;
      scanData.engines[result.engine] = {
        projectRank: result.projectRank,
        rankings: result.rankings,
      };
    });

    return Array.from(scanRunMap.values())
      .sort((a, b) => b.scanDate - a.scanDate)
      .slice(0, limit);
  },
});

// Get project keyword results (latest scan run data)
export const getProjectKeywordResults = query({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
  },
  handler: async (ctx, { projectId, userId }) => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Get the most recent completed scan run
    const latestScanRun = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .order("desc")
      .first();

    if (!latestScanRun) {
      return [];
    }

    // Get consolidated results for the latest scan run directly
    const engineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", latestScanRun._id))
      .collect();

    // Group by keyword
    const keywordMap = new Map<string, {
      keyword: string;
      engines: Record<AIEngine, {
        rankings: string[] | Array<{position: number, company: string, url?: string, title?: string}>;
        projectRank?: number;
        sources: Array<{ title: string; url: string }>;
        status: string;
        error?: string;
      } | null>;
      averageRank: number | null;
      lastScanned: number;
    }>();

    engineResults.forEach(result => {
      if (!keywordMap.has(result.keyword)) {
        keywordMap.set(result.keyword, {
          keyword: result.keyword,
          engines: {
            chatgpt: null,
            claude: null,
            gemini: null,
            perplexity: null,
            google_ai_overview: null,
            google_organic: null,
          },
          averageRank: null,
          lastScanned: 0,
        });
      }

      const keywordData = keywordMap.get(result.keyword)!;
      keywordData.engines[result.engine] = {
        rankings: result.rankings,
        projectRank: result.projectRank,
        sources: result.sources,
        status: result.status,
        error: result.error,
      };

      // Update last scanned time
      if (result.completedAt && result.completedAt > keywordData.lastScanned) {
        keywordData.lastScanned = result.completedAt;
      }
    });

    // Calculate average ranks with consistent ordering
    Array.from(keywordMap.values()).forEach(keywordData => {
      // Ensure consistent ordering by explicitly checking each engine in alphabetical order
      const ranks: number[] = [];
      
      // Process engines in consistent alphabetical order
      const engineOrder: AIEngine[] = ["chatgpt", "claude", "gemini", "perplexity", "google_ai_overview", "google_organic"];
      
      for (const engine of engineOrder) {
        const engineData = keywordData.engines[engine];
        if (engineData && engineData.projectRank) {
          ranks.push(engineData.projectRank);
        }
      }
      
      keywordData.averageRank = ranks.length > 0 
        ? ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length
        : null;
    });

    return Array.from(keywordMap.values()).sort((a, b) => a.keyword.localeCompare(b.keyword));
  },
});

// Get competitor analysis for a keyword across all AI engines
export const getKeywordCompetitorAnalysis = query({
  args: {
    keyword: v.string(),
    projectId: v.id("projects"),
    userId: v.id("users"),
    scanId: v.optional(v.id("projectScans")),
    runId: v.optional(v.id("projectScanRuns")),
  },
  handler: async (ctx, { keyword, projectId, userId, scanId, runId }) => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Get engine results for this keyword - filter by specific scan/run if provided
    let engineResultsQuery = ctx.db
      .query("keywordEngineScans")
      .withIndex("by_project_keyword", (q) => q.eq("projectId", projectId).eq("keyword", keyword))
      .filter((q) => q.eq(q.field("status"), "completed"));

    // If runId is specified, filter to that specific run
    if (runId) {
      engineResultsQuery = engineResultsQuery.filter((q) => q.eq(q.field("projectScanRunId"), runId));
    }
    // If scanId is specified (but no runId), filter to that specific scan
    else if (scanId) {
      engineResultsQuery = engineResultsQuery.filter((q) => q.eq(q.field("projectScanId"), scanId));
    }

    // Collect and keep only the latest result per engine to avoid mixing runs
    const collectedResults = await engineResultsQuery
      .order("desc")
      .collect();
    const latestByEngine = new Map<AIEngine, Doc<"keywordEngineScans">>();
    for (const res of collectedResults) {
      if (!latestByEngine.has(res.engine)) {
        latestByEngine.set(res.engine as AIEngine, res);
      }
    }
    const engines: AIEngine[] = ["chatgpt", "claude", "gemini", "perplexity", "google_ai_overview", "google_organic"];
    const latestEngineResults = engines
      .map((e) => latestByEngine.get(e))
      .filter((r): r is Doc<"keywordEngineScans"> => Boolean(r));

    if (latestEngineResults.length === 0) {
      return null;
    }

    // Build comprehensive competitor analysis
    const competitorMap = new Map<string, {
      company: string;
      engines: Record<AIEngine, number | null>;
      averageRank: number;
      appearances: number;
      competitiveScore: number;
    }>();

    // Engines list already defined above for ordering
    const projectRanks: Record<AIEngine, number | null> = {
      chatgpt: null,
      claude: null,
      gemini: null,
      perplexity: null,
      google_ai_overview: null,
      google_organic: null,
    };

    latestEngineResults.forEach(result => {
      // Track project rank for this engine
      if (result.projectRank) {
        projectRanks[result.engine] = result.projectRank;
      }

      // Process company rankings without injecting the project name.
      // Instead, if projectRank is known, skip the item at that exact index
      // to preserve original positions for competitors (e.g., 4 stays 4).

      // Handle both broad_mention (string[]) and exact_url (object[]) formats
      if (Array.isArray(result.rankings) && result.rankings.length > 0) {
        const firstItem = result.rankings[0];
        const isBroadMention = typeof firstItem === 'string';

        if (isBroadMention) {
          // Broad mention: rankings is string[]
          (result.rankings as string[]).forEach((company, index) => {
            if (result.projectRank && index === result.projectRank - 1) {
              // Skip the slot reserved for the user's project
              return;
            }
            if (!competitorMap.has(company)) {
              competitorMap.set(company, {
                company,
                engines: { chatgpt: null, claude: null, gemini: null, perplexity: null, google_ai_overview: null, google_organic: null },
                averageRank: 0,
                appearances: 0,
                competitiveScore: 999,
              });
            }

            const competitor = competitorMap.get(company)!;
            competitor.engines[result.engine] = index + 1; // 1-based ranking
            competitor.appearances += 1;
          });
        } else {
          // Exact URL: rankings is object[] - extract company names
          (result.rankings as Array<{position: number, company: string, url?: string, title?: string}>).forEach((item) => {
            const company = item.company;
            const rank = item.position;

            // Skip the position where the user's project ranks (if any)
            if (result.projectRank && rank === result.projectRank) {
              return;
            }

            if (!competitorMap.has(company)) {
              competitorMap.set(company, {
                company,
                engines: { chatgpt: null, claude: null, gemini: null, perplexity: null, google_ai_overview: null, google_organic: null },
                averageRank: 0,
                appearances: 0,
                competitiveScore: 999,
              });
            }

            const competitor = competitorMap.get(company)!;
            competitor.engines[result.engine] = rank;
            competitor.appearances += 1;
          });
        }
      }
    });

    // Remove the user's own project from the competitor map BEFORE deduplication
    // to prevent the project's ranks from being merged into other companies via similarity matching
    const projectNameLower = project.name.toLowerCase();
    for (const key of Array.from(competitorMap.keys())) {
      if (key.toLowerCase() === projectNameLower) {
        competitorMap.delete(key);
      }
    }

    // Company name deduplication with similarity matching
    const deduplicateCompanies = (competitorMap: Map<string, any>) => {
      const companies = Array.from(competitorMap.values());
      const merged = new Map<string, any>();
      const processed = new Set<string>();

      // String similarity function using multiple approaches
      const calculateSimilarity = (str1: string, str2: string): number => {
        const normalize = (s: string) => s.toLowerCase().trim();
        const a = normalize(str1);
        const b = normalize(str2);
        
        if (a === b) return 1.0;
        
        // Approach 1: Word-based Jaccard similarity (handles "Perplexity AI" vs "Perplexity Inc")
        const getWords = (s: string) => s.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(word => word.length > 0);
        const wordsA = new Set(getWords(a));
        const wordsB = new Set(getWords(b));
        
        const wordIntersection = new Set([...wordsA].filter(x => wordsB.has(x)));
        const wordUnion = new Set([...wordsA, ...wordsB]);
        const wordSimilarity = wordUnion.size === 0 ? 0 : wordIntersection.size / wordUnion.size;
        
        // Approach 2: Character-based similarity (handles "Perplexity.ai" vs "Perplexity AI")
        const cleanA = a.replace(/[^\w]/g, '');
        const cleanB = b.replace(/[^\w]/g, '');
        
        if (cleanA === cleanB) return 1.0;
        
        // Simple character overlap
        const charSetA = new Set(cleanA);
        const charSetB = new Set(cleanB);
        const charIntersection = new Set([...charSetA].filter(x => charSetB.has(x)));
        const charUnion = new Set([...charSetA, ...charSetB]);
        const charSimilarity = charUnion.size === 0 ? 0 : charIntersection.size / charUnion.size;
        
        // Approach 3: Edit distance for similar length strings
        const editDistance = (s1: string, s2: string): number => {
          const dp = Array(s1.length + 1).fill(null).map(() => Array(s2.length + 1).fill(0));
          
          for (let i = 0; i <= s1.length; i++) dp[i][0] = i;
          for (let j = 0; j <= s2.length; j++) dp[0][j] = j;
          
          for (let i = 1; i <= s1.length; i++) {
            for (let j = 1; j <= s2.length; j++) {
              if (s1[i-1] === s2[j-1]) {
                dp[i][j] = dp[i-1][j-1];
              } else {
                dp[i][j] = Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]) + 1;
              }
            }
          }
          return dp[s1.length][s2.length];
        };
        
        const maxLen = Math.max(cleanA.length, cleanB.length);
        const editSimilarity = maxLen === 0 ? 1 : 1 - (editDistance(cleanA, cleanB) / maxLen);
        
        // Return the maximum similarity from all approaches
        return Math.max(wordSimilarity, charSimilarity, editSimilarity);
      };

      companies.forEach(company => {
        if (processed.has(company.company)) return;

        let bestMatch = company;
        let mergedCompany = { ...company };
        
        // Look for similar companies to merge
        companies.forEach(otherCompany => {
          if (company.company === otherCompany.company || processed.has(otherCompany.company)) return;
          
          const similarity = calculateSimilarity(company.company, otherCompany.company);
          
          if (similarity >= 0.5) { // 50% similarity threshold
            processed.add(otherCompany.company);
            
            // Merge rankings from both companies
            Object.keys(otherCompany.engines).forEach(engine => {
              const engineKey = engine as keyof typeof otherCompany.engines;
              if (otherCompany.engines[engineKey] !== null) {
                // If we don't have a ranking for this engine, use the other company's ranking
                if (mergedCompany.engines[engineKey] === null) {
                  mergedCompany.engines[engineKey] = otherCompany.engines[engineKey];
                }
                // If both have rankings, use the better (lower) one
                else if (otherCompany.engines[engineKey]! < mergedCompany.engines[engineKey]!) {
                  mergedCompany.engines[engineKey] = otherCompany.engines[engineKey];
                }
              }
            });
            
            mergedCompany.appearances += otherCompany.appearances;
            
            // Use the shorter, cleaner name (usually the canonical one)
            if (otherCompany.company.length < mergedCompany.company.length || 
                otherCompany.company.toLowerCase().indexOf(mergedCompany.company.toLowerCase()) === 0) {
              mergedCompany.company = otherCompany.company;
            }
          }
        });

        processed.add(company.company);
        merged.set(mergedCompany.company, mergedCompany);
      });

      return merged;
    };

    // Apply deduplication
    const deduplicatedMap = deduplicateCompanies(competitorMap);

    // Calculate competitive scores using weighted ranking system
    const competitors = Array.from(deduplicatedMap.values()).map(competitor => {
      const validRanks = Object.values(competitor.engines).filter(rank => rank !== null) as number[];
      
      // Calculate simple average for display
      competitor.averageRank = validRanks.length > 0 
        ? validRanks.reduce((sum, rank) => sum + rank, 0) / validRanks.length
        : 0;
      
      // Simpler approach: Direct competitive score calculation
      let competitiveScore = 0;
      
      validRanks.forEach(rank => {
        // Exponential scoring system - top positions get exponentially more points
        // Rank 1 = 100 points, Rank 2 = 50 points, Rank 3 = 25 points, Rank 4 = 12.5 points, Rank 5 = 6.25 points
        let points = 0;
        if (rank === 1) {
          points = 100; // Rank 1 is extremely valuable
        } else if (rank <= 10) {
          points = 100 / Math.pow(2, rank - 1); // Exponential decay
        } else {
          points = 1; // Minimal points for ranks 11+
        }
        competitiveScore += points;
      });
      
      // Modest bonus for appearing in multiple engines (consistency matters but not as much as top rankings)
      const consistencyBonus = Math.max(0, (validRanks.length - 1) * 2); // 2 bonus points per additional engine
      
      // Total competitive score (higher is better for sorting)
      const totalScore = competitiveScore + consistencyBonus;
      
      // Convert to ranking score (lower is better, so invert)
      competitor.competitiveScore = totalScore > 0 ? 1000 - totalScore : 999;
      
      return competitor;
    });

    // Filter out the user's own project from competitors
    const filteredCompetitors = competitors.filter((c) => c.company.toLowerCase() !== project.name.toLowerCase());

    // Sort by competitive score (lower is better)
    filteredCompetitors.sort((a, b) => {
      if (a.competitiveScore === 999 && b.competitiveScore === 999) return 0;
      if (a.competitiveScore === 999) return 1;
      if (b.competitiveScore === 999) return -1;
      return a.competitiveScore - b.competitiveScore;
    });

    // Collect all sources from engine results
    const allSources = latestEngineResults.flatMap(result => 
      result.sources.map(source => ({
        ...source,
        engine: result.engine,
        lastScanned: result.completedAt || result.createdAt
      }))
    );

    return {
      keyword,
      projectRank: projectRanks,
      competitors: filteredCompetitors.slice(0, 20), // Top 20 competitors (excluding your project)
      sources: allSources, // Include sources data
      lastUpdated: Math.max(...latestEngineResults.map(r => r.completedAt || r.createdAt)),
      enginesData: latestEngineResults.reduce((acc, result) => {
        acc[result.engine] = result.rankings;
        return acc;
      }, {} as Record<AIEngine, string[] | Array<{position: number, company: string, url?: string, title?: string}>>),
    };
  },
});

// Get scan statistics for a project
export const getProjectScanStats = query({
  args: {
    projectId: v.id("projects"),
    userId: v.id("users"),
  },
  handler: async (ctx, { projectId, userId }) => {
    // Verify project access
    const project = await ctx.db.get(projectId);
    if (!project || project.userId !== userId) {
      throw new Error("Project not found or access denied");
    }

    // Get all scan runs for this project
    const scanRuns = await ctx.db
      .query("projectScanRuns")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .collect();

    // Get all engine results for this project
    const engineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .collect();

    // Calculate total cost
    const totalCost = engineResults.reduce((sum, result) => sum + result.cost, 0);

    // Get completed runs
    const completedRuns = scanRuns.filter(run => run.status === "completed");

    return {
      totalScanRuns: scanRuns.length,
      completedScanRuns: completedRuns.length,
      runningScanRuns: scanRuns.filter(run => run.status === "running").length,
      failedScanRuns: scanRuns.filter(run => run.status === "failed").length,
      totalEngineScans: engineResults.length,
      completedEngineScans: engineResults.filter(result => result.status === "completed").length,
      failedEngineScans: engineResults.filter(result => result.status === "failed").length,
      totalCost,
      lastScanDate: completedRuns.length > 0 
        ? Math.max(...completedRuns.map(run => run.completedAt || 0))
        : null,
    };
  },
});

// Delete engine scan results (cleanup utility)
export const deleteEngineResultsByRun = mutation({
  args: {
    scanRunId: v.id("projectScanRuns"),
    userId: v.id("users"),
  },
  handler: async (ctx, { scanRunId, userId }) => {
    // Verify access
    const scanRun = await ctx.db.get(scanRunId);
    if (!scanRun || scanRun.userId !== userId) {
      throw new Error("Scan run not found or access denied");
    }

    // Get all engine results for this run
    const engineResults = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", scanRunId))
      .collect();

    // Delete all engine results
    for (const result of engineResults) {
      await ctx.db.delete(result._id);
    }

    return { deletedCount: engineResults.length };
  },
});

// Get most cited sources by engine with domain-based grouping
export const getMostCitedSourcesByEngine = query({
  args: {
    userId: keywordEngineScansTableFields.userId,
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { userId, limit = 50 }) => {
    // First, get all non-test mode projects for this user
    const userNonTestProjects = await ctx.db
      .query("projects")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.or(
        q.eq(q.field("testMode"), false),
        q.eq(q.field("testMode"), undefined)
      ))
      .collect();
    
    // Create a Set of valid project IDs for O(1) lookup
    const validProjectIds = new Set(userNonTestProjects.map(p => p._id));
    
    // Get all completed engine scans for the user
    const allEngineScans = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("status"), "completed"))
      .collect();
    
    // Filter scans to only include those from non-test projects
    const engineScans = allEngineScans.filter(scan => 
      validProjectIds.has(scan.projectId)
    );

    // Helper function to extract root domain
    const getRootDomain = (url: string): string => {
      try {
        const hostname = new URL(url).hostname.replace('www.', '');
        return hostname;
      } catch {
        return url;
      }
    };

    // Group sources by engine, then by domain
    const engineData: Record<AIEngine, Map<string, { count: number; lastSeen: number; sampleTitle: string }>> = {
      chatgpt: new Map(),
      claude: new Map(),
      gemini: new Map(),
      perplexity: new Map(),
      google_ai_overview: new Map(),
      google_organic: new Map(),
    };

    engineScans.forEach(scan => {
      scan.sources.forEach(source => {
        const domain = getRootDomain(source.url);
        const engineMap = engineData[scan.engine];
        
        if (!engineMap.has(domain)) {
          engineMap.set(domain, {
            count: 0,
            lastSeen: scan.createdAt,
            sampleTitle: source.title,
          });
        }

        const domainData = engineMap.get(domain)!;
        domainData.count += 1;
        domainData.lastSeen = Math.max(domainData.lastSeen, scan.createdAt);
        // Keep the most recent title as sample
        if (scan.createdAt >= domainData.lastSeen) {
          domainData.sampleTitle = source.title;
        }
      });
    });

    // Convert to sorted arrays for each engine
    const result: Record<AIEngine, Array<{ domain: string; count: number; lastSeen: number; sampleTitle: string }>> = {
      chatgpt: [],
      claude: [],
      gemini: [],
      perplexity: [],
      google_ai_overview: [],
      google_organic: [],
    };

    Object.entries(engineData).forEach(([engine, domainMap]) => {
      const engineKey = engine as AIEngine;
      result[engineKey] = Array.from(domainMap.entries())
        .map(([domain, data]) => ({
          domain,
          count: data.count,
          lastSeen: data.lastSeen,
          sampleTitle: data.sampleTitle,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);
    });

    return result;
  },
});

// Get most cited sources by engine GLOBALLY (across all users, excluding test mode)
export const getGlobalMostCitedSourcesByEngine = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { limit = 50 }) => {
    // First, get all non-test mode projects
    const nonTestProjects = await ctx.db
      .query("projects")
      .filter((q) => q.or(
        q.eq(q.field("testMode"), false),
        q.eq(q.field("testMode"), undefined)
      ))
      .collect();
    
    // Create a Set of valid project IDs for O(1) lookup
    const validProjectIds = new Set(nonTestProjects.map(p => p._id));
    
    // Get ALL completed engine scans from the entire database
    const allEngineScans = await ctx.db
      .query("keywordEngineScans")
      .filter((q) => q.eq(q.field("status"), "completed"))
      .collect();
    
    // Filter scans to only include those from non-test projects
    const engineScans = allEngineScans.filter(scan => 
      validProjectIds.has(scan.projectId)
    );

    // Helper function to extract root domain
    const getRootDomain = (url: string): string => {
      try {
        const hostname = new URL(url).hostname.replace('www.', '');
        return hostname;
      } catch {
        return url;
      }
    };

    // Group sources by engine, then by domain
    const engineData: Record<AIEngine, Map<string, { count: number; lastSeen: number; sampleTitle: string }>> = {
      chatgpt: new Map(),
      claude: new Map(),
      gemini: new Map(),
      perplexity: new Map(),
      google_ai_overview: new Map(),
      google_organic: new Map(),
    };

    engineScans.forEach(scan => {
      scan.sources.forEach(source => {
        const domain = getRootDomain(source.url);
        const engineMap = engineData[scan.engine];
        
        if (!engineMap.has(domain)) {
          engineMap.set(domain, {
            count: 0,
            lastSeen: scan.createdAt,
            sampleTitle: source.title,
          });
        }

        const domainData = engineMap.get(domain)!;
        domainData.count += 1;
        domainData.lastSeen = Math.max(domainData.lastSeen, scan.createdAt);
        // Keep the most recent title as sample
        if (scan.createdAt >= domainData.lastSeen) {
          domainData.sampleTitle = source.title;
        }
      });
    });

    // Convert to sorted arrays for each engine
    const result: Record<AIEngine, Array<{ domain: string; count: number; lastSeen: number; sampleTitle: string }>> = {
      chatgpt: [],
      claude: [],
      gemini: [],
      perplexity: [],
      google_ai_overview: [],
      google_organic: [],
    };

    Object.entries(engineData).forEach(([engine, domainMap]) => {
      const engineKey = engine as AIEngine;
      result[engineKey] = Array.from(domainMap.entries())
        .map(([domain, data]) => ({
          domain,
          count: data.count,
          lastSeen: data.lastSeen,
          sampleTitle: data.sampleTitle,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);
    });

    return result;
  },
});

// Internal query for getting engine results by scan run
export const getEngineResultsByRunInternal = internalQuery({
  args: { scanRunId: v.id("projectScanRuns") },
  handler: async (ctx, { scanRunId }): Promise<Doc<"keywordEngineScans">[]> => {
    return await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", scanRunId))
      .collect();
  },
});

// Indexed version: aggregate globally using per-project reads via the existing by_project index
export const getGlobalMostCitedSourcesByEngineIndexed = query({
  args: {},
  handler: async (ctx) => {
    // Load non-test projects (no index on testMode; acceptable at current scale)
    const nonTestProjects = await ctx.db
      .query("projects")
      .filter((q) => q.or(
        q.eq(q.field("testMode"), false),
        q.eq(q.field("testMode"), undefined)
      ))
      .collect();

    const engineData: Record<AIEngine, Map<string, { count: number; lastSeen: number; sampleTitle: string }>> = {
      chatgpt: new Map(),
      claude: new Map(),
      gemini: new Map(),
      perplexity: new Map(),
      google_ai_overview: new Map(),
      google_organic: new Map(),
    };

    const getRootDomain = (url: string): string => {
      try {
        return new URL(url).hostname.replace('www.', '');
      } catch {
        return url;
      }
    };

    for (const project of nonTestProjects) {
      const scansForProject = await ctx.db
        .query("keywordEngineScans")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .collect();

      for (const scan of scansForProject) {
        if (scan.status !== "completed") continue;
        for (const source of scan.sources) {
          const domain = getRootDomain(source.url);
          const engineMap = engineData[scan.engine];
          if (!engineMap.has(domain)) {
            engineMap.set(domain, {
              count: 0,
              lastSeen: scan.createdAt,
              sampleTitle: source.title,
            });
          }
          const d = engineMap.get(domain)!;
          d.count += 1;
          if (scan.createdAt >= d.lastSeen) {
            d.lastSeen = scan.createdAt;
            d.sampleTitle = source.title;
          }
        }
      }
    }

    const result: Record<AIEngine, Array<{ domain: string; count: number; lastSeen: number; sampleTitle: string }>> = {
      chatgpt: [],
      claude: [],
      gemini: [],
      perplexity: [],
      google_ai_overview: [],
      google_organic: [],
    };
    (Object.keys(engineData) as AIEngine[]).forEach((engine) => {
      const domainMap = engineData[engine];
      result[engine] = Array.from(domainMap.entries())
        .map(([domain, data]) => ({ domain, count: data.count, lastSeen: data.lastSeen, sampleTitle: data.sampleTitle }))
        .sort((a, b) => b.count - a.count);
    });

    return result;
  },
});

// CACHED VERSION: Get global top sources from cache (instant reads for dashboard)
export const getGlobalTopSourcesCached = query({
  args: {},
  handler: async (ctx) => {
    // Read all 6 engine cache records
    const cacheRecords = await ctx.db
      .query("globalTopSourcesCache")
      .collect();

    // Build result from cache (or return empty if cache not ready)
    const result: Record<AIEngine, Array<{ domain: string; count: number; lastSeen: number; sampleTitle: string }>> = {
      chatgpt: [],
      claude: [],
      gemini: [],
      perplexity: [],
      google_ai_overview: [],
      google_organic: [],
    };

    cacheRecords.forEach((record) => {
      result[record.engine] = record.sources;
    });

    return result;
  },
});

// Mutation to trigger cache computation if cache is empty (called from frontend)
export const triggerCacheComputationIfEmpty = mutation({
  args: {},
  handler: async (ctx) => {
    // Check if cache exists
    const cacheRecords = await ctx.db
      .query("globalTopSourcesCache")
      .collect();

    if (cacheRecords.length === 0) {
      // Cache is empty - trigger background computation
      console.log("[CACHE] Cache empty, scheduling background computation...");
      await ctx.scheduler.runAfter(0, internal.keywordEngineScans.computeGlobalTopSourcesCache, {});
      return { triggered: true };
    }

    return { triggered: false };
  },
});

// CRON ACTION: Compute and cache global top sources (runs every 3 hours)
export const computeGlobalTopSourcesCache = internalAction({
  args: {},
  handler: async (ctx) => {
    const startTime = Date.now();
    console.log("[CACHE] Starting global top sources computation...");

    try {
      // Load non-test projects
      const nonTestProjects = await ctx.runQuery(internal.projects.getNonTestProjectsInternal, {});
      console.log(`[CACHE] Found ${nonTestProjects.length} non-test projects`);

      const engineData: Record<AIEngine, Map<string, { count: number; lastSeen: number; sampleTitle: string }>> = {
        chatgpt: new Map(),
        claude: new Map(),
        gemini: new Map(),
        perplexity: new Map(),
        google_ai_overview: new Map(),
        google_organic: new Map(),
      };

      const VERTEX_REGEX = /vertexaisearch|grounding-api-redirect|vertexaisearch\.cloud\.google\.com/i;
      const RESOLVE_TIMEOUT_MS = 5000;

      // Helper to resolve Vertex redirect URLs
      const resolveRedirect = async (url: string): Promise<string> => {
        const attempt = async (method: "HEAD" | "GET"): Promise<string> => {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), RESOLVE_TIMEOUT_MS);
          try {
            const res = await fetch(url, {
              method,
              redirect: "follow",
              headers: {
                "User-Agent": "TrackingsAI-URLResolver/1.0",
              },
              signal: controller.signal,
            });
            if (method === "HEAD" && res.status === 405) {
              return attempt("GET");
            }
            return res.url || url;
          } catch {
            if (method === "HEAD") return attempt("GET");
            return url;
          } finally {
            clearTimeout(timeout);
          }
        };
        return attempt("HEAD");
      };

      const getRootDomain = (url: string): string => {
        try {
          return new URL(url).hostname.replace('www.', '');
        } catch {
          return url;
        }
      };

      // Process each project
      let totalScans = 0;
      let totalUrlsResolved = 0;
      for (const project of nonTestProjects) {
        const scansForProject = await ctx.runQuery(internal.keywordEngineScans.getEngineResultsByProjectInternal, {
          projectId: project._id,
        });

        totalScans += scansForProject.length;

        for (const scan of scansForProject) {
          if (scan.status !== "completed") continue;

          // Collect all sources that need resolution
          const sourcesToResolve = scan.sources.filter(source => VERTEX_REGEX.test(source.url));
          const sourcesNoResolve = scan.sources.filter(source => !VERTEX_REGEX.test(source.url));

          // Resolve Vertex URLs in parallel batches
          let resolvedSources: typeof scan.sources = [];
          if (sourcesToResolve.length > 0) {
            console.log(`[CACHE] Found ${sourcesToResolve.length} Vertex URLs to resolve in scan ${scan._id}`);
            const BATCH_SIZE = 50; // Process 50 URLs at a time to avoid overwhelming
            for (let i = 0; i < sourcesToResolve.length; i += BATCH_SIZE) {
              const batch = sourcesToResolve.slice(i, i + BATCH_SIZE);
              const resolvedBatch = await Promise.all(
                batch.map(async (source) => {
                  try {
                    const originalUrl = source.url;
                    const resolvedUrl = await resolveRedirect(source.url);
                    if (originalUrl !== resolvedUrl) {
                      console.log(`[CACHE] Resolved: ${originalUrl} -> ${resolvedUrl}`);
                      totalUrlsResolved++;
                    }
                    return { ...source, url: resolvedUrl };
                  } catch (err) {
                    console.log(`[CACHE] Failed to resolve ${source.url}:`, err);
                    return source; // Keep original if resolution fails
                  }
                })
              );
              resolvedSources.push(...resolvedBatch);
            }
          }

          // Combine resolved and non-resolved sources
          const allSources = [...sourcesNoResolve, ...resolvedSources];

          // Now aggregate by domain
          for (const source of allSources) {
            let domain = getRootDomain(source.url);

            // VERTEX WORKAROUND: If domain is still a Vertex URL after resolution,
            // check if the title looks like a domain name and use that instead
            if (VERTEX_REGEX.test(domain) && source.title) {
              // Check if title looks like a domain (contains a dot and no spaces)
              const titleLower = source.title.toLowerCase().trim();
              if (titleLower.includes('.') && !titleLower.includes(' ')) {
                // Title looks like a domain, use it instead
                domain = titleLower.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0];
                console.log(`[CACHE] Using title as domain: ${source.title} instead of ${getRootDomain(source.url)}`);
              }
            }

            const engineMap = engineData[scan.engine as AIEngine];
            if (!engineMap.has(domain)) {
              engineMap.set(domain, {
                count: 0,
                lastSeen: scan.createdAt,
                sampleTitle: source.title,
              });
            }
            const d = engineMap.get(domain)!;
            d.count += 1;
            if (scan.createdAt >= d.lastSeen) {
              d.lastSeen = scan.createdAt;
              d.sampleTitle = source.title;
            }
          }
        }
      }

      console.log(`[CACHE] Processed ${totalScans} scans across ${nonTestProjects.length} projects`);
      console.log(`[CACHE] Resolved ${totalUrlsResolved} Vertex redirect URLs`);

      // Store cache for each engine (upsert)
      const computedAt = Date.now();
      const engines: AIEngine[] = ["chatgpt", "claude", "gemini", "perplexity", "google_ai_overview", "google_organic"];

      for (const engine of engines) {
        const domainMap = engineData[engine];
        const sources = Array.from(domainMap.entries())
          .map(([domain, data]) => ({
            domain,
            count: data.count,
            lastSeen: data.lastSeen,
            sampleTitle: data.sampleTitle,
          }))
          .sort((a, b) => b.count - a.count); // All domains (no limit)

        // Upsert: check if cache exists, update or create
        await ctx.runMutation(internal.keywordEngineScans.upsertGlobalTopSourcesCacheInternal, {
          engine,
          sources,
          computedAt,
        });

        console.log(`[CACHE] Cached ${sources.length} sources for ${engine}`);
      }

      const duration = Date.now() - startTime;
      console.log(`[CACHE] ✅ Completed in ${duration}ms`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error(`[CACHE] ❌ Failed: ${errorMessage}`);
      throw error;
    }
  },
});

// Internal mutation to upsert cache records
export const upsertGlobalTopSourcesCacheInternal = internalMutation({
  args: {
    engine: v.union(
      v.literal("chatgpt"),
      v.literal("claude"),
      v.literal("gemini"),
      v.literal("perplexity"),
      v.literal("google_ai_overview"),
      v.literal("google_organic"),
    ),
    sources: v.array(
      v.object({
        domain: v.string(),
        count: v.number(),
        lastSeen: v.number(),
        sampleTitle: v.string(),
      }),
    ),
    computedAt: v.number(),
  },
  handler: async (ctx, args) => {
    // Check if cache exists for this engine
    const existing = await ctx.db
      .query("globalTopSourcesCache")
      .withIndex("by_engine", (q) => q.eq("engine", args.engine))
      .first();

    const currentTime = Date.now();

    if (existing) {
      // Update existing cache
      await ctx.db.patch(existing._id, {
        sources: args.sources,
        computedAt: args.computedAt,
        updatedAt: currentTime,
      });
    } else {
      // Create new cache record
      await ctx.db.insert("globalTopSourcesCache", {
        engine: args.engine,
        sources: args.sources,
        computedAt: args.computedAt,
        updatedAt: currentTime,
      });
    }
  },
});

// Internal query to get engine results by project
export const getEngineResultsByProjectInternal = internalQuery({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }): Promise<Doc<"keywordEngineScans">[]> => {
    return await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .collect();
  },
});

// Internal mutation to clear the global top sources cache
export const clearGlobalTopSourcesCache = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cacheRecords = await ctx.db
      .query("globalTopSourcesCache")
      .collect();

    for (const record of cacheRecords) {
      await ctx.db.delete(record._id);
    }

    console.log(`[CACHE] Cleared ${cacheRecords.length} cache records`);
    return { deletedCount: cacheRecords.length };
  },
});

// Debug helper to inspect Vertex URLs
export const debugVertexUrls = query({
  args: {},
  handler: async (ctx) => {
    const VERTEX_REGEX = /vertexaisearch|grounding-api-redirect|vertexaisearch\.cloud\.google\.com/i;

    // Find scans with Vertex URLs
    const allScans = await ctx.db
      .query("keywordEngineScans")
      .filter((q) => q.eq(q.field("status"), "completed"))
      .take(100);

    const scansWithVertex = allScans.filter(scan =>
      scan.sources.some(source => VERTEX_REGEX.test(source.url))
    );

    const vertexSamples = scansWithVertex.slice(0, 5).flatMap(scan =>
      scan.sources
        .filter(source => VERTEX_REGEX.test(source.url))
        .map(source => ({
          engine: scan.engine,
          title: source.title,
          url: source.url,
        }))
    );

    return {
      totalScansChecked: allScans.length,
      scansWithVertex: scansWithVertex.length,
      samples: vertexSamples,
    };
  },
});

// DEBUG: Get failed engine scans for a scan run
export const getFailedEngineScans = query({
  args: {
    scanRunId: v.id("projectScanRuns"),
  },
  handler: async (ctx, { scanRunId }) => {
    const allScans = await ctx.db
      .query("keywordEngineScans")
      .withIndex("by_scan_run", (q) => q.eq("projectScanRunId", scanRunId))
      .collect();

    const failed = allScans.filter(s => s.status === "failed");

    return {
      total: allScans.length,
      failed: failed.length,
      completed: allScans.filter(s => s.status === "completed").length,
      pending: allScans.filter(s => s.status === "pending").length,
      running: allScans.filter(s => s.status === "running").length,
      failedScans: failed.map(s => ({
        keyword: s.keyword,
        engine: s.engine,
        error: s.error,
        status: s.status,
        createdAt: s.createdAt,
      })),
    };
  },
});
