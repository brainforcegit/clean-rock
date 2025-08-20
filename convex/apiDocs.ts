import { httpAction } from "./_generated/server";

/**
 * HTTP Action to serve OpenAPI/Swagger documentation
 * GET /api/docs
 */
export const getApiDocs = httpAction(async () => {
  const openApiSpec = {
    openapi: "3.0.0",
    info: {
      title: "LLM Tracker User API",
      version: "1.0.0",
      description: `API endpoints for managing user subscriptions, credits, and retrieving user information.

## Setup Requirements

For HTTP actions to work, ensure your Convex project has:

1. **HTTP Router Setup** (convex/http.ts):
\`\`\`typescript
import { httpRouter } from "convex/server";
import { updateUserSubscription, getUserInfo } from "./userApi";

const http = httpRouter();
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
export default http;
\`\`\`

2. **Deploy Functions**: Run \`npx convex dev\` to enable HTTP actions

## Troubleshooting

**"This Convex deployment does not have HTTP actions enabled"**
- Ensure convex/http.ts exists with proper routing
- Run npx convex dev to deploy  
- Check for TypeScript errors preventing deployment`,
      contact: {
        name: "API Support",
        url: "https://trackings.ai"
      }
    },
    servers: [
      {
        url: "https://small-salmon-942.convex.site",
        description: "Production server"
      }
    ],
    paths: {
      "/api/user/update-subscription": {
        post: {
          summary: "Update user subscription",
          description: "Updates user subscription details including credits, tier, interval, and status",
          tags: ["User Management"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["djangoUserId"],
                  properties: {
                    djangoUserId: {
                      type: "string",
                      description: "The Django user ID from your auth system",
                      example: "user_123456"
                    },
                    currentCycleCreditsAvailable: {
                      type: "number",
                      minimum: 0,
                      description: "Number of credits available (must be >= 0)",
                      example: 5500
                    },
                    subscriptionTier: {
                      type: "string",
                      enum: ["free", "pro", "enterprise"],
                      description: "User's subscription tier",
                      example: "pro"
                    },
                    subscriptionInterval: {
                      type: "string",
                      enum: ["monthly", "annual"],
                      description: "Billing interval",
                      example: "monthly"
                    },
                    subscriptionStatus: {
                      type: "string",
                      enum: ["active", "cancelled", "expired"],
                      description: "Subscription status",
                      example: "active"
                    }
                  }
                },
                examples: {
                  fullUpdate: {
                    summary: "Full subscription update (tested)",
                    value: {
                      djangoUserId: "test_user_123",
                      currentCycleCreditsAvailable: 5500,
                      subscriptionTier: "pro",
                      subscriptionInterval: "monthly",
                      subscriptionStatus: "active"
                    }
                  },
                  creditsOnly: {
                    summary: "Update credits only (tested)",
                    value: {
                      djangoUserId: "test_user_123",
                      currentCycleCreditsAvailable: 2000
                    }
                  }
                }
              }
            }
          },
          responses: {
            "200": {
              description: "User subscription updated successfully",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", example: true },
                      message: { type: "string", example: "User subscription updated successfully" },
                      user: {
                        $ref: "#/components/schemas/User"
                      }
                    }
                  }
                }
              }
            },
            "400": {
              description: "Bad Request - Invalid input",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                  examples: {
                    invalidInput: {
                      summary: "Invalid input format",
                      value: {
                        success: false,
                        error: "Invalid input format",
                        details: "Credits cannot be negative"
                      }
                    }
                  }
                }
              }
            },
            "404": {
              description: "User not found",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                  example: {
                    success: false,
                    error: "User not found"
                  }
                }
              }
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" }
                }
              }
            }
          }
        }
      },
      "/api/user/info": {
        get: {
          summary: "Get user information",
          description: "Retrieves complete user profile including subscription details and credit usage",
          tags: ["User Management"],
          parameters: [
            {
              name: "djangoUserId",
              in: "query",
              required: true,
              schema: {
                type: "string"
              },
              description: "The Django user ID from your auth system",
              example: "test_user_123"
            }
          ],
          responses: {
            "200": {
              description: "User information retrieved successfully",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", example: true },
                      user: { $ref: "#/components/schemas/User" }
                    }
                  }
                }
              }
            },
            "400": {
              description: "Bad Request - Missing or invalid parameters",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                  example: {
                    success: false,
                    error: "djangoUserId query parameter is required"
                  }
                }
              }
            },
            "404": {
              description: "User not found",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" },
                  example: {
                    success: false,
                    error: "User not found"
                  }
                }
              }
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Error" }
                }
              }
            }
          }
        }
      }
    },
    components: {
      schemas: {
        User: {
          type: "object",
          properties: {
            djangoUserId: {
              type: "string",
              description: "The Django user ID",
              example: "user_123456"
            },
            email: {
              type: "string",
              format: "email",
              description: "User's email address",
              example: "user@example.com"
            },
            currentCycleCreditsAvailable: {
              type: "number",
              description: "Remaining credits for current billing period",
              example: 1000
            },
            currentCycleCreditsConsumed: {
              type: "number",
              description: "Credits used this billing period",
              example: 250
            },
            lifetimeCreditsUsed: {
              type: "number",
              nullable: true,
              description: "Total credits used across all time",
              example: 2750
            },
            subscriptionTier: {
              type: "string",
              enum: ["free", "pro", "enterprise"],
              nullable: true,
              description: "User's subscription tier",
              example: "pro"
            },
            subscriptionInterval: {
              type: "string",
              enum: ["monthly", "annual"],
              nullable: true,
              description: "Billing interval",
              example: "monthly"
            },
            subscriptionStatus: {
              type: "string",
              enum: ["active", "cancelled", "expired"],
              nullable: true,
              description: "Subscription status",
              example: "active"
            },
            createdAt: {
              type: "number",
              description: "Account creation timestamp",
              example: 1640995200000
            },
            updatedAt: {
              type: "number",
              description: "Last modification timestamp",
              example: 1640995200000
            }
          },
          required: ["djangoUserId", "email", "currentCycleCreditsAvailable", "currentCycleCreditsConsumed", "createdAt", "updatedAt"]
        },
        Error: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: false
            },
            error: {
              type: "string",
              description: "Main error message",
              example: "User not found"
            },
            details: {
              type: "string",
              description: "Additional error details (optional)",
              example: "djangoUserId must be a valid non-empty string"
            }
          },
          required: ["success", "error"]
        }
      }
    },
    tags: [
      {
        name: "User Management",
        description: "Operations for managing user subscriptions and retrieving user information"
      }
    ]
  };

  return new Response(JSON.stringify(openApiSpec, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET",
      "Access-Control-Allow-Headers": "Content-Type"
    },
  });
});

