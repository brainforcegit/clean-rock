import { 
  normaliseExecutionList, 
  normaliseExecutionDetail,
  ExecutionList,
  ExecutionListResponse,
  ExecutionSummary,
  ExecutionDetail,
  toSimpleExecutionList
} from './normaliseExecutions'
import axios from '@/lib/axios'

// Re-export types for easier imports
export type { 
  ExecutionPinData,
  ExecutionKeywordResult,
  ExecutionSummary,
  ExecutionDetail,
  ExecutionListResponse,
  ExecutionList,
  Execution
} from './normaliseExecutions'

// Type for pagination parameters
export interface ExecutionListParams {
  page?: number;
  page_size?: number;
  ordering?: string; // e.g., '-executed_at' for newest first
}

// Type for execution comparison result
export interface ExecutionComparison {
  execution1: ExecutionDetail;
  execution2: ExecutionDetail;
  comparison: {
    keyword: string;
    exec1_rank: number | null;
    exec2_rank: number | null;
    change: number | null; // positive = improved, negative = worsened
    changePercent: number | null;
  }[];
  summary: {
    totalKeywords: number;
    improved: number;
    worsened: number;
    unchanged: number;
    avgChangePercent: number | null;
  };
}

/**
 * List immutable executions for a scan with pagination support.
 * Uses the execution_history endpoint which returns paginated results.
 * 
 * Note: Backend only returns execution history for recurring scans.
 * One-time scans will return an empty executions array.
 */
export async function listExecutions(
  scanUuid: string, 
  params?: ExecutionListParams
): Promise<ExecutionListResponse> {
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.append('page', params.page.toString());
  if (params?.page_size) queryParams.append('page_size', params.page_size.toString());
  if (params?.ordering) queryParams.append('ordering', params.ordering);
  
  const url = `/api/scans/${scanUuid}/execution_history/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
  const response = await axios.get(url);
  
  // Backend might return {executions: []} for non-recurring scans
  if (response.data && 'executions' in response.data && Array.isArray(response.data.executions)) {
    return normaliseExecutionList(response.data.executions);
  }
  
  return normaliseExecutionList(response.data);
}

/**
 * List public executions by share token with pagination.
 */
export async function listPublicExecutions(
  token: string,
  params?: ExecutionListParams
): Promise<ExecutionListResponse> {
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.append('page', params.page.toString());
  if (params?.page_size) queryParams.append('page_size', params.page_size.toString());
  if (params?.ordering) queryParams.append('ordering', params.ordering);
  
  const url = `/api/scans/public/${token}/execution_history/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
  const response = await axios.get(url);
  return normaliseExecutionList(response.data);
}

/**
 * Get a specific execution by its ID.
 * This uses the dedicated execution detail endpoint.
 */
export async function getExecutionById(
  executionId: string
): Promise<ExecutionDetail> {
  // The generated API returns ScanDetail but backend actually returns execution data
  // We need to fetch directly to get the proper response format
  const response = await axios.get(`/api/scans/executions/${executionId}/`);
  return normaliseExecutionDetail(response.data);
}

/**
 * Get execution by date for a specific scan.
 * Date should be in YYYY-MM-DD format.
 */
export async function getExecutionByDate(
  scanUuid: string,
  date: string
): Promise<ExecutionDetail> {
  // Use axios directly to get proper response format
  const response = await axios.get(`/api/scans/${scanUuid}/history/${date}/`);
  return normaliseExecutionDetail(response.data);
}

/**
 * Get public execution by date.
 * Date should be in YYYY-MM-DD format.
 */
export async function getPublicExecutionByDate(
  token: string,
  date: string
): Promise<ExecutionDetail> {
  const response = await axios.get(`/api/scans/public/${token}/history/${date}/`);
  return normaliseExecutionDetail(response.data);
}

/**
 * Compare two executions and calculate ranking changes.
 * Both executions should belong to the same scan for meaningful comparison.
 */
