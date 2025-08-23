# Scan Management System

This directory contains the scan management functionality for trackings.ai, providing comprehensive AI search engine ranking tracking across ChatGPT, Claude, Gemini, and Perplexity.

## 🏗️ Architecture Overview

### Data Flow Hierarchy
```
Project → ProjectScan → ProjectScanRun → KeywordScan
```

- **Project**: Individual client brand/website
- **ProjectScan**: Scan configuration (keywords, type, schedule)
- **ProjectScanRun**: Individual execution instance
- **KeywordScan**: Results for each keyword across all AI engines

### Scan Types

#### One-Time Scans
- **Purpose**: Ad-hoc ranking analysis
- **Execution**: Single run per scan configuration
- **Status Flow**: pending → running → completed
- **Use Case**: Initial brand assessment, competitive analysis

#### Recurring Scans
- **Purpose**: Ongoing monitoring and trend tracking
- **Intervals**: Daily, weekly, monthly
- **Status Flow**: scheduled → running → completed → scheduled
- **Automation**: Hourly cron job checks for due scans
- **Use Case**: Regular client reporting, performance monitoring

## 🔄 Technical Implementation

### Core Backend Files
```
convex/
├── projectScans.ts           # Scan configuration and triggering
├── projectScanRuns.ts        # Core DataForSEO integration
├── keywordScans.ts          # Individual keyword results
├── crons.ts                 # Automated recurring execution (runs every 15 minutes for recurring scans; daily for cleanup and stats generation - currently placeholders)
└── ├── debugEngines.ts          # Utilities for direct DataForSEO API testing and verifying engine capabilities (e.g., `testCountryCityCombinations` for geo-targeting).
```

### Frontend Structure
```
app/dashboard/projects/[id]/scans/
└── [scanId]/
    ├── page.tsx             # Individual scan results view
    └── components/          # Components specific to scan detail page
```

### Key Hooks & Data Flow
- **`useLiveScanData` (from `../../logic/useScanOperations.ts`)**: A comprehensive hook that provides real-time scan data, including `scan` details, `scanRuns`, `latestRun` information, `keywordResults`, loading states, progress, and keyword counts. It consolidates data fetching and state management for the scan detail page.
- **`api.keywordEngineScans.getConsolidatedKeywordResults`**: This Convex query is used in `page.tsx` to fetch the processed and consolidated keyword ranking data displayed in the `KeywordsTable`. It groups individual engine results by keyword and calculates average ranks.
- **`api.keywordEngineScans.getKeywordHistory`**: Retrieves historical ranking data for a specific keyword across multiple scan runs, essential for trend analysis and charting.

### UI Elements & Indicators
- **Test Mode Badge**: A "Test Mode" badge is displayed on the scan detail page if the scan is in test mode, indicating it uses sample data.
- **Scan Progress Bar**: Shows real-time progress for running scans, including completed keywords count.
- **Error Message Display**: For failed scans, a dedicated card displays the `errorMessage` from the latest run, providing immediate feedback on why a scan failed.
- **Key Metrics Cards**: Displays important statistics like total keywords, number of scan runs, duration of the latest run, and average ranking.
- **KeywordsTable Configuration**: The `KeywordsTable` component is used to display detailed keyword rankings, configured to show the average ranking column (`showAvgColumn={true}`) but not the position change column (`showChangeColumn={false}`) in this view.

## 📊 DataForSEO Integration

### AI Engine Coverage
Localization for all engines is currently handled via **prompt engineering** (injecting location context into the LLM prompt), not through explicit DataForSEO API parameters. The `supportsCountry` and `supportsCity` flags below indicate the *potential* for direct API parameter support, but are not currently utilized as such.

- **ChatGPT** (gpt-4o-mini): Potential for `web_search_country_iso_code` and `web_search_city`.
- **Claude** (claude-3-5-sonnet-latest): DataForSEO documentation claims support, but testing shows it does NOT support country/city parameters.
- **Gemini** (gemini-2.5-flash): Only supports basic `web_search` boolean; no country/city parameters.
- **Perplexity** (sonar-pro): Potential for `web_search_country_iso_code`.

### Processing Pipeline
1. **Async Scheduling**: 32 concurrent operations (keywords × engines)
2. **Rate Limiting**: Engine-specific delays to respect API limits
3. **Credit Deduction**: Credits are deducted from the user's account upon successful completion of a scan run. The cost is calculated based on the number of keywords and a predefined `CREDITS_PER_KEYWORD` constant. This is skipped for `testMode` projects.
4. **Result Parsing**: 20 companies per engine with intelligent extraction
4. **Company Detection**: LLM-enhanced matching with regex fallback
5. **Progress Tracking**: Real-time updates with atomic completion

