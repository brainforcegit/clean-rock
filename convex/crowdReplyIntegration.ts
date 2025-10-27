import { v } from "convex/values";
import { action, internalMutation, internalQuery, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";

const normalizeSubredditName = (value: string): string => {
  let input = value.trim();

  if (!input) {
    return "";
  }

  input = input
    .replace(/^https?:\/\/(www\.)?reddit\.com\//i, "")
    .replace(/^\/+/, "");

  if (input.toLowerCase().startsWith("r/")) {
    input = input.slice(2);
  }

  const [subreddit] = input.split(/[/?#]/);
  return subreddit || "";
};

type CrowdReplyProjectSummary = {
  _id: string;
  name: string;
};

type CrowdReplyTaskResponse = {
  status?: string;
  newTask?: { _id?: string; id?: string };
  _id?: string;
  id?: string;
  taskSubmission?: Array<{ submissionUrl?: string }>;
  latestPostDetails?: { permalink?: string };
  publishedAt?: string;
  [key: string]: unknown;
};

type CrowdReplyPostTaskRequest = {
  taskData: {
    taskType: "post";
    type: "RedditPostTask";
    platform: "reddit";
    project: string;
    content: string;
    subredditUrl: string;
    postTitle: string;
    flair?: string;
  };
  scheduleAt?: string;
};

const fetchTrackingsProject = async (apiKey: string): Promise<CrowdReplyProjectSummary> => {
  const projectsResponse = await fetch("https://crowdreply.io/api/projects", {
    method: "GET",
    headers: {
      "x-api-key": apiKey,
    },
  });

  if (!projectsResponse.ok) {
    const errorText = await projectsResponse.text();
    throw new Error(`Failed to fetch CrowdReply projects (${projectsResponse.status}): ${errorText}`);
  }

  const rawProjects = await projectsResponse.json();

  if (!Array.isArray(rawProjects) || rawProjects.length === 0) {
    throw new Error(
      "No CrowdReply projects available. Please create 'trackings.ai orders' project in CrowdReply dashboard first."
    );
  }

  const projects = rawProjects as CrowdReplyProjectSummary[];
  const trackingsProject = projects.find((project) => project.name === "trackings.ai orders");

  if (!trackingsProject) {
    throw new Error(
      "Project 'trackings.ai orders' not found. Available projects: " + projects.map((p) => p.name).join(", ")
    );
  }

  return trackingsProject;
};

const parseCrowdReplyTaskResponse = async (response: Response): Promise<CrowdReplyTaskResponse> => {
  const responseText = await response.text();

  try {
    return JSON.parse(responseText) as CrowdReplyTaskResponse;
  } catch {
    throw new Error(`CrowdReply API returned invalid JSON (status: ${response.status})`);
  }
};

// Submit comment to CrowdReply service
export const submitCommentToCrowdReply = action({
  args: {
    threadId: v.optional(v.id("redditThreads")),
    postId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    historicalPostId: v.optional(v.id("historicalRedditPosts")),
    userId: v.id("users"),
    redditUrl: v.string(),
    commentContent: v.string(),
    dataType: v.union(v.literal("serp"), v.literal("realtime"), v.literal("diy"), v.literal("historical")),
    shouldAssignOP: v.optional(v.boolean()), // For DIY posts created via CrowdReply - assigns task to OP account
  },
  handler: async (ctx, args) => {
    // Validate that one of threadId, postId, diyThreadId, or historicalPostId is provided
    if (!args.threadId && !args.postId && !args.diyThreadId && !args.historicalPostId) {
      throw new Error("Either threadId, postId, diyThreadId, or historicalPostId must be provided");
    }

    // Validate ownership via internal queries
    if (args.dataType === "serp" && args.threadId) {
      const isAuthorized = await ctx.runQuery(internal.crowdReplyIntegration.validateSerpThreadAccess, {
        threadId: args.threadId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("Thread not found or you don't have permission to access it.");
      }
    } else if (args.dataType === "realtime" && args.postId) {
      const isAuthorized = await ctx.runQuery(internal.crowdReplyIntegration.validateRealtimePostAccess, {
        postId: args.postId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("Post not found or you don't have permission to access it.");
      }
    } else if (args.dataType === "diy" && args.diyThreadId) {
      const isAuthorized = await ctx.runQuery(internal.crowdReplyIntegration.validateDiyThreadAccess, {
        diyThreadId: args.diyThreadId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("DIY thread not found or you don't have permission to access it.");
      }
    } else if (args.dataType === "historical" && args.historicalPostId) {
      const isAuthorized = await ctx.runQuery(internal.crowdReplyIntegration.validateHistoricalPostAccess, {
        historicalPostId: args.historicalPostId,
        userId: args.userId,
      });
      if (!isAuthorized) {
        throw new Error("Historical post not found or you don't have permission to access it.");
      }
    }

    // Get user for credit checking
    const user = await ctx.runQuery(internal.crowdReplyIntegration.getUserById, { userId: args.userId });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Credit cost for CrowdReply comment submission
    const CREDITS_PER_COMMENT = 1500; // Premium service cost

    // Check if user has enough credits (but don't deduct yet)
    if (CREDITS_PER_COMMENT > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${CREDITS_PER_COMMENT}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    // Validate comment content
    if (!args.commentContent || args.commentContent.trim().length === 0) {
      throw new Error("Comment text is required and cannot be empty.");
    }

    // Make API call to CrowdReply
    try {
      const apiKey = process.env.CROWDREPLY_API_KEY;
      if (!apiKey) {
        throw new Error("CrowdReply API key not configured");
      }

      // First check balance to debug the 402 error
      try {
        const balanceResponse = await fetch("https://crowdreply.io/api/billing/balance", {
          method: "GET",
          headers: {
            "x-api-key": apiKey,
          },
        });

        if (balanceResponse.ok) {
          const balanceData = await balanceResponse.json();
          console.log("CrowdReply balance:", balanceData);
        } else {
          console.log("Balance check failed:", balanceResponse.status, await balanceResponse.text());
        }
      } catch (balanceError) {
        console.log("Balance check error:", balanceError);
      }

      // Get existing projects and find "trackings.ai orders"
      const trackingsProject = await fetchTrackingsProject(apiKey);
      const projectId = trackingsProject._id;

      // Create request body with only necessary fields
      const requestBody: any = {
        taskData: {
          taskType: "comment",
          type: "RedditCommentTask",
          platform: "reddit",
          project: projectId,
          content: args.commentContent,
          threadUrl: args.redditUrl,
        }
      };

      // Add shouldAssignOP if provided (for DIY posts created via CrowdReply)
      if (args.shouldAssignOP) {
        requestBody.shouldAssignOP = true;
      }

      console.log("Submitting to CrowdReply:", {
        url: "https://crowdreply.io/api/tasks",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey.substring(0, 8) + "...",
        },
        body: {
          taskData: {
            taskType: requestBody.taskData.taskType,
            type: requestBody.taskData.type,
            platform: requestBody.taskData.platform,
            project: requestBody.taskData.project,
            content: requestBody.taskData.content.substring(0, 100) + (requestBody.taskData.content.length > 100 ? "..." : ""),
            threadUrl: requestBody.taskData.threadUrl,
          }
        }
      });

      const response = await fetch("https://crowdreply.io/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      console.log("CrowdReply response status:", response.status);
      console.log("CrowdReply response content-type:", response.headers.get('content-type'));

      let responseData;
      try {
        const responseText = await response.text();
        console.log("CrowdReply raw response:", responseText);
        responseData = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Failed to parse CrowdReply response as JSON:", parseError);
        throw new Error(`CrowdReply API returned invalid JSON (status: ${response.status})`);
      }

      console.log("CrowdReply parsed response data:", responseData);

      if (!response.ok) {
        console.error("CrowdReply API error details:", {
          status: response.status,
          statusText: response.statusText,
          responseData,
          requestBody,
          projectId,
        });

        // Just throw the exact error message from the API
        throw new Error(`CrowdReply API error (${response.status}): ${JSON.stringify(responseData)}`);
      }

      // Extract task ID from response
      // CrowdReply returns the task inside a "newTask" object
      console.log("Extracting task ID from response. Full response:", JSON.stringify(responseData, null, 2));
      const taskId = responseData.newTask?._id || responseData.newTask?.id || responseData._id || responseData.id;
      console.log("Extracted taskId:", taskId);

      // Validate that we got a task ID back
      if (!taskId) {
        console.error("CrowdReply API response missing task ID. Full response:", JSON.stringify(responseData, null, 2));
        throw new Error(`CrowdReply API did not return a task ID. Response keys: ${Object.keys(responseData).join(", ")}`);
      }

      // Deduct credits after successful submission
      await ctx.runMutation(internal.crowdReplyIntegration.deductCredits, {
        userId: args.userId,
        creditsToDeduct: CREDITS_PER_COMMENT,
        threadId: args.threadId,
        postId: args.postId,
        diyThreadId: args.diyThreadId,
        operationType: "comment",
      });

      // Mark as replied and store task ID + service type based on data type
      if (args.dataType === "serp" && args.threadId) {
        await ctx.runMutation(internal.crowdReplyIntegration.markSerpThreadAsReplied, {
          threadId: args.threadId,
          userId: args.userId,
          orderId: taskId,
        });
      } else if (args.dataType === "realtime" && args.postId) {
        await ctx.runMutation(internal.crowdReplyIntegration.markRealtimePostAsReplied, {
          postId: args.postId,
          userId: args.userId,
          orderId: taskId,
        });
      } else if (args.dataType === "diy" && args.diyThreadId) {
        await ctx.runMutation(internal.crowdReplyIntegration.markDiyThreadAsReplied, {
          diyThreadId: args.diyThreadId,
          userId: args.userId,
          orderId: taskId,
        });
      } else if (args.dataType === "historical" && args.historicalPostId) {
        await ctx.runMutation(internal.crowdReplyIntegration.markHistoricalPostAsReplied, {
          historicalPostId: args.historicalPostId,
          userId: args.userId,
          orderId: taskId,
        });
      }

      return {
        success: true,
        message: "Comment task submitted successfully for premium publishing",
        taskId: taskId,
        creditsCharged: CREDITS_PER_COMMENT,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("CrowdReply API error:", error);
      throw new Error(`Failed to submit comment: ${errorMessage}`);
    }
  },
});

// Submit a brand new Reddit post via CrowdReply
export const submitPostToCrowdReply = action({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    subredditUrl: v.string(),
    postTitle: v.string(),
    content: v.string(),
    flair: v.optional(v.string()),
    scheduleAt: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{
    success: boolean;
    message: string;
    taskId: string;
    creditsCharged: number;
    recordId: Id<"crowdReplyPostTasks">;
  }> => {
    const subredditInput = args.subredditUrl.trim();
    const subredditName = normalizeSubredditName(subredditInput);
    const postTitle = args.postTitle.trim();
    const postContent = args.content.trim();
    const flair = args.flair?.trim();
    const scheduleAt = args.scheduleAt?.trim();

    if (!subredditName) {
      throw new Error("Subreddit name is required");
    }

    const subredditUrl = `https://www.reddit.com/r/${subredditName}/`;

    const CREDITS_PER_POST = 2000;
    const totalCreditsRequired = CREDITS_PER_POST;

    const user = await ctx.runQuery(internal.crowdReplyIntegration.getUserById, { userId: args.userId });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const project: Doc<"redditAutomationProjects"> | null = await ctx.runQuery(internal.crowdReplyIntegration.getProjectForUser, {
      projectId: args.projectId,
      userId: args.userId,
    });

    if (!project) {
      throw new Error("Project not found or unauthorized");
    }

    if (!postTitle) {
      throw new Error("Post title is required and cannot be empty.");
    }

    if (!postContent) {
      throw new Error("Post content is required and cannot be empty.");
    }

    let parsedSubredditUrl: URL;
    try {
      parsedSubredditUrl = new URL(subredditUrl);
    } catch {
      throw new Error("Invalid subreddit URL. Expected format: https://www.reddit.com/r/subreddit/");
    }

    if (!parsedSubredditUrl.hostname.endsWith("reddit.com")) {
      throw new Error("Subreddit URL must be on reddit.com");
    }

    if (totalCreditsRequired > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${totalCreditsRequired}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    const apiKey = process.env.CROWDREPLY_API_KEY;
    if (!apiKey) {
      throw new Error("CrowdReply API key not configured");
    }

    try {
      const trackingsProject = await fetchTrackingsProject(apiKey);
      const requestBody: CrowdReplyPostTaskRequest = {
        taskData: {
          taskType: "post",
          type: "RedditPostTask",
          platform: "reddit",
          project: trackingsProject._id,
          content: postContent,
          subredditUrl,
          postTitle,
        },
      };

      if (flair && flair.length > 0) {
        requestBody.taskData.flair = flair;
      }

      if (scheduleAt && scheduleAt.length > 0) {
        requestBody.scheduleAt = scheduleAt;
      }

      const response = await fetch("https://crowdreply.io/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      const responseData = await parseCrowdReplyTaskResponse(response);

      if (!response.ok) {
        throw new Error(`CrowdReply API error (${response.status}): ${JSON.stringify(responseData)}`);
      }

      const taskId =
        responseData.newTask?._id || responseData.newTask?.id || responseData._id || responseData.id;

      if (!taskId) {
        throw new Error(
          `CrowdReply API did not return a task ID. Response keys: ${Object.keys(responseData).join(", ")}`
        );
      }

      // Create post task first to get the ID
      const creationResult: { success: boolean; id: Id<"crowdReplyPostTasks"> } = await ctx.runMutation(
        internal.crowdReplyIntegration.createCrowdReplyPostTask,
        {
          userId: args.userId,
          projectId: args.projectId,
          projectName: project.name ?? undefined,
          taskId,
          subredditName,
          subredditUrl,
          postTitle,
          content: postContent,
          flair,
          scheduleAt,
          creditsCharged: totalCreditsRequired,
          crowdReplyTaskData: responseData,
        }
      );

      // Deduct credits after successful creation
      await ctx.runMutation(internal.crowdReplyIntegration.deductCredits, {
        userId: args.userId,
        creditsToDeduct: totalCreditsRequired,
        postTaskId: creationResult.id,
        operationType: "post",
      });

      return {
        success: true,
        message: "Post task submitted successfully for premium publishing",
        taskId,
        creditsCharged: totalCreditsRequired,
        recordId: creationResult.id,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("CrowdReply post submission error:", error);
      throw new Error(`Failed to submit post: ${errorMessage}`);
    }
  },
});

// Internal helper queries
export const getUserById = internalQuery({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

export const getProjectForUser = internalQuery({
  args: {
    projectId: v.id("redditAutomationProjects"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const project = await ctx.db.get(args.projectId);
    if (!project || project.userId !== args.userId) {
      return null;
    }

    return project;
  },
});

// Internal validation queries
export const validateSerpThreadAccess = internalQuery({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return false;

    const thread = await ctx.db.get(args.threadId);
    if (!thread) return false;

    return thread.userId === args.userId;
  },
});

export const validateRealtimePostAccess = internalQuery({
  args: {
    postId: v.id("realtimeRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return false;

    const post = await ctx.db.get(args.postId);
    if (!post) return false;

    return post.userId === args.userId;
  },
});

// Internal mutations for marking as replied
export const markSerpThreadAsReplied = internalMutation({
  args: {
    threadId: v.id("redditThreads"),
    userId: v.id("users"),
    orderId: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get and validate thread
    const thread = await ctx.db.get(args.threadId);
    if (!thread) {
      throw new Error("Reddit thread not found. It may have been deleted or is no longer accessible.");
    }

    // Verify ownership
    if (thread.userId !== args.userId) {
      throw new Error("Not authorized to update this thread");
    }

    // Store service info with pending status - don't mark as replied yet
    await ctx.db.patch(args.threadId, {
      isReplied: false, // Only set to true when status becomes "published"
      updatedAt: Date.now(),
      orderId: args.orderId,
      commentService: "crowdreply",
      commentStatus: "pending",
      commentSubmittedAt: Date.now(),
      submittedCommentText: thread.aiReply, // Store exact submitted text for matching
    });

    return { success: true };
  },
});

export const markRealtimePostAsReplied = internalMutation({
  args: {
    postId: v.id("realtimeRedditPosts"),
    userId: v.id("users"),
    orderId: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get and validate post
    const post = await ctx.db.get(args.postId);
    if (!post) {
      throw new Error("Reddit post not found. It may have been deleted or is no longer accessible.");
    }

    // Verify ownership
    if (post.userId !== args.userId) {
      throw new Error("Not authorized to update this post");
    }

    // Store service info with pending status - don't mark as replied yet
    await ctx.db.patch(args.postId, {
      isReplied: false, // Only set to true when status becomes "published"
      updatedAt: Date.now(),
      orderId: args.orderId,
      commentService: "crowdreply",
      commentStatus: "pending",
      commentSubmittedAt: Date.now(),
      submittedCommentText: post.aiReply, // Store exact submitted text for matching
    });

    return { success: true };
  },
});

// Internal credit deduction
export const deductCredits = internalMutation({
  args: {
    userId: v.id("users"),
    creditsToDeduct: v.number(),
    threadId: v.optional(v.id("redditThreads")),
    postId: v.optional(v.id("realtimeRedditPosts")),
    diyThreadId: v.optional(v.id("diyRedditThreads")),
    commentReplyId: v.optional(v.id("commentReplies")),
    postTaskId: v.optional(v.id("crowdReplyPostTasks")),
    operationType: v.optional(v.string()), // "comment", "reply", or "post"
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    const balanceAfter = user.currentCycleCreditsAvailable - args.creditsToDeduct;

    // Deduct credits
    await ctx.db.patch(args.userId, {
      currentCycleCreditsAvailable: balanceAfter,
      currentCycleCreditsConsumed: user.currentCycleCreditsConsumed + args.creditsToDeduct,
      lifetimeCreditsUsed: (user.lifetimeCreditsUsed || 0) + args.creditsToDeduct,
      updatedAt: Date.now(),
    });

    // Record transaction in credit ledger
    const { generateCreditDescription } = await import("./creditLedger");
    const operationType = args.operationType || "comment";
    const description = generateCreditDescription(`reddit_${operationType}`, {
      serviceName: "CrowdReply",
    });

    // Determine resourceId based on available data
    const resourceId = args.threadId || args.postId || args.diyThreadId || args.commentReplyId || args.postTaskId;
    const resourceType = args.threadId ? "redditThread" : args.postId ? "realtimeRedditPost" :
                        args.diyThreadId ? "diyRedditThread" : args.commentReplyId ? "commentReply" :
                        args.postTaskId ? "crowdReplyPostTask" : "crowdReplyOperation";

    const metadata = {
      threadId: args.threadId,
      postId: args.postId,
      diyThreadId: args.diyThreadId,
      commentReplyId: args.commentReplyId,
      postTaskId: args.postTaskId,
      operationType,
      service: "crowdreply",
    };

    await ctx.runMutation(internal.creditLedger.recordCreditTransactionInternal, {
      userId: args.userId,
      amount: -args.creditsToDeduct,
      transactionType: "charge",
      operation: `reddit_${operationType}`,
      description,
      resourceId,
      resourceType,
      metadata: JSON.stringify(metadata),
      balanceAfter,
    });

    return { success: true, creditsDeducted: args.creditsToDeduct };
  },
});

// DIY thread validation and marking functions
export const validateDiyThreadAccess = internalQuery({
  args: {
    diyThreadId: v.id("diyRedditThreads"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return false;

    const diyThread = await ctx.db.get(args.diyThreadId);
    if (!diyThread) return false;

    return diyThread.userId === args.userId;
  },
});

export const markDiyThreadAsReplied = internalMutation({
  args: {
    diyThreadId: v.id("diyRedditThreads"),
    userId: v.id("users"),
    orderId: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get and validate DIY thread
    const diyThread = await ctx.db.get(args.diyThreadId);
    if (!diyThread) {
      throw new Error("DIY thread not found");
    }

    // Verify ownership
    if (diyThread.userId !== args.userId) {
      throw new Error("Not authorized to update this DIY thread");
    }

    // Store service info with pending status - don't mark as replied yet
    await ctx.db.patch(args.diyThreadId, {
      isReplied: false, // Only set to true when status becomes "published"
      updatedAt: Date.now(),
      orderId: args.orderId,
      commentService: "crowdreply",
      commentStatus: "pending",
      commentSubmittedAt: Date.now(),
      submittedCommentText: diyThread.aiReply, // Store exact submitted text for matching
    });

    return { success: true };
  },
});

// Historical post validation and marking functions
export const validateHistoricalPostAccess = internalQuery({
  args: {
    historicalPostId: v.id("historicalRedditPosts"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return false;

    const historicalPost = await ctx.db.get(args.historicalPostId);
    if (!historicalPost) return false;

    return historicalPost.userId === args.userId;
  },
});

export const markHistoricalPostAsReplied = internalMutation({
  args: {
    historicalPostId: v.id("historicalRedditPosts"),
    userId: v.id("users"),
    orderId: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Get and validate historical post
    const historicalPost = await ctx.db.get(args.historicalPostId);
    if (!historicalPost) {
      throw new Error("Historical post not found");
    }

    // Verify ownership
    if (historicalPost.userId !== args.userId) {
      throw new Error("Not authorized to update this historical post");
    }

    // Store service info with pending status - don't mark as replied yet
    await ctx.db.patch(args.historicalPostId, {
      isReplied: false, // Only set to true when status becomes "published"
      updatedAt: Date.now(),
      orderId: args.orderId,
      commentService: "crowdreply",
      commentStatus: "pending",
      commentSubmittedAt: Date.now(),
      submittedCommentText: historicalPost.aiReply, // Store exact submitted text for matching
    });

    return { success: true };
  },
});

export const createCrowdReplyPostTask = internalMutation({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
    projectName: v.optional(v.string()),
    taskId: v.string(),
    subredditName: v.optional(v.string()),
    subredditUrl: v.string(),
    postTitle: v.string(),
    content: v.string(),
    flair: v.optional(v.string()),
    scheduleAt: v.optional(v.string()),
    creditsCharged: v.number(),
    crowdReplyTaskData: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    const recordId = await ctx.db.insert("crowdReplyPostTasks", {
      userId: args.userId,
      projectId: args.projectId,
      projectName: args.projectName ?? undefined,
      orderId: args.taskId,
      subredditName: args.subredditName,
      subredditUrl: args.subredditUrl,
      postTitle: args.postTitle,
      content: args.content,
      flair: args.flair,
      scheduleAt: args.scheduleAt,
      creditsCharged: args.creditsCharged,
      status: "pending",
      statusRaw: args.crowdReplyTaskData?.status,
      crowdReplyTaskData: args.crowdReplyTaskData,
      createdAt: now,
      updatedAt: now,
    });

    return { success: true, id: recordId };
  },
});
// Submit comment reply to CrowdReply service (reply to a specific comment)
export const submitCommentReplyToCrowdReply = action({
  args: {
    userId: v.id("users"),
    commentReplyId: v.id("commentReplies"),
    parentCommentUrl: v.string(),
    replyContent: v.string(),
    shouldAssignOP: v.optional(v.boolean()), // Assigns task to thread OP account (for DIY posts)
    shouldAssignOriginalCommenter: v.optional(v.boolean()), // Assigns task to original commenter account
  },
  handler: async (ctx, args) => {
    // Validate mutual exclusivity of parameters
    if (args.shouldAssignOP && args.shouldAssignOriginalCommenter) {
      throw new Error(
        "Invalid parameters: Only one of shouldAssignOP or shouldAssignOriginalCommenter can be true, not both"
      );
    }

    // Get comment reply record
    const commentReply = await ctx.runQuery(internal.crowdReplyIntegration.getCommentReplyById, {
      commentReplyId: args.commentReplyId,
    });

    if (!commentReply) {
      throw new Error("Comment reply not found");
    }

    // Get user for credit checking
    const user = await ctx.runQuery(internal.crowdReplyIntegration.getUserById, { userId: args.userId });
    if (!user) {
      throw new Error("Your session has expired. Please refresh the page and try again.");
    }

    // Credit cost for CrowdReply comment reply submission
    const CREDITS_PER_REPLY = 1500; // Premium service cost

    // Check if user has enough credits (but don't deduct yet)
    if (CREDITS_PER_REPLY > user.currentCycleCreditsAvailable) {
      throw new Error(
        `Insufficient credits. Required: ${CREDITS_PER_REPLY}, Available: ${user.currentCycleCreditsAvailable}`
      );
    }

    // Validate reply content
    if (!args.replyContent || args.replyContent.trim().length === 0) {
      throw new Error("Reply text is required and cannot be empty.");
    }

    // Make API call to CrowdReply
    try {
      const apiKey = process.env.CROWDREPLY_API_KEY;
      if (!apiKey) {
        throw new Error("CrowdReply API key not configured");
      }

      // Get existing projects and find "trackings.ai orders"
      const trackingsProject = await fetchTrackingsProject(apiKey);
      const projectId = trackingsProject._id;

      // Create request body for RedditReplyTask
      const requestBody: any = {
        taskData: {
          taskType: "reply", // KEY: Use "reply" for comment replies
          type: "RedditReplyTask", // KEY: Use "RedditReplyTask" for comment replies
          platform: "reddit",
          project: projectId,
          content: args.replyContent,
          threadUrl: args.parentCommentUrl, // Pass the comment URL (not thread URL)
        }
      };

      // Add appropriate assignment parameter (only one can be true)
      // Priority: shouldAssignOP > shouldAssignOriginalCommenter
      if (args.shouldAssignOP) {
        requestBody.shouldAssignOP = true;
      } else if (args.shouldAssignOriginalCommenter) {
        requestBody.shouldAssignOriginalCommenter = true;
      }

      console.log("Submitting comment reply to CrowdReply:", {
        url: "https://crowdreply.io/api/tasks",
        taskType: "reply",
        type: "RedditReplyTask",
        commentUrl: args.parentCommentUrl,
        shouldAssignOP: args.shouldAssignOP || false,
        shouldAssignOriginalCommenter: args.shouldAssignOriginalCommenter || false,
      });

      const response = await fetch("https://crowdreply.io/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      const responseData = await parseCrowdReplyTaskResponse(response);

      if (!response.ok) {
        throw new Error(`CrowdReply API error (${response.status}): ${JSON.stringify(responseData)}`);
      }

      // Extract task ID from response
      const taskId = responseData.newTask?._id || responseData.newTask?.id || responseData._id || responseData.id;

      // Validate that we got a task ID back
      if (!taskId) {
        throw new Error(`CrowdReply API did not return a task ID. Response keys: ${Object.keys(responseData).join(", ")}`);
      }

      // Deduct credits after successful submission
      await ctx.runMutation(internal.crowdReplyIntegration.deductCredits, {
        userId: args.userId,
        creditsToDeduct: CREDITS_PER_REPLY,
        commentReplyId: args.commentReplyId,
        operationType: "reply",
      });

      // Update comment reply with submission details
      await ctx.runMutation(internal.crowdReplyIntegration.updateCommentReplyStatus, {
        commentReplyId: args.commentReplyId,
        orderId: taskId,
        commentService: "crowdreply",
        commentStatus: "pending",
      });

      return {
        success: true,
        message: "Comment reply submitted successfully for premium publishing",
        taskId: taskId,
        creditsCharged: CREDITS_PER_REPLY,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("CrowdReply API error:", error);
      throw new Error(`Failed to submit comment reply: ${errorMessage}`);
    }
  },
});

export const getCrowdReplyPostTasks = query({
  args: {
    userId: v.id("users"),
    projectId: v.id("redditAutomationProjects"),
  },
  handler: async (ctx, args) => {
    const tasks = await ctx.db
      .query("crowdReplyPostTasks")
      .withIndex("by_user_project", (q) =>
        q.eq("userId", args.userId).eq("projectId", args.projectId)
      )
      .collect();

    return tasks.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  },
});

// Internal helper to get comment reply by ID
export const getCommentReplyById = internalQuery({
  args: {
    commentReplyId: v.id("commentReplies"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.commentReplyId);
  },
});

// Internal mutation to update comment reply status
export const updateCommentReplyStatus = internalMutation({
  args: {
    commentReplyId: v.id("commentReplies"),
    orderId: v.string(),
    commentService: v.literal("crowdreply"),
    commentStatus: v.union(v.literal("pending"), v.literal("published"), v.literal("removed"), v.literal("failed"), v.literal("cancelled")),
  },
  handler: async (ctx, args) => {
    const commentReply = await ctx.db.get(args.commentReplyId);
    await ctx.db.patch(args.commentReplyId, {
      orderId: args.orderId,
      commentService: args.commentService,
      commentStatus: args.commentStatus,
      commentSubmittedAt: Date.now(),
      lastStatusCheck: Date.now(),
      updatedAt: Date.now(),
      submittedCommentText: commentReply?.replyContent, // Store exact submitted text for matching
    });

    return { success: true };
  },
});
