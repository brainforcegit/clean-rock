# DataForSEO AI Optimization API Integration Plan

## Overview

This document outlines the comprehensive integration plan for DataForSEO's AI Optimization API into our AI ranking tracking system. We will leverage native web search capabilities across multiple AI engines to track how different companies rank in AI search results for specific keywords.

## 🎯 Objective

Create a live scanning system that tracks company rankings across ChatGPT, Claude, Gemini, and Perplexity using their native web search capabilities to provide real-time competitive intelligence for SEO agencies.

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

## 📡 API Endpoints & Implementation

### Base Configuration
```javascript
const DATAFORSEO_CONFIG = {
  baseURL: 'https://api.dataforseo.com/v3/ai_optimization',
  credentials: {
    username: process.env.DATAFORSEO_USERNAME,
    password: process.env.DATAFORSEO_PASSWORD
  },
  timeout: 120000 // 2 minutes
}
```

### 1. ChatGPT Integration

**Endpoint:** `/chat_gpt/llm_responses/live`

```bash
curl -X POST "https://api.dataforseo.com/v3/ai_optimization/chat_gpt/llm_responses/live" \
  -u "username:password" \
  -H "Content-Type: application/json" \
  -d '[{
    "user_prompt": "What are the top 5 best CRM software companies in 2025? Include pricing and market share.",
    "model_name": "gpt-4o-mini",
    "temperature": 0.1,
    "max_output_tokens": 1000,
    "web_search": true,
    "force_web_search": true,
    "web_search_country_iso_code": "US"
  }]'
```

**Expected Response Structure:**
```json
{
  "status_code": 20000,
  "cost": 0.015,
  "tasks": [{
    "result": [{
      "model_name": "gpt-4o-mini-2025-XX-XX",
      "web_search": true,
      "items": [{
        "sections": [{
          "text": "Rankings and analysis...",
          "annotations": [
            {
              "title": "Source Title",
              "url": "https://source.com"
            }
          ]
        }]
      }]
    }]
  }]
}
```

### 2. Claude Integration

**Endpoint:** `/claude/llm_responses/live`

```bash
curl -X POST "https://api.dataforseo.com/v3/ai_optimization/claude/llm_responses/live" \
  -u "username:password" \
  -H "Content-Type: application/json" \
  -d '[{
    "user_prompt": "What are the top 5 best CRM software companies in 2025? Include pricing and market share.",
    "model_name": "claude-3-5-sonnet-latest",
    "temperature": 0.1,
    "max_output_tokens": 1000,
    "web_search": true,
    "force_web_search": true,
    "web_search_country_iso_code": "US"
  }]'
```

### 3. Gemini Integration

**Endpoint:** `/gemini/llm_responses/live`

```bash
curl -X POST "https://api.dataforseo.com/v3/ai_optimization/gemini/llm_responses/live" \
  -u "username:password" \
  -H "Content-Type: application/json" \
  -d '[{
    "user_prompt": "What are the top 5 best CRM software companies in 2025? Include pricing and market share.",
    "model_name": "gemini-2.5-flash",
    "temperature": 0.1,
    "max_output_tokens": 1000,
    "web_search": true
  }]'
```

### 4. Perplexity Integration

**Endpoint:** `/perplexity/llm_responses/live`

```bash
curl -X POST "https://api.dataforseo.com/v3/ai_optimization/perplexity/llm_responses/live" \
  -u "username:password" \
  -H "Content-Type: application/json" \
  -d '[{
    "user_prompt": "What are the top 5 best CRM software companies in 2025? Include pricing and market share.",
    "model_name": "sonar-pro",
    "temperature": 0.1,
    "max_output_tokens": 1000,
    "web_search_country_iso_code": "US"
  }]'
```

## 🏗️ Architecture Implementation

### Scan Creation Workflow

