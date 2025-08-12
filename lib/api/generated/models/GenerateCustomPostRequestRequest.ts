/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Serializer for generating custom GBP posts.
 */
export type GenerateCustomPostRequestRequest = {
    /**
     * Custom prompt for AI-generated posts
     */
    custom_prompt: string;
    /**
     * Type of business (optional, will use location info if available)
     */
    business_type?: string;
    /**
     * Optional keywords to include (comma-separated)
     */
    keywords?: string;
};

