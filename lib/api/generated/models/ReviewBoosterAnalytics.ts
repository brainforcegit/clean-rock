/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { EventTypeEnum } from './EventTypeEnum';
export type ReviewBoosterAnalytics = {
    readonly id: string;
    campaign: string;
    readonly event_type: EventTypeEnum;
    customer_email?: string | null;
    ip_address?: string | null;
    user_agent?: string | null;
    referrer?: string | null;
    metadata?: any;
    readonly created_at: string;
};

