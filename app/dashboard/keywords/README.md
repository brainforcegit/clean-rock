# Keywords Feature Documentation

## Overview
The Keywords feature provides comprehensive keyword tracking and analysis capabilities, allowing users to monitor keyword performance across AI search engines and manage keyword groups efficiently.

## Architecture

### File Structure
```
keywords/
├── page.tsx              # Keywords overview with groups and performance
├── upload/
│   └── page.tsx         # CSV upload with preview and validation
├── [id]/
│   └── page.tsx         # Individual keyword detail page
└── README.md            # This documentation
```

## Features Implemented

### 🎯 Keywords Management (January 2025)

#### Keywords Overview (`page.tsx`)
- **Dual View**: All Keywords and Keyword Groups tabs
- **Performance Table**: Enhanced table with separate columns for each AI search engine
- **Search & Filter**: Real-time search across keywords and groups
- **Visual Indicators**: Color-coded ranking badges and trend arrows
- **Quick Stats**: Total keywords, groups, average ranking, and active brands

#### CSV Upload System (`upload/page.tsx`)
- **Three-Step Process**: Upload → Preview → Complete
- **Smart Parsing**: Automatic detection of keyword, category, and priority columns
- **Preview Table**: Review up to 20 keywords before import
- **Validation**: Error handling and duplicate detection
- **Template Download**: Formatted CSV template for users
- **Group Naming**: Custom naming for imported keyword sets

#### Individual Keyword Page (`[id]/page.tsx`)
- **Brand Rankings**: Shows all brands currently ranking for the keyword
- **Search Engine Breakdown**: Separate performance per AI search engine
- **Competition Analysis**: Ranking distribution and top performers
- **Historical Trends**: Performance over time (planned)

### 📈 Data Structure

#### Keyword Interface
```typescript
interface Keyword {
  id: string;
  keyword: string;
  group: string;
  avgRanking: number;
  previousRanking?: number;
  brandsTracking: number;
  lastUpdated: string;
  searchEngines: {
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  };
}
```

#### Keyword Group Interface
```typescript
interface KeywordGroup {
  id: string;
  name: string;
  keywordsCount: number;
  createdAt: string;
  avgRanking: number;
}
```

#### CSV Parsing Interface
```typescript
interface ParsedKeyword {
  keyword: string;
  category?: string;
  priority?: string;
}
```

## CSV Upload Feature

### Upload Process
1. **File Selection**: Accept only `.csv` files with drag-and-drop support
2. **Parsing**: Automatic column detection and mapping
3. **Preview**: Display first 20 keywords with remove option
4. **Group Naming**: Required group name for organization
5. **Import**: Batch import with progress indication
6. **Completion**: Success confirmation with next steps

### Supported CSV Formats
```csv
keyword,category,priority
AI automation tools,AI Tools,High
machine learning platform,AI Tools,Medium
business intelligence,Enterprise Software,High
```

### Column Recognition
- **Required**: `keyword` column (any variation)
- **Optional**: `category`/`group`, `priority`/`importance`
- **Flexible**: Case-insensitive header matching

## Visual Design Improvements

### Enhanced Tables
- **Sticky Headers**: Column headers remain visible during scroll
- **Search Engine Columns**: Dedicated column for ChatGPT, Perplexity, Claude, Gemini
- **Trend Indicators**: Position change arrows with numerical values
- **Row Striping**: Alternating row colors for better readability

### Color-Coded Rankings
- **Position 1**: 🥇 Yellow badges (Excellent)
- **Positions 2-3**: 🟢 Green badges (Very Good)
- **Positions 4-5**: 🔵 Blue badges (Good)
- **Positions 6-10**: 🟠 Orange badges (Needs Work)
- **Positions 11+**: 🔴 Red badges (Poor)

### Keyword Groups
- **Grid Layout**: Clean card-based display of keyword groups
- **Group Stats**: Keywords count, creation date, average ranking
- **Add New Group**: Prominent call-to-action for creating groups

## Data Flow

### Keywords Listing
1. **Load Keywords**: Fetch all keywords and groups from database
2. **Search Filter**: Real-time filtering across keyword text and groups
3. **Sorting**: Multiple sort options (ranking, alphabetical, last updated)

### CSV Upload
1. **File Upload**: Parse CSV and extract keywords
2. **Column Mapping**: Intelligent mapping of CSV columns
3. **Preview Generation**: Display parsed data for user review
4. **Batch Import**: Create keyword group and import all keywords

### Keyword Detail
1. **Load Keyword**: Fetch keyword data and associated brand rankings
2. **Brand Analysis**: Show which brands rank for this keyword
3. **Competition View**: Display ranking distribution across brands

## Search Engine Integration

### AI Search Engines Tracked
- **ChatGPT** (OpenAI): Green color scheme
- **Perplexity** (AI Search): Blue color scheme  
- **Claude** (Anthropic): Orange color scheme
- **Gemini** (Google): Purple color scheme

### Ranking Data Structure
Each keyword tracks positions across all four AI search engines, allowing for:
- Cross-platform comparison
- Engine-specific optimization strategies
- Comprehensive ranking analysis

## Navigation Flow
```
/dashboard/keywords → Keywords overview
├── All Keywords tab → Table of all keywords
├── Keyword Groups tab → Grid of keyword groups
├── /upload → CSV upload process
│   ├── Upload step → File selection
│   ├── Preview step → Review and edit
│   └── Complete step → Success confirmation
└── /[id] → Individual keyword detail
    ├── Brand rankings for this keyword
    ├── Search engine performance
    └── Competition analysis
```

## Integration Points

### DataForSEO API Integration
- **Keyword Tracking**: Real-time ranking data for all AI search engines
- **Competition Data**: Brands ranking for specific keywords
- **Historical Data**: Track ranking changes over time
- **Bulk Processing**: Efficient handling of large keyword sets

### Future Enhancements
- **Keyword Research**: Suggest related keywords and search volumes
- **Competitor Keywords**: Discover what keywords competitors rank for
- **Ranking Alerts**: Notifications for significant ranking changes
- **Advanced Filtering**: Multi-parameter filtering and saved filters
- **Export Options**: Export keyword data in various formats
- **Keyword Clustering**: Group semantically related keywords
- **SERP Features**: Track AI search result features and snippets

## Performance Considerations
- **Pagination**: Handle large keyword datasets efficiently
- **Search Optimization**: Debounced search with indexing
- **CSV Processing**: Streaming upload for large files
- **Caching**: Efficient caching of frequently accessed keyword data
- **Bulk Operations**: Optimized batch processing for imports and updates