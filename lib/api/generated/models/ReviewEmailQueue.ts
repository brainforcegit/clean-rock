/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReviewEmailQueueStatusEnum } from './ReviewEmailQueueStatusEnum';
export type ReviewEmailQueue = {
    readonly id: string;
    campaign: string;
    customer_optin: string;
    email: string;
    readonly status: ReviewEmailQueueStatusEnum;
    readonly error_message: string;
    readonly sent_at: string | null;
    readonly created_at: string;
};

