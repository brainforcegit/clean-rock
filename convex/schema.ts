import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  sources: defineTable({
    ownerEmail: v.string(), // User email from Django auth
    type: v.union(v.literal("url"), v.literal("file"), v.literal("text")),
    url: v.optional(v.string()),
    fileRef: v.optional(v.string()),
    content: v.optional(v.string()), // For text-based sources
    metadata: v.optional(v.object({
      title: v.optional(v.string()),
      description: v.optional(v.string()),
      duration: v.optional(v.number()),
      fileSize: v.optional(v.number()),
      mimeType: v.optional(v.string()),
      fromTemplate: v.optional(v.boolean()), // Track if source is from template
      fromIdeation: v.optional(v.boolean()), // Track if source is from ideation canvas
      parentNodeId: v.optional(v.string()), // Track parent node in ideation
      isGenerated: v.optional(v.boolean()), // Track if this is AI-generated content
      youtubeVideoId: v.optional(v.string()),
      youtubeVideoType: v.optional(v.union(v.literal("video"), v.literal("short"))),
      transcript: v.optional(v.array(v.object({
        text: v.string(),
        startMs: v.string(),
        endMs: v.string(),
        startTimeText: v.string(),
      }))),
      transcriptText: v.optional(v.string()),
      error: v.optional(v.string()), // For storing any errors during processing
      // Twitter-specific fields
      twitterType: v.optional(v.union(v.literal("profile"), v.literal("tweet"))),
      twitterHandle: v.optional(v.string()),
      twitterTweetId: v.optional(v.string()),
      twitterUserData: v.optional(v.object({
        handle: v.string(),
        name: v.string(),
        description: v.string(),
        followers: v.number(),
        verified: v.boolean(),
        profileImage: v.string(),
      })),
      twitterTweets: v.optional(v.array(v.object({
        id: v.string(),
        text: v.string(),
        created_at: v.string(),
        stats: v.object({
          likes: v.number(),
          retweets: v.number(),
          replies: v.number(),
          quotes: v.number(),
          bookmarks: v.number(),
          views: v.optional(v.number()),
        }),
        entities: v.optional(v.object({
          hashtags: v.optional(v.array(v.object({ text: v.string() }))),
          urls: v.optional(v.array(v.object({ display_url: v.string(), expanded_url: v.string() }))),
          user_mentions: v.optional(v.array(v.object({ screen_name: v.string() }))),
        })),
      }))),
      twitterTweetData: v.optional(v.object({
        id: v.string(),
        text: v.string(),
        created_at: v.string(),
        url: v.string(),
        stats: v.object({
          likes: v.number(),
          retweets: v.number(),
          replies: v.number(),
          quotes: v.number(),
          bookmarks: v.number(),
          views: v.optional(v.number()),
        }),
        entities: v.optional(v.object({
          hashtags: v.optional(v.array(v.object({ text: v.string() }))),
          urls: v.optional(v.array(v.object({ display_url: v.string(), expanded_url: v.string() }))),
          user_mentions: v.optional(v.array(v.object({ screen_name: v.string() }))),
        })),
      })),
    })),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerEmail"])
    .index("by_created", ["createdAt"]),

  jobs: defineTable({
    sourceId: v.optional(v.id("sources")), // Made optional for ideation variations
    ownerEmail: v.string(),
    formats: v.array(v.union(
      v.literal("facebook_ad"),
      v.literal("linkedin_post"),
      v.literal("tweet_thread"),
      v.literal("instagram_caption"),
      v.literal("cold_email"),
      v.literal("newsletter"),
      v.literal("youtube_script"),
      v.literal("blog_post"),
      v.literal("swipe_file"),
      v.literal("value_prop")
    )),
    model: v.optional(v.union(
      v.literal("gpt-4"),
      v.literal("claude-4-sonnet")
    )),
    variationCount: v.optional(v.number()),
    templateId: v.optional(v.id("templates")), // Template used for generation
    attachedTemplates: v.optional(v.array(v.id("templates"))), // Multiple templates for reference
    customPrompt: v.optional(v.string()), // Custom instructions for generation
    status: v.union(
      v.literal("queued"),
      v.literal("processing"),
      v.literal("done"),
      v.literal("failed")
    ),
    log: v.array(v.object({
      timestamp: v.number(),
      message: v.string(),
      level: v.union(v.literal("info"), v.literal("warning"), v.literal("error")),
    })),
    error: v.optional(v.string()),
    retryCount: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_source", ["sourceId"])
    .index("by_owner", ["ownerEmail"])
    .index("by_status", ["status"])
    .index("by_created", ["createdAt"]),

  assets: defineTable({
    jobId: v.id("jobs"),
    format: v.string(),
    content: v.string(),
    fileRef: v.optional(v.string()),
    size: v.number(),
    metadata: v.optional(v.object({
      posted: v.optional(v.boolean()),
      archived: v.optional(v.boolean()),
      postedAt: v.optional(v.number()),
      archivedAt: v.optional(v.number()),
      platform: v.optional(v.string()),
      postUrl: v.optional(v.string()),
    })),
    createdAt: v.number(),
  })
    .index("by_job", ["jobId"])
    .index("by_created", ["createdAt"]),

  auditLog: defineTable({
    entityId: v.string(),
    entityType: v.string(),
    action: v.string(),
    actor: v.string(),
    timestamp: v.number(),
    metadata: v.optional(v.any()),
  })
    .index("by_entity", ["entityId", "entityType"])
    .index("by_timestamp", ["timestamp"]),

  projects: defineTable({
    ownerEmail: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    isActive: v.boolean(),
    // Templates assigned to each media type for this project
    templateSettings: v.optional(v.object({
      facebook_ad: v.optional(v.id("templates")),
      linkedin_post: v.optional(v.id("templates")),
      tweet_thread: v.optional(v.id("templates")),
      instagram_caption: v.optional(v.id("templates")),
      cold_email: v.optional(v.id("templates")),
      newsletter: v.optional(v.id("templates")),
      youtube_script: v.optional(v.id("templates")),
      blog_post: v.optional(v.id("templates")),
      swipe_file: v.optional(v.id("templates")),
      value_prop: v.optional(v.id("templates")),
    })),
    // Default custom prompts for each media type
    defaultPrompts: v.optional(v.object({
      facebook_ad: v.optional(v.string()),
      linkedin_post: v.optional(v.string()),
      tweet_thread: v.optional(v.string()),
      instagram_caption: v.optional(v.string()),
      cold_email: v.optional(v.string()),
      newsletter: v.optional(v.string()),
      youtube_script: v.optional(v.string()),
      blog_post: v.optional(v.string()),
      swipe_file: v.optional(v.string()),
      value_prop: v.optional(v.string()),
    })),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerEmail"])
    .index("by_created", ["createdAt"]),

  brandTones: defineTable({
    ownerEmail: v.string(),
    projectId: v.id("projects"),
    tone: v.string(),
    examples: v.optional(v.array(v.string())),
    files: v.optional(v.array(v.object({
      fileId: v.string(), // Convex storage ID
      fileName: v.string(),
      fileSize: v.number(),
      mimeType: v.string(),
      uploadedAt: v.number(),
    }))),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerEmail"])
    .index("by_project", ["projectId"])
    .index("by_owner_project", ["ownerEmail", "projectId"]),

  chatMessages: defineTable({
    assetId: v.id("assets"),
    userMessage: v.string(),
    aiResponse: v.string(),
    model: v.string(),
    timestamp: v.number(),
  })
    .index("by_asset", ["assetId"]),

  assetVersions: defineTable({
    assetId: v.id("assets"),
    content: v.string(),
    timestamp: v.number(),
  })
    .index("by_asset", ["assetId"]),

  templates: defineTable({
    ownerEmail: v.string(),
    projectId: v.optional(v.id("projects")),
    name: v.string(),
    description: v.optional(v.string()),
    format: v.union(
      v.literal("facebook_ad"),
      v.literal("linkedin_post"),
      v.literal("tweet_thread"),
      v.literal("instagram_caption"),
      v.literal("cold_email"),
      v.literal("newsletter"),
      v.literal("youtube_script"),
      v.literal("blog_post"),
      v.literal("swipe_file"),
      v.literal("value_prop")
    ),
    content: v.string(),
    tags: v.optional(v.array(v.string())),
    isPublic: v.boolean(),
    usageCount: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerEmail"])
    .index("by_project", ["projectId"])
    .index("by_format", ["format"])
    .index("by_public", ["isPublic"])
    .index("by_created", ["createdAt"]),

  // Ideation boards for organizing campaigns and ideas
  boards: defineTable({
    ownerEmail: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    isDefault: v.boolean(), // Mark one board as default for the user
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerEmail"])
    .index("by_owner_default", ["ownerEmail", "isDefault"])
    .index("by_created", ["createdAt"]),

  // Items within ideation boards
  boardItems: defineTable({
    boardId: v.id("boards"),
    ownerEmail: v.string(),
    nodeId: v.string(), // Unique ID within the board
    type: v.union(v.literal("source"), v.literal("variation"), v.literal("placeholder"), v.literal("note")),
    content: v.string(),
    title: v.optional(v.string()),
    // Canvas position
    position: v.object({
      x: v.number(),
      y: v.number(),
    }),
    // References to other entities
    sourceId: v.optional(v.id("sources")),
    assetId: v.optional(v.id("assets")),
    parentNodeId: v.optional(v.string()), // Parent node within the board
    // Generation metadata
    templateUsed: v.optional(v.id("templates")),
    promptUsed: v.optional(v.string()),
    // Organization
    tags: v.optional(v.array(v.string())),
    isFavorite: v.boolean(),
    // Additional metadata
    metadata: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_board", ["boardId"])
    .index("by_owner", ["ownerEmail"])
    .index("by_board_node", ["boardId", "nodeId"])
    .index("by_favorite", ["boardId", "isFavorite"])
    .index("by_created", ["createdAt"]),

  // Edges/connections between nodes in a board
  boardEdges: defineTable({
    boardId: v.id("boards"),
    edgeId: v.string(),
    source: v.string(), // Source node ID
    target: v.string(), // Target node ID
    animated: v.optional(v.boolean()),
    createdAt: v.number(),
  })
    .index("by_board", ["boardId"])
    .index("by_board_edge", ["boardId", "edgeId"]),

  // Temporary storage for job content (for ideation variations)
  jobContent: defineTable({
    jobId: v.id("jobs"),
    content: v.string(),
    metadata: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_job", ["jobId"]),
});