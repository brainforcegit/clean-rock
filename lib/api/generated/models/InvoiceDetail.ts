/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { InvoiceLineItem } from './InvoiceLineItem';
/**
 * Detailed invoice serializer with line items.
 */
export type InvoiceDetail = {
    id: string;
    number: string | null;
    /**
     * Unix timestamp
     */
    date: number;
    /**
     * Unix timestamp
     */
    due_date: number | null;
    /**
     * Amount in cents
     */
    amount_paid: number;
    /**
     * Amount in cents
     */
    amount_due: number;
    currency: string;
    status: string;
    pdf_url: string | null;
    hosted_url: string | null;
    description?: string | null;
    /**
     * Unix timestamp
     */
    period_start?: number | null;
    /**
     * Unix timestamp
     */
    period_end?: number | null;
    line_items: Array<InvoiceLineItem>;
};

