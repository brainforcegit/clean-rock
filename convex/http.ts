import { httpRouter } from "convex/server";
import { updateUserSubscription, getUserInfo } from "./userApi";
import { getApiDocs, getSwaggerUI } from "./apiDocs";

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

export default http;
