import { create } from "zustand";
import { Node, Edge } from "@xyflow/react";
import { Doc, Id } from "@/convex/_generated/dataModel";
import dagre from "dagre";

export interface IdeationNodeData extends Record<string, unknown> {
  id: string;
  type: "source" | "variation" | "placeholder" | "note";
  content: string;
  sourceId?: string;
  assetId?: string;
  parentNodeId?: string;
  templateUsed?: string;
  promptUsed?: string;
  title?: string;
  metadata?: any;
  tags?: string[];
  isFavorite?: boolean;
  // Placeholder-specific fields
  isPlaceholder?: boolean;
  jobId?: string;
  expectedCount?: number;
  generationStatus?: "queued" | "processing" | "done" | "failed";
  // Note-specific fields
  isEditing?: boolean;
}

export type ViewMode = "canvas" | "grid" | "list";

interface IdeationStore {
  // Board management
  currentBoardId: Id<"boards"> | null;
  boards: Doc<"boards">[];
  
  // View management
  viewMode: ViewMode;
  searchTerm: string;
  selectedTags: string[];
  showFavoritesOnly: boolean;
  selectedItems: Set<string>;
  
  // Canvas state
  nodes: Node<IdeationNodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  previewNode: IdeationNodeData | null;
  
  // Board actions
  setCurrentBoard: (boardId: Id<"boards">) => void;
  setBoards: (boards: Doc<"boards">[]) => void;
  
  // View actions
  setViewMode: (mode: ViewMode) => void;
  setSearchTerm: (term: string) => void;
  setSelectedTags: (tags: string[]) => void;
  setShowFavoritesOnly: (show: boolean) => void;
  toggleItemSelection: (nodeId: string) => void;
  selectAllItems: () => void;
  clearSelection: () => void;
  
  // Canvas actions
  addSourceToCanvas: (source: Doc<"sources">) => Node<IdeationNodeData>;
  generateFromNode: (nodeId: string, templateId?: string, customPrompt?: string) => void;
  updateNode: (nodeId: string, data: Partial<IdeationNodeData>) => void;
  setSelectedNode: (nodeId: string | null) => void;
  setPreviewNode: (node: IdeationNodeData | null) => void;
  addVariationNode: (parentNodeId: string, content: string, assetId: string, templateId?: string, prompt?: string, format?: string) => void;
  addPlaceholderNode: (parentNodeId: string, jobId: string, expectedCount: number, format: string) => void;
  updatePlaceholderNode: (jobId: string, status: "queued" | "processing" | "done" | "failed") => void;
  removePlaceholderNode: (jobId: string) => void;
  addNoteNode: (position?: { x: number; y: number }) => Node<IdeationNodeData>;
  autoLayout: () => void;
  
  // State synchronization
  loadBoardState: (nodes: Node<IdeationNodeData>[], edges: Edge[]) => void;
  setNodes: (nodes: Node<IdeationNodeData>[]) => void;
  setEdges: (edges: Edge[]) => void;
  
  // Board management
  clearBoard: () => void;
}

const nodeWidth = 320;
const nodeHeight = 200;

const getLayoutedElements = (nodes: Node<IdeationNodeData>[], edges: Edge[]) => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({ rankdir: 'LR', nodesep: 100, ranksep: 200 });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
};

