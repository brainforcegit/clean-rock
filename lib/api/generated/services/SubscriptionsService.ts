/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CurrentSubscriptionResponse } from '../models/CurrentSubscriptionResponse';
import type { InvoiceDetail } from '../models/InvoiceDetail';
import type { InvoiceListResponse } from '../models/InvoiceListResponse';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class SubscriptionsService {
    /**
     * Return the authenticated user's current subscription plan for RankTracker, Citations, and LocalLeads products as well as checkout URLs for every other active price in the same Stripe products.
     * @returns CurrentSubscriptionResponse
     * @throws ApiError
     */
    public static currentSubscription(): CancelablePromise<CurrentSubscriptionResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v1/subscriptions/current/',
        });
    }
    /**
     * Get current V2 subscription status and details
     * @returns any No response body
     * @throws ApiError
     */
    public static v2SubscriptionStatus(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/v2/subscriptions/status/',
        });
    }
    /**
     * @returns any No response body
     * @throws ApiError
     */
    public static activeProductsList(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/subscriptions/api/active-products/',
        });
    }
    /**
     * Retrieve a 20% off promotion code that is available to the authenticated user **every other week starting with the week they signed up**.  If an active promotion code already exists in the current window it is returned instead of creating a new one.  Optional `product_ids` query-string parameter can be provided (comma-separated list of Stripe product IDs) to limit the coupon to specific products.
     * @returns any No response body
     * @throws ApiError
     */
    public static biweeklyCoupon(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/subscriptions/api/biweekly-coupon/',
        });
    }
    /**
     * List all invoices for the authenticated user.
     * @returns InvoiceListResponse
     * @throws ApiError
     */
    public static listInvoices(): CancelablePromise<InvoiceListResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/subscriptions/api/invoices/',
        });
    }
    /**
     * Get details for a specific invoice.
     * @param invoiceId
     * @returns InvoiceDetail
     * @throws ApiError
     */
    public static getInvoice(
        invoiceId: string,
    ): CancelablePromise<InvoiceDetail> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/subscriptions/api/invoices/{invoiceId}/',
            path: {
                'invoiceId': invoiceId,
            },
        });
    }
    /**
     * Download a specific invoice PDF.
     * @param invoiceId
     * @returns any
     * @throws ApiError
     */
    public static downloadInvoice(
        invoiceId: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/subscriptions/api/invoices/{invoiceId}/download/',
            path: {
                'invoiceId': invoiceId,
            },
        });
    }
    /**
     * Download all invoices as a ZIP file.
     * @returns any
     * @throws ApiError
     */
    public static bulkDownloadInvoices(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/subscriptions/api/invoices/download-all/',
        });
    }
    /**
     * Create a Stripe session URL on-demand for a specific price. If the user already has an active subscription for the same product, a Customer Portal update flow is created; otherwise a Checkout Session is created. Accepts either 'price_id' or 'priceId' in the POST body.
     * @returns any No response body
     * @throws ApiError
     */
    public static createPlanSession(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/subscriptions/stripe/api/create-plan-session/',
        });
    }
    /**
     * @returns any No response body
     * @throws ApiError
     */
    public static createPortalSession(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/subscriptions/stripe/api/create-portal-session/',
        });
    }
}