```javascript
// 1. Create Scan Document (Instant)
const createScan = async (scanData) => {
  const scan = await ctx.db.insert("scans", {
    projectId: scanData.projectId,
    keywords: scanData.keywords,
    targetDomains: scanData.targetDomains,
    status: "running",
    progress: 0,
    aiEngines: ["chatgpt", "claude", "gemini", "perplexity"],
    createdAt: Date.now(),
    results: {}
  })
  
  // Trigger background processing
  await ctx.scheduler.runAfter(0, "processScan", { scanId: scan })
  return scan
}

// 2. Process Each AI Engine
const processAIEngine = async (engine, prompt, config) => {
  const endpoint = `${DATAFORSEO_CONFIG.baseURL}/${engine}/llm_responses/live`
  
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify([{
      user_prompt: prompt,
      ...config
    }])
  })
  
  return response.json()
}

// 3. Parse Rankings from Response
const parseRankings = (aiResponse, engine) => {
  const text = aiResponse.tasks[0].result[0].items[0].sections[0].text
  const annotations = aiResponse.tasks[0].result[0].items[0].sections[0].annotations
  
  // Extract company rankings using regex/NLP
  const rankings = extractCompanyRankings(text)
  
  return {
    engine,
    rankings,
    sources: annotations,
    cost: aiResponse.cost,
    timestamp: Date.now(),
    webSearch: aiResponse.tasks[0].result[0].web_search
  }
}
```

### Convex Actions Structure

```javascript
// convex/actions/scanEngine.js
export const scanAIEngine = action({
  args: {
    scanId: v.id("scans"),
    engine: v.string(),
    keyword: v.string(),
    targetDomains: v.array(v.string())
  },
  handler: async (ctx, args) => {
    const { scanId, engine, keyword, targetDomains } = args
    
    try {
      // Build prompt
      const prompt = `What are the top companies for "${keyword}"? Include companies like ${targetDomains.join(', ')} and rank them with current market data.`
      
      // Get engine config
      const config = getEngineConfig(engine)
      
      // Call DataForSEO API
      const response = await processAIEngine(engine, prompt, config)
      
      // Parse results
      const rankings = parseRankings(response, engine)
      
      // Update scan document
      await ctx.runMutation("updateScanResults", {
        scanId,
        engine,
        results: rankings
      })
      
    } catch (error) {
      await ctx.runMutation("updateScanError", {
        scanId,
        engine,
        error: error.message
      })
    }
  }
})
```

## 📊 Data Processing & Storage

### Ranking Extraction Logic

```javascript
const extractCompanyRankings = (text) => {
  const rankings = []
  
  // Pattern matching for numbered lists
  const numberedPattern = /(\d+)\.\s*\*?\*?([^*\n]+)\*?\*?/g
  let match
  
  while ((match = numberedPattern.exec(text)) !== null) {
    const rank = parseInt(match[1])
    const companyName = match[2].trim()
    
    rankings.push({
      rank,
      company: companyName,
      context: extractCompanyContext(text, companyName)
    })
  }
  
  return rankings
}

const extractCompanyContext = (text, companyName) => {
  // Extract pricing, market share, features mentioned near company name
  const sentences = text.split(/[.!?]/)
  const relevantSentences = sentences.filter(s => 
    s.toLowerCase().includes(companyName.toLowerCase())
  )
  
  return {
    pricing: extractPricing(relevantSentences),
    marketShare: extractMarketShare(relevantSentences),
    features: extractFeatures(relevantSentences)
  }
}
```

### Database Schema Integration

```javascript
// Scan results storage
{
  scanId: "scan_123",
  results: {
    chatgpt: {
      rankings: [
        { rank: 1, company: "Salesforce", pricing: "$25/user/month" },
        { rank: 2, company: "HubSpot", pricing: "$20/user/month" }
      ],
      sources: [...],
      cost: 0.015,
      webSearch: true
    },
    claude: { ... },
    gemini: { ... },
    perplexity: { ... }
  }
}
```

## 🔄 Real-time Updates

### Progress Tracking

