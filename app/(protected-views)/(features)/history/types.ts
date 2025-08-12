// Types for smart groups functionality

export interface SmartGroup {
  group_id: string;
  primary_business_name: string;
  scan_count: number;
  latest_scan_date: string;
  business_names: string[];
  keywords: string[];
  avg_rank: number | null;
  scan_ids: string[];
}

export interface SmartGroupsResponse {
  groups: SmartGroup[];
  total_groups: number;
}