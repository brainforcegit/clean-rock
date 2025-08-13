# Scans Feature Documentation

## Overview
The Scans feature provides comprehensive scan management and monitoring capabilities, allowing users to track AI search ranking scans across all brands and keywords with detailed progress and results analysis.

## Architecture

### File Structure
```
scans/
├── page.tsx              # Scans overview with filtering and status tracking
├── new/
│   └── page.tsx         # Scan creation and scheduling
├── [id]/
│   └── page.tsx         # Individual scan detail with full results
└── README.md            # This documentation
```

## Features Implemented

### 🔍 Scan Management (January 2025)

#### Scans Overview (`page.tsx`)
- **Tabbed Interface**: All Scans, Active, Completed, and Issues tabs
- **Enhanced Table**: Detailed scan information with proper spacing
- **Status Tracking**: Real-time scan progress and status updates
- **Quick Actions**: Pause, resume, rerun capabilities
- **Search & Filter**: Filter by brand, keyword, status, or scan type

#### Scan Creation (`new/page.tsx`)
- **Improved UX**: 2/3 form + 1/3 info panel layout
- **Scan Types**: Brand scans and keyword group scans
- **Target Selection**: Choose specific brands or keyword groups
- **Search Engine Selection**: Choose which AI search engines to include
- **Scheduling Options**: One-time or recurring scans with frequency settings
- **Summary Panel**: Live preview of scan configuration

#### Scan Detail Page (`[id]/page.tsx`)
- **Comprehensive Overview**: Progress, keywords scanned, average ranking
- **Enhanced Results Table**: Sticky headers with separate columns per search engine
- **Position Changes**: Visual indicators showing ranking improvements/declines
- **Target Information**: Brand or keyword group details with quick navigation
- **Action Controls**: Pause, resume, rerun, or schedule new scans

### 📊 Data Structure

#### Scan Interface
```typescript
interface Scan {
  id: string;
  type: "one-time" | "recurring" | "keyword-scan" | "brand-scan";
  status: "completed" | "running" | "failed" | "scheduled" | "paused";
  brand?: {
    id: string;
    name: string;
    logo?: string;
    website: string;
  };
  keyword?: string;
  keywordsScanned: number;
  totalKeywords: number;
  avgRanking?: number;
  previousAvgRanking?: number;
  startedAt: string;
  completedAt?: string;
  duration: string;
  nextRun?: string;
  progress: number;
}
```

#### Keyword Result Interface
```typescript
interface KeywordResult {
  id: string;
  keyword: string;
  currentRanking: number;
  previousRanking?: number;
  positionChange: number;
  chatgpt: number;
  perplexity: number;
  claude: number;
  gemini: number;
  lastUpdated: string;
}
```

## Visual Design Improvements

### Enhanced Scan Tables
- **Sticky Left Column**: Scan target column remains visible during scroll
- **Search Engine Columns**: Separate columns for ChatGPT, Perplexity, Claude, Gemini rankings
- **Position Change Indicators**: Trend arrows with numerical position changes
- **Status Icons**: Visual indicators for completed, running, failed, scheduled, paused states
- **Row Alternation**: Striped rows for better data readability

### Scan Status System
- **Completed**: ✅ Green with CheckCircle2 icon
- **Running**: 🔵 Blue with Timer icon  
- **Failed**: ❌ Red with AlertCircle icon
- **Scheduled**: 🟡 Yellow with Calendar icon
- **Paused**: 🟠 Orange with Pause icon

### Progress Visualization
- **Circular Progress**: Custom SVG progress rings for scan completion
- **Progress Percentage**: Clear numerical progress indication
- **Duration Tracking**: Real-time duration display for running scans

## Scan Types

### Brand Scans
- **Target**: Specific brand with all associated keywords
- **Coverage**: All keywords associated with the selected brand
- **Use Case**: Comprehensive brand performance analysis

### Keyword Group Scans  
- **Target**: Specific keyword group across all brands
- **Coverage**: All brands tracked for the selected keywords
- **Use Case**: Keyword competition analysis and market research

### Scheduling Options
- **One-time**: Single execution scan
- **Recurring**: Automated scans with configurable frequency
  - Hourly
  - Daily  
  - Weekly
  - Monthly

## Data Flow

### Scan Creation
1. **Type Selection**: Choose between brand scan or keyword group scan
2. **Target Selection**: Select specific brand or keyword group
3. **Engine Configuration**: Choose which AI search engines to include
4. **Schedule Setup**: Configure timing and recurrence
5. **Scan Initiation**: Submit scan job to processing queue

### Scan Execution
1. **Queue Processing**: Scan added to execution queue
2. **Progress Tracking**: Real-time progress updates via WebSocket
3. **Data Collection**: Fetch rankings from DataForSEO API
4. **Result Storage**: Store individual keyword rankings
5. **Completion Notification**: Update status and notify user

### Scan Monitoring
1. **Status Updates**: Real-time scan status and progress
2. **Results Display**: Live updating of completed keyword rankings
3. **Error Handling**: Failure detection and retry mechanisms
4. **Performance Metrics**: Duration, success rate, and quality metrics

## Enhanced Results Analysis

### Keyword-by-Keyword Breakdown
Each scan result shows detailed rankings for every keyword:
- **Current Position**: Latest ranking position
- **Previous Position**: Historical comparison 
- **Position Change**: Numerical change with trend direction
- **Per-Engine Rankings**: Individual rankings for each AI search engine

### Visual Ranking Indicators
- **Position 1**: 🥇 Yellow badges (Excellent performance)
- **Positions 2-3**: 🟢 Green badges (Very good performance)
- **Positions 4-5**: 🔵 Blue badges (Good performance)  
- **Positions 6-10**: 🟠 Orange badges (Needs improvement)
- **Positions 11+**: 🔴 Red badges (Poor performance)

## Navigation Flow
```
/dashboard/scans → Scans overview
├── All Scans tab → Complete scan history
├── Active tab → Running and scheduled scans
├── Completed tab → Finished scans with results
├── Issues tab → Failed and paused scans
├── /new → Scan creation form
│   ├── Scan configuration
│   ├── Target selection  
│   ├── Engine selection
│   └── Schedule setup
└── /[id] → Individual scan detail
    ├── Scan overview and progress
    ├── Target information
    ├── Detailed keyword results
    └── Action controls
```

## Integration Points

### DataForSEO API Integration
- **Bulk Scanning**: Efficient batch processing of multiple keywords
- **Rate Limiting**: Respect API limits and implement proper queuing
- **Error Handling**: Robust error handling for API failures
- **Data Validation**: Ensure data quality and consistency

### Real-time Updates
- **WebSocket Integration**: Live progress updates during scan execution
- **Status Broadcasting**: Real-time status changes across all connected clients
- **Progress Tracking**: Granular progress reporting for long-running scans

### Future Enhancements
- **Scan Templates**: Pre-configured scan setups for common use cases
- **Advanced Scheduling**: More sophisticated scheduling options
- **Scan Comparison**: Compare results between different scan runs
- **Performance Analytics**: Historical scan performance analysis
- **Custom Notifications**: Configurable alerts for scan completion and issues
- **Scan Optimization**: Intelligent scan scheduling to optimize API usage
- **Parallel Processing**: Multi-threaded scan execution for faster results

## Performance Considerations
- **Queue Management**: Efficient scan queue processing with priority handling
- **Resource Optimization**: Memory and CPU optimization for large scans
- **Caching Strategy**: Cache frequently accessed scan results
- **Database Optimization**: Efficient storage and retrieval of scan data
- **API Rate Limiting**: Intelligent rate limiting to maximize throughput while respecting limits