export const useIdeationStore = create<IdeationStore>((set, get) => ({
  // Board management
  currentBoardId: null,
  boards: [],
  
  // View management
  viewMode: "canvas",
  searchTerm: "",
  selectedTags: [],
  showFavoritesOnly: false,
  selectedItems: new Set(),
  
  // Canvas state
  nodes: [],
  edges: [],
  selectedNodeId: null,
  previewNode: null,

  // Board actions
  setCurrentBoard: (boardId) => {
    // Clear canvas immediately when switching boards to prevent content carryover
    // Also reset search and filter state
    set({ 
      currentBoardId: boardId,
      selectedNodeId: null,
      previewNode: null,
      selectedItems: new Set(),
      nodes: [],
      edges: [],
      searchTerm: "",
      selectedTags: [],
      showFavoritesOnly: false,
    });
  },

  setBoards: (boards) => {
    set({ boards });
  },

  // View actions
  setViewMode: (mode) => {
    set({ viewMode: mode });
  },

  setSearchTerm: (term) => {
    set({ searchTerm: term });
  },

  setSelectedTags: (tags) => {
    set({ selectedTags: tags });
  },

  setShowFavoritesOnly: (show) => {
    set({ showFavoritesOnly: show });
  },

  toggleItemSelection: (nodeId) => {
    set((state) => {
      const newSelection = new Set(state.selectedItems);
      if (newSelection.has(nodeId)) {
        newSelection.delete(nodeId);
      } else {
        newSelection.add(nodeId);
      }
      return { selectedItems: newSelection };
    });
  },

  selectAllItems: () => {
    set((state) => ({
      selectedItems: new Set(state.nodes.map(n => n.id))
    }));
  },

  clearSelection: () => {
    set({ selectedItems: new Set() });
  },

  // Canvas actions
  addSourceToCanvas: (source) => {
    const existingNodes = get().nodes;
    const nodeCount = existingNodes.filter(n => n.data.sourceId === source._id).length;
    
    // Better positioning for source nodes
    const baseX = 100;
    const baseY = 100;
    const totalNodes = existingNodes.length;
    const maxColumns = 2;
    
    const column = totalNodes % maxColumns;
    const row = Math.floor(totalNodes / maxColumns);
    
    const newNode: Node<IdeationNodeData> = {
      id: `source-${source._id}-${nodeCount}`,
      type: "ideation",
      position: { 
        x: baseX + (column * 500), 
        y: baseY + (row * 300) 
      },
      draggable: true,
      data: {
        id: `source-${source._id}-${nodeCount}`,
        type: "source",
        content: source.content || "",
        sourceId: source._id,
        title: source.metadata?.title || "Untitled",
        metadata: source.metadata,
        tags: [],
        isFavorite: false,
      },
    };

    set((state) => ({
      nodes: [...state.nodes, newNode],
    }));

    return newNode;
  },

  generateFromNode: (nodeId, templateId, customPrompt) => {
    // This will be implemented to call the job creation API
    console.log("Generating from node:", nodeId, templateId, customPrompt);
  },

  updateNode: (nodeId, data) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, ...data } }
          : node
      ),
    }));
  },

  setSelectedNode: (nodeId) => {
    set({ selectedNodeId: nodeId });
  },

  setPreviewNode: (node) => {
    set({ previewNode: node });
  },

  addVariationNode: (parentNodeId, content, assetId, templateId, prompt, format) => {
    const parentNode = get().nodes.find(n => n.id === parentNodeId);
    if (!parentNode) return;

    const existingVariations = get().nodes.filter(n => 
      n.data.parentNodeId === parentNodeId && n.data.type === "variation"
    );
    const variationCount = existingVariations.length;
    const newNodeId = `variation-${parentNodeId}-${variationCount}-${Date.now()}`;

    // Calculate position more intelligently
    const horizontalGap = 400;
    const verticalGap = 220;
    const maxColumns = 3;
    
    const column = variationCount % maxColumns;
    const row = Math.floor(variationCount / maxColumns);
    
    const newNode: Node<IdeationNodeData> = {
      id: newNodeId,
      type: "ideation",
      position: { 
        x: parentNode.position.x + horizontalGap + (column * 340),
        y: parentNode.position.y + (row * verticalGap)
      },
      draggable: true,
      data: {
        id: newNodeId,
        type: "variation",
        content,
        title: `${format ? format.split("_").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") : "Variation"} ${variationCount + 1}`,
        assetId,
        parentNodeId: parentNodeId,
        templateUsed: templateId,
        promptUsed: prompt,
        tags: [],
        isFavorite: false,
        metadata: { format },
      },
    };

    const newEdge: Edge = {
      id: `e-${parentNodeId}-${newNodeId}`,
      source: parentNodeId,
      target: newNodeId,
      sourceHandle: null,
      targetHandle: null,
      animated: true,
      type: 'default',
    };

    set((state) => ({
      nodes: [...state.nodes, newNode],
      edges: [...state.edges, newEdge],
    }));
  },

  addPlaceholderNode: (parentNodeId, jobId, expectedCount, format) => {
    const parentNode = get().nodes.find(n => n.id === parentNodeId);
    if (!parentNode) return;

    // Count existing variations AND placeholders for proper positioning
    const existingChildren = get().nodes.filter(n => 
      n.data.parentNodeId === parentNodeId && 
      (n.data.type === "variation" || n.data.type === "placeholder")
    );
    const childCount = existingChildren.length;
    const newNodeId = `placeholder-${parentNodeId}-${jobId}`;

    // Use same grid layout as variations
    const horizontalGap = 400;
    const verticalGap = 220;
    const maxColumns = 3;
    
    const column = childCount % maxColumns;
    const row = Math.floor(childCount / maxColumns);

    const newNode: Node<IdeationNodeData> = {
      id: newNodeId,
      type: "ideation",
      position: { 
        x: parentNode.position.x + horizontalGap + (column * 340),
        y: parentNode.position.y + (row * verticalGap)
      },
      draggable: true,
      data: {
        id: newNodeId,
        type: "placeholder",
        content: `Generating ${expectedCount} ${format.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")} variation${expectedCount > 1 ? 's' : ''}...`,
        title: "Generating...",
        parentNodeId: parentNodeId,
        tags: [],
        isFavorite: false,
        isPlaceholder: true,
        jobId,
        expectedCount,
        generationStatus: "queued",
        metadata: { format },
      },
    };

    const newEdge: Edge = {
      id: `e-${parentNodeId}-${newNodeId}`,
      source: parentNodeId,
      target: newNodeId,
      sourceHandle: null,
      targetHandle: null,
      animated: true,
      type: 'default',
    };

    set((state) => ({
      nodes: [...state.nodes, newNode],
      edges: [...state.edges, newEdge],
    }));
  },

  updatePlaceholderNode: (jobId, status) => {
    set((state) => ({
      nodes: state.nodes.map(node => {
        if (node.data.jobId === jobId && node.data.isPlaceholder) {
          const statusText = status === "processing" ? "Processing..." : status === "done" ? "Complete!" : "Failed";
          return {
            ...node,
            data: {
              ...node.data,
              generationStatus: status,
              content: statusText,
            }
          };
        }
        return node;
      })
    }));
  },

  removePlaceholderNode: (jobId) => {
    set((state) => {
      // First, identify placeholder nodes to be removed
      const placeholderNodesToRemove = state.nodes.filter(node => 
        node.data.jobId === jobId && node.data.isPlaceholder
      );
      const placeholderNodeIds = new Set(placeholderNodesToRemove.map(node => node.id));
      
      // Filter out placeholder nodes
      const filteredNodes = state.nodes.filter(node => 
        !(node.data.jobId === jobId && node.data.isPlaceholder)
      );
      
      // Filter out all edges connected to placeholder nodes (both incoming and outgoing)
      const filteredEdges = state.edges.filter(edge => 
        !placeholderNodeIds.has(edge.source) && !placeholderNodeIds.has(edge.target)
      );
      
      return {
        nodes: filteredNodes,
        edges: filteredEdges,
      };
    });
  },

  addNoteNode: (position) => {
    const existingNodes = get().nodes;
    const noteCount = existingNodes.filter(n => n.data.type === "note").length;
    const defaultPosition = position || { x: 200 + noteCount * 50, y: 200 + noteCount * 50 };
    
    const newNode: Node<IdeationNodeData> = {
      id: `note-${Date.now()}-${noteCount}`,
      type: "ideation",
      position: defaultPosition,
      draggable: true,
      data: {
        id: `note-${Date.now()}-${noteCount}`,
        type: "note",
        content: "Click to add your note...",
        title: "Sticky Note",
        tags: [],
        isFavorite: false,
        isEditing: true,
      },
    };

    set((state) => ({
      nodes: [...state.nodes, newNode],
    }));

    return newNode;
  },

  autoLayout: () => {
    const { nodes, edges } = get();
    const layouted = getLayoutedElements(nodes, edges);
    set({
      nodes: layouted.nodes,
      edges: layouted.edges,
    });
  },

  // State synchronization
  loadBoardState: (nodes, edges) => {
    set({ nodes, edges });
  },

  setNodes: (nodes) => {
    set({ nodes });
  },

  setEdges: (edges) => {
    set({ edges });
  },

  clearBoard: () => {
    set({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      previewNode: null,
      selectedItems: new Set(),
    });
  },
}));