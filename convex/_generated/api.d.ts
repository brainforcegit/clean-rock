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
import type * as brandSentiment from "../brandSentiment.js";
import type * as cleanup from "../cleanup.js";
import type * as const_ from "../const.js";
import type * as crons from "../crons.js";
import type * as debugEngines from "../debugEngines.js";
import type * as http from "../http.js";
import type * as keywordEngineScans from "../keywordEngineScans.js";
import type * as keywordResearch from "../keywordResearch.js";
import type * as listUsers from "../listUsers.js";
import type * as projectScanRuns from "../projectScanRuns.js";
import type * as projectScans from "../projectScans.js";
import type * as projects from "../projects.js";
import type * as redditAutomations_constants from "../redditAutomations/constants.js";
import type * as redditAutomations_dataForSeo from "../redditAutomations/dataForSeo.js";
import type * as redditAutomations_discovery from "../redditAutomations/discovery.js";
import type * as redditAutomations_env from "../redditAutomations/env.js";
import type * as redditAutomations_logs from "../redditAutomations/logs.js";
import type * as redditAutomations_matchUtils from "../redditAutomations/matchUtils.js";
import type * as redditAutomations_metadata from "../redditAutomations/metadata.js";
import type * as redditAutomations_openRouter from "../redditAutomations/openRouter.js";
import type * as redditAutomations_redditClient from "../redditAutomations/redditClient.js";
import type * as redditAutomations_reply from "../redditAutomations/reply.js";
import type * as redditAutomations_serpPipeline from "../redditAutomations/serpPipeline.js";
import type * as redditAutomations_utils from "../redditAutomations/utils.js";
import type * as redditAutomations_validators from "../redditAutomations/validators.js";
import type * as redditAutomations from "../redditAutomations.js";
import type * as resetSpecificUser from "../resetSpecificUser.js";
import type * as resetUser from "../resetUser.js";
import type * as userApi from "../userApi.js";
import type * as users from "../users.js";
import type * as utils_dfs from "../utils/dfs.js";
import type * as utils_logger from "../utils/logger.js";
import type * as utils_misc from "../utils/misc.js";
import type * as utils_openrouter from "../utils/openrouter.js";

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
  brandSentiment: typeof brandSentiment;
  cleanup: typeof cleanup;
  const: typeof const_;
  crons: typeof crons;
  debugEngines: typeof debugEngines;
  http: typeof http;
  keywordEngineScans: typeof keywordEngineScans;
  keywordResearch: typeof keywordResearch;
  listUsers: typeof listUsers;
  projectScanRuns: typeof projectScanRuns;
  projectScans: typeof projectScans;
  projects: typeof projects;
  "redditAutomations/constants": typeof redditAutomations_constants;
  "redditAutomations/dataForSeo": typeof redditAutomations_dataForSeo;
  "redditAutomations/discovery": typeof redditAutomations_discovery;
  "redditAutomations/env": typeof redditAutomations_env;
  "redditAutomations/logs": typeof redditAutomations_logs;
  "redditAutomations/matchUtils": typeof redditAutomations_matchUtils;
  "redditAutomations/metadata": typeof redditAutomations_metadata;
  "redditAutomations/openRouter": typeof redditAutomations_openRouter;
  "redditAutomations/redditClient": typeof redditAutomations_redditClient;
  "redditAutomations/reply": typeof redditAutomations_reply;
  "redditAutomations/serpPipeline": typeof redditAutomations_serpPipeline;
  "redditAutomations/utils": typeof redditAutomations_utils;
  "redditAutomations/validators": typeof redditAutomations_validators;
  redditAutomations: typeof redditAutomations;
  resetSpecificUser: typeof resetSpecificUser;
  resetUser: typeof resetUser;
  userApi: typeof userApi;
  users: typeof users;
  "utils/dfs": typeof utils_dfs;
  "utils/logger": typeof utils_logger;
  "utils/misc": typeof utils_misc;
  "utils/openrouter": typeof utils_openrouter;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
