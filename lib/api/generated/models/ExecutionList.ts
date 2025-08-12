/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Serializer for listing scan executions
 */
export type ExecutionList = {
    readonly id: number;
    readonly scan: number;
    readonly scan_uuid: string;
    readonly executed_at: string;
    readonly keywords: any;
    readonly pin_count: number;
    readonly avg_rank: number | null;
    readonly total_results: number;
    readonly found_results: number;
    readonly created_at: string;
    readonly business_name: string;
    readonly business_url: string;
    readonly business_uuid: string;
    readonly business_address: string;
};