### Key Features
- **🔍 Intelligent Parsing**: Multiple pattern matching for various result formats
- **🤖 LLM Enhancement**: Gemini 2.0 Flash for accurate company detection
- **⚡ Concurrent Processing**: Staggered execution with rate limiting
- **🛡️ Error Resilience**: Individual failures don't stop entire scans
- **📈 Progress Tracking**: Real-time updates and status management, including automatic parent scan status updates upon run completion.

### Scan Actions

#### Delete Scan
- **Functionality**: Allows permanent deletion of a scan and all its associated history and results.
- **Confirmation**: Requires user confirmation via an `AlertDialog` to prevent accidental deletion.
- **Implementation**: Handled by `handleDeleteScan` function, which calls `useScanOperations().deleteScan`.

#### Run Again (Re-trigger Scan)
- **Functionality**: Initiates a new run for an existing scan.
- **Behavior for One-Time Scans**: Deletes the current one-time scan and creates a brand new one with the same configuration. This ensures a fresh scan run.
- **Behavior for Recurring Scans**: Triggers an additional run for the existing recurring scan, incrementing its run count.
- **Conditional Availability**: Button is disabled if the scan is currently running or is a test mode project.
- **Implementation**: Handled by `handleTriggerScan` function, which calls `useScanOperations().triggerExistingScan` or `useScanOperations().createAndTriggerScan`.

## 🧪 Testing & Validation

### Comprehensive Edge Case Testing
✅ **Special Characters**: `™®©特殊符号` (trademark + Chinese)  
✅ **Unicode Support**: Chinese characters `测试`  
✅ **Long Keywords**: 80+ character keywords with special symbols  
✅ **Quoted Keywords**: Keywords with quotes and punctuation  
✅ **Empty Keywords**: Graceful handling of edge cases

### Production Readiness
✅ **Automated Cron Jobs**: Hourly execution with full pipeline testing  
✅ **Error Handling**: Comprehensive error tracking and recovery  
✅ **Race Condition Prevention**: Atomic updates prevent duplicate operations  
✅ **Database Integrity**: Proper relationship management across all tables

### Known Issues
⚠️ **Zero Keywords Bug**: Scans with empty keyword arrays may get stuck in "running" status

## 🎯 Company Detection System

### LLM-Enhanced Matching
- **Primary**: Gemini 2.0 Flash via OpenRouter for intelligent matching
- **Fallback**: Regex-based detection for reliability
- **Accuracy**: Handles variations like "slides.stream" → "Slides Stream - AI Presentations"

### Test Examples
```javascript
// Exact match
"slides.stream" → "Slides.stream" ✅

// Variation match  
"slides.stream" → "Slides Stream - AI Presentations" ✅

// Not found
"slides.stream" → null (when not in results) ✅
```

## 🔄 Automated Scheduling

### Cron Job System
- **Frequency**: Every hour (0 * * * *)
- **Process**: Check for due recurring scans
- **Execution**: Automatic scan triggering with error handling
- **Monitoring**: Comprehensive logging for debugging

### Status Management
```
scheduled → running → completed → scheduled
     ↑                              ↓
     └── nextRunAt (calculated) ←───┘
```

## 📈 Performance Metrics

### Scaling Capabilities
- **Concurrent Operations**: 32 simultaneous API calls
- **Rate Limiting**: Engine-specific throttling
- **Cost Optimization**: Per-operation cost tracking
- **Error Recovery**: Failed operations don't cascade

### Production Validation
- **End-to-End Testing**: Full pipeline verification
- **Edge Case Handling**: Comprehensive error scenario testing  
- **Cron Job Validation**: Automated scheduling confirmed working
- **Multi-Engine Reliability**: All 4 AI engines functioning correctly

## 🛠️ Development Notes

### Adding New AI Engines
1. Update `AI_ENGINE_CONFIGS` in `projectScanRuns.ts`
2. Add rate limiting configuration
3. Update keyword scan schema for new engine
4. Test with various keyword types

### Monitoring & Debugging
- Use `debugEngines.ts` for individual engine testing
- Check Convex logs for cron job execution
- Monitor `keywordScanResults` arrays for completion tracking
- Verify `nextRunAt` timestamps for recurring scans

### Future Enhancements
- **Additional Engines**: Integration roadmap for new AI platforms
- **Advanced Analytics**: Trend analysis and competitive intelligence
- **Bulk Operations**: Multi-project scan capabilities
- **Enhanced Monitoring**: Real-time dashboard for scan status

---

## 🔗 Related Documentation
- [Root README.md](../../../../../README.md) - Full project overview
- [Projects README.md](../README.md) - Project management documentation
- [DataForSEO Integration](../../../../../README.md#-dataforseo-integration-architecture) - Detailed API documentation