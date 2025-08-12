/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Invoice } from './Invoice';
/**
 * Response serializer for invoice list endpoint.
 */
export type InvoiceListResponse = {
    invoices: Array<Invoice>;
    has_more: boolean;
    total: number;
    next_cursor?: string | null;
};

