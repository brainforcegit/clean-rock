import { httpRouter } from "convex/server";
import { updateUserSubscription, getUserInfo } from "./userApi";
import { getApiDocs, getSwaggerUI } from "./apiDocs";
import { sendComment, checkStatus, upvoteSubmit, upvoteStatus } from "./emulator/buyUpvotesEmulator";

const http = httpRouter();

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
