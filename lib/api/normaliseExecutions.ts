import { Status60bEnum } from './generated/models/Status60bEnum';

// Pin data structure for execution results
export interface ExecutionPinData {
  id?: number;
  latitude: number;
  longitude: number;
  is_center?: boolean;
  maps_link?: string | null;
  found: boolean; // Whether business was found at this pin
  rank?: number; // Rank at this specific pin (1-20, null if not found)
  place_id?: string;
  title?: string;
}

// Keyword result within an execution
export interface ExecutionKeywordResult {
  keyword: string;
  pins: ExecutionPinData[];
  avg_rank: number | null;
  found_count: number;
  total_pins: number;
}

// Business data in execution response
export interface ExecutionBusinessData {
  uuid: string;
  name: string;
  url: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string | null;
}

// Core execution summary (for list views)
export interface ExecutionSummary {
  id: string;
  scan_uuid: string;
  executed_at: string; // ISO datetime when execution completed
  keywords: string[];
  pin_count: number;
  avg_rank: number | null;
  total_results: number;
  found_results: number;
  status: Status60bEnum;
  created_at?: string;
  // New fields from enhanced backend API
  business?: ExecutionBusinessData | null;
  scan_type?: string;
  radius?: number;
  share_url?: string | null;
  public_share_enabled?: boolean;
  test_mode?: boolean;
  archived?: boolean;
  is_paused?: string;
}

// Detailed execution data (includes full results)
export interface ExecutionDetail extends ExecutionSummary {
  results_snapshot: {
    [keyword: string]: {
      pins: ExecutionPinData[];
      avg_rank: number | null;
    };
  };
  // Transformed version for easier UI consumption
  keyword_results?: ExecutionKeywordResult[];
}

// Response format for paginated execution lists
export interface ExecutionListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ExecutionSummary[];
}

// For backward compatibility
export interface Execution extends ExecutionSummary {
  completed_at: string; // Alias for executed_at
  uuid: string; // For scans, this would be scan_uuid
}

export interface ExecutionList {
  count: number;
  results: Execution[];
}

// Backend execution data structure
interface BackendExecutionData {
  id?: string | number;
  uuid?: string;
  scan?: string | { uuid?: string; id?: string | number }; // Can be object or string
  scan_uuid?: string;
  executed_at?: string | null;
  completed_at?: string | null;
  created_at?: string | null;
  keywords?: string[] | string | null;
  pin_count?: number | null;
  pinCount?: number | null;
  avg_rank?: number | string | null;
  total_results?: number | null;
  found_results?: number | null;
  status?: Status60bEnum | string | null;
  results_snapshot?: Record<string, BackendKeywordResult> | null;
  results?: Record<string, BackendKeywordResult> | null; // Alternate field name in execution detail
  // New fields from enhanced backend API
  business?: ExecutionBusinessData | null;
  scan_type?: string;
  radius?: number;
  share_url?: string | null;
  public_share_enabled?: boolean;
  test_mode?: boolean;
  archived?: boolean;
  is_paused?: string;
}

// Transform backend execution format to our typed format
export function normaliseExecution(data: BackendExecutionData): ExecutionSummary {
  // Extract scan UUID - backend might send it as a nested object ID or direct string
  let scanUuid = '';
  if (data.scan_uuid) {
    scanUuid = data.scan_uuid;
  } else if (data.scan) {
    // scan could be an object with uuid or id, or just a string
    scanUuid = typeof data.scan === 'object' && data.scan ? 
      String(data.scan.uuid || data.scan.id || '') : String(data.scan);
  }
  
  return {
    id: String(data.id || data.uuid || ''),
    scan_uuid: scanUuid,
    executed_at: data.executed_at || data.completed_at || data.created_at || '',
    keywords: Array.isArray(data.keywords) ? data.keywords : 
              typeof data.keywords === 'string' ? data.keywords.split(',') : [],
    pin_count: data.pin_count || data.pinCount || 0,
    avg_rank: data.avg_rank !== undefined && data.avg_rank !== null ? 
              Number(data.avg_rank) : null,
    total_results: data.total_results || 0,
    found_results: data.found_results || 0,
    status: (data.status as Status60bEnum) || Status60bEnum.COMPLETED,
    created_at: data.created_at || undefined,
    // Map new fields from enhanced backend API
    business: data.business || null,
    scan_type: data.scan_type,
    radius: data.radius,
    share_url: data.share_url || null,
    public_share_enabled: data.public_share_enabled,
    test_mode: data.test_mode,
    archived: data.archived,
    is_paused: data.is_paused
  };
}

// Backend keyword result structure
interface BackendKeywordResult {
  pins?: ExecutionPinData[];
  avg_rank?: number | null;
}

// Transform backend execution detail format
export function normaliseExecutionDetail(data: BackendExecutionData | { execution: BackendExecutionData }): ExecutionDetail {
  // Handle wrapped response from backend
  const executionData = 'execution' in data ? data.execution : data;
  
  const summary = normaliseExecution(executionData);
  
  // Transform results_snapshot to keyword_results array if needed
  const keywordResults: ExecutionKeywordResult[] = [];
  
  // Backend returns results_snapshot as 'results' in execution detail
  const resultsData = executionData.results_snapshot || executionData.results;
  
  if (resultsData) {
    for (const [keyword, result] of Object.entries(resultsData)) {
      const keywordData = result as BackendKeywordResult;
      const pins = keywordData.pins || [];
      keywordResults.push({
        keyword,
        pins,
        avg_rank: keywordData.avg_rank || null,
        found_count: pins.filter(p => p.found).length,
        total_pins: pins.length
      });
    }
  }
  
  // Transform resultsData to ensure proper typing
  const transformedSnapshot: { [keyword: string]: { pins: ExecutionPinData[]; avg_rank: number | null; } } = {};
  if (resultsData) {
    for (const [keyword, result] of Object.entries(resultsData)) {
      const keywordData = result as BackendKeywordResult;
      transformedSnapshot[keyword] = {
        pins: keywordData.pins || [],
        avg_rank: keywordData.avg_rank || null
      };
    }
  }

  return {
    ...summary,
    results_snapshot: transformedSnapshot,
    keyword_results: keywordResults
  };
}

// Backend response structures
interface BackendPaginatedResponse {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results: BackendExecutionData[];
}

// Normalize execution list responses
export function normaliseExecutionList(
  resp: BackendExecutionData[] | BackendPaginatedResponse | BackendExecutionData
): ExecutionListResponse {
  if (Array.isArray(resp)) {
    return { 
      count: resp.length, 
      results: resp.map(normaliseExecution),
      next: null,
      previous: null
    };
  }
  
  if ('results' in resp && Array.isArray(resp.results)) {
    const paginatedResp = resp as BackendPaginatedResponse;
    return { 
      count: paginatedResp.count || paginatedResp.results.length, 
      results: paginatedResp.results.map(normaliseExecution),
      next: paginatedResp.next || null,
      previous: paginatedResp.previous || null
    };
  }
  
  // Single-object detail
  return { 
    count: 1, 
    results: [normaliseExecution(resp as BackendExecutionData)],
    next: null,
    previous: null
  };
}

// For backward compatibility - transform to simple format
export function toSimpleExecutionList(response: ExecutionListResponse): ExecutionList {
  return {
    count: response.count,
    results: response.results.map(exec => ({
      ...exec,
      completed_at: exec.executed_at,
      uuid: exec.scan_uuid
    }))
  };
}