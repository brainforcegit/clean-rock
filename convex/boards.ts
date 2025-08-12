import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Doc } from "./_generated/dataModel";

// Create a new board
export const createBoard = mutation({
  args: {
    ownerEmail: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Check if user has any boards
    const existingBoards = await ctx.db
      .query("boards")
      .withIndex("by_owner", (q) => q.eq("ownerEmail", args.ownerEmail))
      .collect();

    // Set isDefault to true if this is the first board
    const isDefault = existingBoards.length === 0;

    const boardId = await ctx.db.insert("boards", {
      ownerEmail: args.ownerEmail,
      name: args.name,
      description: args.description,
      isDefault,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    return boardId;
  },
});

// Get all boards for a user
export const getBoardsByOwner = query({
  args: {
    ownerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("boards")
      .withIndex("by_owner", (q) => q.eq("ownerEmail", args.ownerEmail))
      .order("desc")
      .collect();
  },
});

// Get a specific board
export const getBoard = query({
  args: {
    boardId: v.id("boards"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.boardId);
  },
});

// Update a board
export const updateBoard = mutation({
  args: {
    boardId: v.id("boards"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { boardId, ...updates } = args;
    await ctx.db.patch(boardId, {
      ...updates,
      updatedAt: Date.now(),
    });
  },
});

// Delete a board
export const deleteBoard = mutation({
  args: {
    boardId: v.id("boards"),
  },
  handler: async (ctx, args) => {
    // Delete all board items
    const items = await ctx.db
      .query("boardItems")
      .withIndex("by_board", (q) => q.eq("boardId", args.boardId))
      .collect();
    
    for (const item of items) {
      await ctx.db.delete(item._id);
    }

    // Delete all board edges
    const edges = await ctx.db
      .query("boardEdges")
      .withIndex("by_board", (q) => q.eq("boardId", args.boardId))
      .collect();
    
    for (const edge of edges) {
      await ctx.db.delete(edge._id);
    }

    // Delete the board
    await ctx.db.delete(args.boardId);
  },
});

// Set a board as default
export const setDefaultBoard = mutation({
  args: {
    boardId: v.id("boards"),
    ownerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    // Remove default from all other boards
    const boards = await ctx.db
      .query("boards")
      .withIndex("by_owner", (q) => q.eq("ownerEmail", args.ownerEmail))
      .collect();

    for (const board of boards) {
      if (board.isDefault && board._id !== args.boardId) {
        await ctx.db.patch(board._id, {
          isDefault: false,
          updatedAt: Date.now(),
        });
      }
    }

    // Set this board as default
    await ctx.db.patch(args.boardId, {
      isDefault: true,
      updatedAt: Date.now(),
    });
  },
});

// Get or create default board for a user
export const getOrCreateDefaultBoard = mutation({
  args: {
    ownerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    // Check for existing default board
    const defaultBoard = await ctx.db
      .query("boards")
      .withIndex("by_owner_default", (q) => 
        q.eq("ownerEmail", args.ownerEmail).eq("isDefault", true)
      )
      .first();

    if (defaultBoard) {
      return defaultBoard;
    }

    // Check for any existing board
    const anyBoard = await ctx.db
      .query("boards")
      .withIndex("by_owner", (q) => q.eq("ownerEmail", args.ownerEmail))
      .first();

    if (anyBoard) {
      // Set it as default
      await ctx.db.patch(anyBoard._id, {
        isDefault: true,
        updatedAt: Date.now(),
      });
      return await ctx.db.get(anyBoard._id);
    }

    // Create a new default board
    const boardId = await ctx.db.insert("boards", {
      ownerEmail: args.ownerEmail,
      name: "My First Campaign",
      description: "Default board for ideation",
      isDefault: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    return await ctx.db.get(boardId);
  },
});

// Board Items operations

// Add item to board
export const addBoardItem = mutation({
  args: {
    boardId: v.id("boards"),
    ownerEmail: v.string(),
    nodeId: v.string(),
    type: v.union(v.literal("source"), v.literal("variation"), v.literal("placeholder"), v.literal("note")),
    content: v.string(),
    title: v.optional(v.string()),
    position: v.object({
      x: v.number(),
      y: v.number(),
    }),
    sourceId: v.optional(v.id("sources")),
    assetId: v.optional(v.id("assets")),
    parentNodeId: v.optional(v.string()),
    templateUsed: v.optional(v.id("templates")),
    promptUsed: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const itemId = await ctx.db.insert("boardItems", {
      ...args,
      isFavorite: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return itemId;
  },
});

// Get all items for a board
export const getBoardItems = query({
  args: {
    boardId: v.id("boards"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("boardItems")
      .withIndex("by_board", (q) => q.eq("boardId", args.boardId))
      .collect();
  },
});

// Update board item
export const updateBoardItem = mutation({
  args: {
    itemId: v.id("boardItems"),
    position: v.optional(v.object({
      x: v.number(),
      y: v.number(),
    })),
    content: v.optional(v.string()),
    title: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    isFavorite: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { itemId, ...updates } = args;
    await ctx.db.patch(itemId, {
      ...updates,
      updatedAt: Date.now(),
    });
  },
});

// Delete board item
export const deleteBoardItem = mutation({
  args: {
    itemId: v.id("boardItems"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.itemId);
  },
});

// Bulk update positions (for drag operations)
export const bulkUpdatePositions = mutation({
  args: {
    updates: v.array(v.object({
      itemId: v.id("boardItems"),
      position: v.object({
        x: v.number(),
        y: v.number(),
      }),
    })),
  },
  handler: async (ctx, args) => {
    for (const update of args.updates) {
      await ctx.db.patch(update.itemId, {
        position: update.position,
        updatedAt: Date.now(),
      });
    }
  },
});

// Board Edges operations

// Add edge
export const addBoardEdge = mutation({
  args: {
    boardId: v.id("boards"),
    edgeId: v.string(),
    source: v.string(),
    target: v.string(),
    animated: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("boardEdges", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

// Get edges for a board
export const getBoardEdges = query({
  args: {
    boardId: v.id("boards"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("boardEdges")
      .withIndex("by_board", (q) => q.eq("boardId", args.boardId))
      .collect();
  },
});

// Delete edge
export const deleteBoardEdge = mutation({
  args: {
    boardId: v.id("boards"),
    edgeId: v.string(),
  },
  handler: async (ctx, args) => {
    const edge = await ctx.db
      .query("boardEdges")
      .withIndex("by_board_edge", (q) => 
        q.eq("boardId", args.boardId).eq("edgeId", args.edgeId)
      )
      .first();
    
    if (edge) {
      await ctx.db.delete(edge._id);
    }
  },
});

// Save entire board state (nodes and edges)
export const saveBoardState = mutation({
  args: {
    boardId: v.id("boards"),
    nodes: v.array(v.object({
      nodeId: v.string(),
      type: v.union(v.literal("source"), v.literal("variation"), v.literal("placeholder"), v.literal("note")),
      content: v.string(),
      title: v.optional(v.string()),
      position: v.object({
        x: v.number(),
        y: v.number(),
      }),
      sourceId: v.optional(v.id("sources")),
      assetId: v.optional(v.id("assets")),
      parentNodeId: v.optional(v.string()),
      templateUsed: v.optional(v.id("templates")),
      promptUsed: v.optional(v.string()),
      tags: v.optional(v.array(v.string())),
      isFavorite: v.optional(v.boolean()),
      metadata: v.optional(v.any()),
    })),
    edges: v.array(v.object({
      edgeId: v.string(),
      source: v.string(),
      target: v.string(),
      animated: v.optional(v.boolean()),
    })),
    ownerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    // Get existing items and edges
    const existingItems = await ctx.db
      .query("boardItems")
      .withIndex("by_board", (q) => q.eq("boardId", args.boardId))
      .collect();
    
    const existingEdges = await ctx.db
      .query("boardEdges")
      .withIndex("by_board", (q) => q.eq("boardId", args.boardId))
      .collect();

    // Create maps for quick lookup
    const existingItemsMap = new Map(
      existingItems.map(item => [item.nodeId, item])
    );
    const existingEdgesMap = new Map(
      existingEdges.map(edge => [edge.edgeId, edge])
    );

    // Update or create nodes
    for (const node of args.nodes) {
      const existing = existingItemsMap.get(node.nodeId);
      if (existing) {
        // Update existing
        await ctx.db.patch(existing._id, {
          ...node,
          ownerEmail: args.ownerEmail,
          boardId: args.boardId,
          updatedAt: Date.now(),
        });
      } else {
        // Create new
        await ctx.db.insert("boardItems", {
          ...node,
          ownerEmail: args.ownerEmail,
          boardId: args.boardId,
          isFavorite: node.isFavorite || false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
    }

    // Update or create edges
    for (const edge of args.edges) {
      const existing = existingEdgesMap.get(edge.edgeId);
      if (!existing) {
        await ctx.db.insert("boardEdges", {
          boardId: args.boardId,
          ...edge,
          createdAt: Date.now(),
        });
      }
    }

    // Delete nodes that are no longer present
    const currentNodeIds = new Set(args.nodes.map(n => n.nodeId));
    for (const existingItem of existingItems) {
      if (!currentNodeIds.has(existingItem.nodeId)) {
        await ctx.db.delete(existingItem._id);
      }
    }

    // Delete edges that are no longer present
    const currentEdgeIds = new Set(args.edges.map(e => e.edgeId));
    for (const existingEdge of existingEdges) {
      if (!currentEdgeIds.has(existingEdge.edgeId)) {
        await ctx.db.delete(existingEdge._id);
      }
    }

    // Update board timestamp
    await ctx.db.patch(args.boardId, {
      updatedAt: Date.now(),
    });
  },
});

// Search board items
export const searchBoardItems = query({
  args: {
    boardId: v.id("boards"),
    searchTerm: v.string(),
  },
  handler: async (ctx, args) => {
    const allItems = await ctx.db
      .query("boardItems")
      .withIndex("by_board", (q) => q.eq("boardId", args.boardId))
      .collect();

    if (!args.searchTerm) {
      return allItems;
    }

    const searchLower = args.searchTerm.toLowerCase();
    return allItems.filter(item => 
      item.content.toLowerCase().includes(searchLower) ||
      item.title?.toLowerCase().includes(searchLower) ||
      item.tags?.some(tag => tag.toLowerCase().includes(searchLower))
    );
  },
});