/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Business } from './Business';
/**
 * Detailed serializer for individual scan execution
 */
export type ExecutionDetail = {
    readonly id: number;
    readonly scan: number;
    readonly scan_uuid: string;
    readonly scan_type: string;
    readonly scan_frequency: string;
    readonly executed_at: string;
    readonly keywords: any;
    readonly pin_count: number;
    readonly avg_rank: number | null;
    readonly total_results: number;
    readonly found_results: number;
    readonly results_snapshot: any;
    readonly keyword_results: string;
    readonly created_at: string;
    readonly business: Business;
};