/**
 * HTTP Action to serve Swagger UI for API documentation
 * GET /api/docs/ui
 */
export const getSwaggerUI = httpAction(async () => {
  const swaggerHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>LLM Tracker API Documentation</title>
    <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui.css" />
    <style>
        html {
            box-sizing: border-box;
            overflow: -moz-scrollbars-vertical;
            overflow-y: scroll;
        }
        *, *:before, *:after {
            box-sizing: inherit;
        }
        body {
            margin:0;
            background: #fafafa;
        }
    </style>
</head>
<body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-bundle.js"></script>
    <script src="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-standalone-preset.js"></script>
    <script>
        window.onload = function() {
            const ui = SwaggerUIBundle({
                url: '/api/docs',
                dom_id: '#swagger-ui',
                deepLinking: true,
                presets: [
                    SwaggerUIBundle.presets.apis,
                    SwaggerUIStandalonePreset
                ],
                plugins: [
                    SwaggerUIBundle.plugins.DownloadUrl
                ],
                layout: "StandaloneLayout",
                tryItOutEnabled: true,
                supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
                onComplete: function() {
                    console.log("Swagger UI loaded successfully");
                }
            });
        };
    </script>
</body>
</html>`;

  return new Response(swaggerHTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html",
      "Access-Control-Allow-Origin": "*",
    },
  });
});