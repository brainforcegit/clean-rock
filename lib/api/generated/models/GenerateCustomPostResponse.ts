/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
/**
 * Serializer for custom post generation response.
 */
export type GenerateCustomPostResponse = {
    success: boolean;
    /**
     * Generated post content
     */
    content: string;
    /**
     * Number of previews used today
     */
    preview_count: number;
    /**
     * Daily preview limit
     */
    daily_limit: number;
    /**
     * Remaining previews for today
     */
    remaining_previews: number;
};