export async function compareExecutions(
  execution1Id: string,
  execution2Id: string
): Promise<ExecutionComparison> {
  // Fetch both executions in parallel
  const [exec1, exec2] = await Promise.all([
    getExecutionById(execution1Id),
    getExecutionById(execution2Id)
  ]);
  
  // Type for comparison item
  interface ComparisonItem {
    keyword: string;
    exec1_rank: number | null;
    exec2_rank: number | null;
    change: number | null;
    changePercent: number | null;
  }
  
  // Build comparison data
  const comparisonMap = new Map<string, ComparisonItem>();
  
  // Process execution 1 keywords
  for (const keywordResult of exec1.keyword_results || []) {
    comparisonMap.set(keywordResult.keyword, {
      keyword: keywordResult.keyword,
      exec1_rank: keywordResult.avg_rank,
      exec2_rank: null,
      change: null,
      changePercent: null
    });
  }
  
  // Process execution 2 keywords and calculate changes
  for (const keywordResult of exec2.keyword_results || []) {
    const existing = comparisonMap.get(keywordResult.keyword);
    if (existing) {
      existing.exec2_rank = keywordResult.avg_rank;
      
      // Calculate change (positive = improved ranking)
      if (existing.exec1_rank !== null && keywordResult.avg_rank !== null) {
        existing.change = existing.exec1_rank - keywordResult.avg_rank;
        // Avoid division by zero - if rank was 0 (not found), use 100% improvement
        if (existing.exec1_rank === 0) {
          existing.changePercent = keywordResult.avg_rank === 0 ? 0 : 100;
        } else {
          existing.changePercent = (existing.change / existing.exec1_rank) * 100;
        }
      }
    } else {
      comparisonMap.set(keywordResult.keyword, {
        keyword: keywordResult.keyword,
        exec1_rank: null,
        exec2_rank: keywordResult.avg_rank,
        change: null,
        changePercent: null
      });
    }
  }
  
  const comparison = Array.from(comparisonMap.values());
  
  // Calculate summary statistics
  let improved = 0;
  let worsened = 0;
  let unchanged = 0;
  let totalChangePercent = 0;
  let changeCount = 0;
  
  for (const item of comparison) {
    if (item.change !== null) {
      if (item.change > 0) improved++;
      else if (item.change < 0) worsened++;
      else unchanged++;
      
      if (item.changePercent !== null) {
        totalChangePercent += item.changePercent;
        changeCount++;
      }
    }
  }
  
  return {
    execution1: exec1,
    execution2: exec2,
    comparison,
    summary: {
      totalKeywords: comparison.length,
      improved,
      worsened,
      unchanged,
      avgChangePercent: changeCount > 0 ? totalChangePercent / changeCount : null
    }
  };
}

// ===== BACKWARD COMPATIBILITY FUNCTIONS =====
// These maintain the original simple interface

/**
 * @deprecated Use listExecutions() for paginated results
 * Typed helper: list immutable executions for a scan (owner context).
 */
export async function getExecutions(scanUuid: string): Promise<ExecutionList> {
  const response = await listExecutions(scanUuid);
  return toSimpleExecutionList(response);
}

/**
 * @deprecated Use listPublicExecutions() for paginated results
 * Typed helper: list public executions by share token.
 */
export async function getPublicExecutions(token: string): Promise<ExecutionList> {
  const response = await listPublicExecutions(token);
  return toSimpleExecutionList(response);
}

/**
 * @deprecated Use getExecutionByDate() instead
 * Typed helper: fetch a single execution snapshot by its completed_at timestamp (ISO string).
 */
export async function getExecutionDetail(dateISO: string, scanUuid: string) {
  // Wrapper to maintain compatibility while fixing type issues
  return getExecutionByDate(scanUuid, dateISO);
}

/**
 * @deprecated Use getPublicExecutionByDate() instead
 * Typed helper: fetch a single public execution by its completed_at timestamp.
 */
export async function getPublicExecutionDetail(token: string, dateISO: string) {
  const detail = await getPublicExecutionByDate(token, dateISO);
  return detail;
}
