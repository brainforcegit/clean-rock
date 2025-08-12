/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Serializer for location data including resource name.
 */
export type GMBLocationWithResource = {
    resource_name: string;
    location_id: string;
    title: string;
    address: string;
    phone: string;
    business_description?: string;
    keywords?: string;
    is_enabled: boolean;
    weekly_posts_enabled: boolean;
    custom_post_prompt?: string;
};

