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
import type * as aiAnalytics from "../aiAnalytics.js";
import type * as apiDocs from "../apiDocs.js";
import type * as autopilot from "../autopilot.js";
import type * as brandSentiment from "../brandSentiment.js";
import type * as buyUpvotesIntegration from "../buyUpvotesIntegration.js";
import type * as cleanup from "../cleanup.js";
import type * as commentMonitoring from "../commentMonitoring.js";
import type * as commentStatus from "../commentStatus.js";
import type * as const_ from "../const.js";
import type * as creditLedger from "../creditLedger.js";
import type * as crons from "../crons.js";
import type * as crowdReplyIntegration from "../crowdReplyIntegration.js";
import type * as crowdReplyPostStatus from "../crowdReplyPostStatus.js";
import type * as debug from "../debug.js";
import type * as debugEngines from "../debugEngines.js";
import type * as diagnostics from "../diagnostics.js";
import type * as diyPostsRedditData from "../diyPostsRedditData.js";
import type * as diyRedditThreads from "../diyRedditThreads.js";
import type * as emulator_buyUpvotesEmulator from "../emulator/buyUpvotesEmulator.js";
import type * as http from "../http.js";
import type * as keywordEngineScans from "../keywordEngineScans.js";
import type * as keywordResearch from "../keywordResearch.js";
import type * as listUsers from "../listUsers.js";
import type * as migrations from "../migrations.js";
import type * as onboardingAgent from "../onboardingAgent.js";
import type * as onboardingAgentLogs from "../onboardingAgentLogs.js";
import type * as projectScanRuns from "../projectScanRuns.js";
import type * as projectScans from "../projectScans.js";
import type * as projects from "../projects.js";
import type * as realtimeRedditMonitors from "../realtimeRedditMonitors.js";
import type * as realtimeRedditPolling from "../realtimeRedditPolling.js";
import type * as reddit_historicalSearch from "../reddit/historicalSearch.js";
import type * as reddit_redditDiscoveryOrchestrator from "../reddit/redditDiscoveryOrchestrator.js";
import type * as reddit_redditHydrator from "../reddit/redditHydrator.js";
import type * as reddit_serpProcessor from "../reddit/serpProcessor.js";
import type * as reddit_testKeywordExpansion from "../reddit/testKeywordExpansion.js";
import type * as reddit_threadAccessGuards from "../reddit/threadAccessGuards.js";
import type * as reddit_trafficEstimator from "../reddit/trafficEstimator.js";
import type * as redditAutomations from "../redditAutomations.js";
import type * as resetSpecificUser from "../resetSpecificUser.js";
import type * as resetUser from "../resetUser.js";
import type * as serverTime from "../serverTime.js";
import type * as stripe from "../stripe.js";
import type * as stripeBilling from "../stripeBilling.js";
import type * as stripeBillingDb from "../stripeBillingDb.js";
import type * as stripeConfig from "../stripeConfig.js";
import type * as stripeDebug from "../stripeDebug.js";
import type * as testHelpers from "../testHelpers.js";
import type * as upvoteOrders from "../upvoteOrders.js";
import type * as upvoteStatus from "../upvoteStatus.js";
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
  aiAnalytics: typeof aiAnalytics;
  apiDocs: typeof apiDocs;
  autopilot: typeof autopilot;
  brandSentiment: typeof brandSentiment;
  buyUpvotesIntegration: typeof buyUpvotesIntegration;
  cleanup: typeof cleanup;
  commentMonitoring: typeof commentMonitoring;
  commentStatus: typeof commentStatus;
  const: typeof const_;
  creditLedger: typeof creditLedger;
  crons: typeof crons;
  crowdReplyIntegration: typeof crowdReplyIntegration;
  crowdReplyPostStatus: typeof crowdReplyPostStatus;
  debug: typeof debug;
  debugEngines: typeof debugEngines;
  diagnostics: typeof diagnostics;
  diyPostsRedditData: typeof diyPostsRedditData;
  diyRedditThreads: typeof diyRedditThreads;
  "emulator/buyUpvotesEmulator": typeof emulator_buyUpvotesEmulator;
  http: typeof http;
  keywordEngineScans: typeof keywordEngineScans;
  keywordResearch: typeof keywordResearch;
  listUsers: typeof listUsers;
  migrations: typeof migrations;
  onboardingAgent: typeof onboardingAgent;
  onboardingAgentLogs: typeof onboardingAgentLogs;
  projectScanRuns: typeof projectScanRuns;
  projectScans: typeof projectScans;
  projects: typeof projects;
  realtimeRedditMonitors: typeof realtimeRedditMonitors;
  realtimeRedditPolling: typeof realtimeRedditPolling;
  "reddit/historicalSearch": typeof reddit_historicalSearch;
  "reddit/redditDiscoveryOrchestrator": typeof reddit_redditDiscoveryOrchestrator;
  "reddit/redditHydrator": typeof reddit_redditHydrator;
  "reddit/serpProcessor": typeof reddit_serpProcessor;
  "reddit/testKeywordExpansion": typeof reddit_testKeywordExpansion;
  "reddit/threadAccessGuards": typeof reddit_threadAccessGuards;
  "reddit/trafficEstimator": typeof reddit_trafficEstimator;
  redditAutomations: typeof redditAutomations;
  resetSpecificUser: typeof resetSpecificUser;
  resetUser: typeof resetUser;
  serverTime: typeof serverTime;
  stripe: typeof stripe;
  stripeBilling: typeof stripeBilling;
  stripeBillingDb: typeof stripeBillingDb;
  stripeConfig: typeof stripeConfig;
  stripeDebug: typeof stripeDebug;
  testHelpers: typeof testHelpers;
  upvoteOrders: typeof upvoteOrders;
  upvoteStatus: typeof upvoteStatus;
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
