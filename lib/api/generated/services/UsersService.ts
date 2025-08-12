/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { TokenRefresh } from '../models/TokenRefresh';
import type { TokenRefreshRequest } from '../models/TokenRefreshRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class UsersService {
    /**
     * Handle the Google OAuth callback
     * @returns any No response body
     * @throws ApiError
     */
    public static usersAuthGoogleCallbackRetrieve(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/users/auth/google/callback/',
        });
    }
    /**
     * Start impersonating a user. Only available to specific allowed users.
     *
     * Request body:
     * {
         * "user_id": 123,  // OR
         * "email": "user@example.com"
         * }
         * @returns any No response body
         * @throws ApiError
         */
        public static usersAuthImpersonateCreate(): CancelablePromise<any> {
            return __request(OpenAPI, {
                method: 'POST',
                url: '/users/auth/impersonate/',
            });
        }
        /**
         * Check current impersonation status.
         * @returns any No response body
         * @throws ApiError
         */
        public static usersAuthImpersonationStatusRetrieve(): CancelablePromise<any> {
            return __request(OpenAPI, {
                method: 'GET',
                url: '/users/auth/impersonation-status/',
            });
        }
        /**
         * Stop impersonating and return to original user.
         * @returns any No response body
         * @throws ApiError
         */
        public static usersAuthReleaseImpersonateCreate(): CancelablePromise<any> {
            return __request(OpenAPI, {
                method: 'POST',
                url: '/users/auth/release-impersonate/',
            });
        }
        /**
         * Takes a refresh type JSON web token and returns an access type JSON web
         * token if the refresh token is valid.
         * @param requestBody
         * @returns TokenRefresh
         * @throws ApiError
         */
        public static usersTokenRefreshCreate(
            requestBody: TokenRefreshRequest,
        ): CancelablePromise<TokenRefresh> {
            return __request(OpenAPI, {
                method: 'POST',
                url: '/users/token/refresh/',
                body: requestBody,
                mediaType: 'application/json',
            });
        }
    }