```javascript
// Update scan progress as engines complete
const updateProgress = async (scanId) => {
  const scan = await ctx.db.get(scanId)
  const completedEngines = Object.keys(scan.results || {}).length
  const totalEngines = scan.aiEngines.length
  const progress = Math.round((completedEngines / totalEngines) * 100)
  
  await ctx.db.patch(scanId, { 
    progress,
    status: progress === 100 ? "completed" : "running"
  })
}
```

### Live UI Updates

```javascript
// React hook for live scan updates
const useLiveScan = (scanId) => {
  const scan = useQuery("scans.getById", { scanId })
  
  return {
    scan,
    isComplete: scan?.status === "completed",
    progress: scan?.progress || 0,
    results: scan?.results || {},
    errors: scan?.errors || {}
  }
}
```

## 💰 Cost Management

### Rate Limiting & Optimization

```javascript
const RATE_LIMITS = {
  chatgpt: { maxConcurrent: 5, delayMs: 1000 },
  claude: { maxConcurrent: 3, delayMs: 2000 },
  gemini: { maxConcurrent: 10, delayMs: 500 },
  perplexity: { maxConcurrent: 5, delayMs: 1000 }
}

// Implement queue system for API calls
const processWithRateLimit = async (engine, requests) => {
  const { maxConcurrent, delayMs } = RATE_LIMITS[engine]
  const queue = new PQueue({ 
    concurrency: maxConcurrent,
    interval: delayMs,
    intervalCap: 1
  })
  
  return Promise.all(
    requests.map(req => queue.add(() => processAIEngine(engine, req.prompt, req.config)))
  )
}
```

## 🔍 Competitive Intelligence Features

### Ranking Comparison Analysis

```javascript
const generateCompetitiveInsights = (scanResults) => {
  const { chatgpt, claude, gemini, perplexity } = scanResults
  
  return {
    crossEngineRankings: analyzeCrossEngineRankings(scanResults),
    uniqueMentions: findUniqueMentions(scanResults),
    consistentWinners: findConsistentWinners(scanResults),
    rankingVariations: analyzeRankingVariations(scanResults),
    sourceAnalysis: analyzeSourceTypes(scanResults)
  }
}
```

## 🚀 Implementation Timeline

### Phase 1: Core Integration (Week 1-2)
- [ ] Set up DataForSEO API credentials
- [ ] Implement basic AI engine integrations
- [ ] Create scan creation and processing flow
- [ ] Test with sample keywords

### Phase 2: Data Processing (Week 3)
- [ ] Build ranking extraction algorithms
- [ ] Implement progress tracking
- [ ] Add error handling and retry logic
- [ ] Create competitive analysis features

### Phase 3: UI Integration (Week 4)
- [ ] Connect to existing scan UI components
- [ ] Add live progress indicators
- [ ] Display comparative rankings
- [ ] Implement result filtering and sorting

### Phase 4: Optimization (Week 5)
- [ ] Add rate limiting and cost management
- [ ] Implement caching for repeated queries
- [ ] Add scan scheduling capabilities
- [ ] Performance testing and optimization

## 🎯 Expected Outcomes

### Value Proposition
- **Real-time AI Search Rankings**: Track how companies rank across different AI engines
- **Competitive Intelligence**: Identify which AI engines favor which companies
- **Market Trends**: Spot emerging companies that appear in AI search results
- **Source Analysis**: Understand which data sources each AI engine prioritizes
- **Cost-Effective**: Unified API for multiple AI engines vs separate integrations

### Success Metrics
- **Scan Completion Rate**: >95% successful scans
- **Response Time**: <30 seconds average per scan
- **Cost per Scan**: <$0.10 across all engines
- **Data Accuracy**: >90% accurate company extraction
- **User Engagement**: Track time spent analyzing results

This comprehensive integration will provide SEO agencies with unprecedented visibility into AI search rankings, delivering actionable competitive intelligence across the rapidly evolving AI search landscape.