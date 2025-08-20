/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as apiDocs from "../apiDocs.js";
import type * as const_ from "../const.js";
import type * as crons from "../crons.js";
import type * as debugEngines from "../debugEngines.js";
import type * as http from "../http.js";
import type * as keywordEngineScans from "../keywordEngineScans.js";
import type * as projectScanRuns from "../projectScanRuns.js";
import type * as projectScans from "../projectScans.js";
import type * as projects from "../projects.js";
import type * as userApi from "../userApi.js";
import type * as users from "../users.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  apiDocs: typeof apiDocs;
  const: typeof const_;
  crons: typeof crons;
  debugEngines: typeof debugEngines;
  http: typeof http;
  keywordEngineScans: typeof keywordEngineScans;
  projectScanRuns: typeof projectScanRuns;
  projectScans: typeof projectScans;
  projects: typeof projects;
  userApi: typeof userApi;
  users: typeof users;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
