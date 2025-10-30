import { httpRouter } from "convex/server";
import { updateUserSubscription, getUserInfo } from "./userApi";
import { getApiDocs, getSwaggerUI } from "./apiDocs";
import { sendComment, checkStatus, upvoteSubmit, upvoteStatus } from "./emulator/buyUpvotesEmulator";
import {
  handleStripeWebhook,
  createCheckoutSession,
  listInvoices,
  createCustomerPortalSession
} from "./stripe";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

// CORS headers helper
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// User management endpoints
http.route({
  path: "/api/user/update-subscription",
  method: "POST",
  handler: updateUserSubscription,
});

http.route({
  path: "/api/user/info",
  method: "GET",
  handler: getUserInfo,
});

// Stripe webhook endpoint
http.route({
  path: "/stripe/webhook",
  method: "POST",
  handler: handleStripeWebhook,
});

// Stripe checkout session creation
http.route({
  path: "/stripe/createCheckoutSession",
  method: "POST",
  handler: createCheckoutSession,
});

// OPTIONS handler for CORS preflight (checkout session)
http.route({
  path: "/stripe/createCheckoutSession",
  method: "OPTIONS",
  handler: httpAction(async () => {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }),
});

// Stripe list invoices endpoint
http.route({
  path: "/stripe/listInvoices",
  method: "GET",
  handler: listInvoices,
});

// OPTIONS handler for CORS preflight (list invoices)
http.route({
  path: "/stripe/listInvoices",
  method: "OPTIONS",
  handler: httpAction(async () => {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }),
});

// Stripe customer portal session creation
http.route({
  path: "/stripe/createCustomerPortalSession",
  method: "POST",
  handler: createCustomerPortalSession,
});

// OPTIONS handler for CORS preflight (customer portal)
http.route({
  path: "/stripe/createCustomerPortalSession",
  method: "OPTIONS",
  handler: httpAction(async () => {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }),
});

// Stripe pricing/plans endpoint
http.route({
  path: "/stripe/plans",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return new Response(
        JSON.stringify({ error: "Missing email" }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            ...corsHeaders,
          }
        }
      );
    }

    try {
      const plans = await ctx.runAction(api.stripeBilling.getAvailablePlans, { email });
      return new Response(
        JSON.stringify(plans),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            ...corsHeaders,
          }
        }
      );
    } catch (error) {
      return new Response(
        JSON.stringify({
          error: "Failed to fetch plans",
          details: error instanceof Error ? error.message : String(error),
        }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            ...corsHeaders,
          }
        }
      );
    }
  }),
});

// OPTIONS handler for CORS preflight
http.route({
  path: "/stripe/plans",
  method: "OPTIONS",
  handler: httpAction(async () => {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }),
});

// API documentation endpoints
http.route({
  path: "/api/docs",
  method: "GET", 
  handler: getApiDocs,
});

http.route({
  path: "/api/docs/ui",
  method: "GET",
  handler: getSwaggerUI,
});

// BuyUpvotes emulator routes for testing
http.route({
  path: "/emulator/send-comment",
  method: "POST",
  handler: sendComment,
});

http.route({
  path: "/emulator/check-status",
  method: "POST",
  handler: checkStatus,
});

http.route({
  path: "/emulator/upvote-submit",
  method: "POST",
  handler: upvoteSubmit,
});

http.route({
  path: "/emulator/upvote-status",
  method: "POST",
  handler: upvoteStatus,
});

export default http;
