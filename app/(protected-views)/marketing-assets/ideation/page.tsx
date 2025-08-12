"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { ReactFlow, Background, Controls, MiniMap, useNodesState, useEdgesState, addEdge, Node, Edge, Connection } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Copy, Download, ExternalLink, Trash2 } from "lucide-react";
import { useIdeationStore } from "./store/ideationStore";
import { IdeationNode } from "./components/IdeationNode";
import { ContentPreviewModal } from "./components/ContentPreviewModal";
import { BoardSelector } from "./components/BoardSelector";
import { ViewToggle } from "./components/ViewToggle";
import { GridView } from "./components/GridView";
import { ListView } from "./components/ListView";
import { SearchFilter } from "./components/SearchFilter";
import { SourceFilter, type SourceFilterType } from "./components/SourceFilter";
import { ProgressSidebar } from "./components/ProgressSidebar";
import { useToast } from "@/components/hooks/use-toast";
import { Doc, Id } from "@/convex/_generated/dataModel";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const nodeTypes = {
  ideation: IdeationNode,
};

export default function IdeationPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const sourceIdFromUrl = searchParams.get("sourceId");
  
  const { 
    currentBoardId,
    setCurrentBoard,
    boards,
    setBoards,
    viewMode,
    setViewMode,
    searchTerm,
    setSearchTerm,
    selectedTags,
    setSelectedTags,
    showFavoritesOnly,
    setShowFavoritesOnly,
    selectedItems,
    toggleItemSelection,
    selectAllItems,
    clearSelection,
    nodes: storeNodes, 
    edges: storeEdges, 
    addSourceToCanvas, 
    previewNode, 
    setPreviewNode,
    updateNode,
    loadBoardState,
    setNodes: setStoreNodes,
    setEdges: setStoreEdges,
    clearBoard,
  } = useIdeationStore();
  
  const [nodes, setNodes, onNodesChange] = useNodesState(storeNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(storeEdges);
  const [isSaving, setIsSaving] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<SourceFilterType>("all");
  const [boardLoaded, setBoardLoaded] = useState(false);
  const lastSavedStateRef = useRef<string>("");
  
  // Handle node changes - let React Flow update first, then sync to store
  const handleNodesChange = useCallback(
    (changes: any) => {
      // Let React Flow apply the changes first
      onNodesChange(changes);
      
      // Check if we need to sync to store
      const needsSync = changes.some((change: any) => 
        // Sync position changes when dragging ends
        (change.type === 'position' && change.dragging === false) ||
        // Sync when nodes are removed
        change.type === 'remove' ||
        // Sync dimension changes
        change.type === 'dimensions'
      );
      
      if (needsSync) {
        // Use setTimeout to ensure React Flow has updated its internal state
        setTimeout(() => {
          setNodes((currentNodes) => {
            try {
              // Now currentNodes has the updated state
              setStoreNodes(currentNodes);
            } catch (error) {
              console.error("Error syncing nodes to store:", error);
              toast({
                title: "Sync error",
                description: "There was a problem saving your changes.",
                variant: "destructive",
              });
            }
            return currentNodes;
          });
        }, 0);
      }
    },
    [onNodesChange, setNodes, setStoreNodes, toast]
  );
  
  // Handle edge changes - let React Flow update first, then sync to store
  const handleEdgesChange = useCallback(
    (changes: any) => {
      // Let React Flow apply the changes first
      onEdgesChange(changes);
      
      // For edge removals, sync to store
      const removeChange = changes.find((change: any) => change.type === 'remove');
      if (removeChange) {
        // Use setTimeout to ensure React Flow has updated its internal state
        setTimeout(() => {
          setEdges((currentEdges) => {
            // Now currentEdges has the edges after removal
            setStoreEdges(currentEdges);
            return currentEdges;
          });
        }, 0);
      }
    },
    [onEdgesChange, setEdges, setStoreEdges]
  );

  // Convex queries and mutations
  const userBoards = useQuery(
    api.boards.getBoardsByOwner,
    user?.email ? { ownerEmail: user.email } : "skip"
  );
  
  const getOrCreateDefaultBoard = useMutation(api.boards.getOrCreateDefaultBoard);
  const createBoard = useMutation(api.boards.createBoard);
  const updateBoard = useMutation(api.boards.updateBoard);
  const deleteBoard = useMutation(api.boards.deleteBoard);
  const saveBoardState = useMutation(api.boards.saveBoardState);
  const updateBoardItem = useMutation(api.boards.updateBoardItem);
  
  const boardItems = useQuery(
    api.boards.getBoardItems,
    currentBoardId ? { boardId: currentBoardId } : "skip"
  );
  
  const boardEdges = useQuery(
    api.boards.getBoardEdges,
    currentBoardId ? { boardId: currentBoardId } : "skip"
  );
  
  const sources = useQuery(
    api.sources.getSourcesByOwner,
    user?.email ? { ownerEmail: user.email } : "skip"
  );

  const allJobs = useQuery(
    api.jobs.getJobsByOwner,
    user?.email ? { ownerEmail: user.email } : "skip"
  );

  const onConnect = useCallback(
    (params: Connection) => {
      const newEdge = {
        id: `e-${params.source}-${params.target}`,
        source: params.source!,
        target: params.target!,
        sourceHandle: params.sourceHandle || null,
        targetHandle: params.targetHandle || null,
        animated: true,
        type: 'default',
      };
      setEdges((eds) => {
        const updatedEdges = [...eds, newEdge];
        // Also update the store with the updated edges
        setStoreEdges(updatedEdges);
        return updatedEdges;
      });
    },
    [setEdges, setStoreEdges]
  );
  
  // Initialize board on mount
  useEffect(() => {
    if (user?.email && userBoards !== undefined) {
      setBoards(userBoards);
      
      if (!currentBoardId) {
        if (userBoards.length === 0) {
          // Create default board
          getOrCreateDefaultBoard({ ownerEmail: user.email }).then((board) => {
            if (board) {
              setCurrentBoard(board._id);
            }
          });
        } else {
          // Select default or first
          const defaultBoard = userBoards.find((b: Doc<"boards">) => b.isDefault) || userBoards[0];
          setCurrentBoard(defaultBoard._id);
        }
      }
    }
  }, [user, userBoards, currentBoardId, getOrCreateDefaultBoard, setCurrentBoard, setBoards]);
  
  // Derive if source from URL has been added
  const isSourceFromUrlAdded = sourceIdFromUrl && storeNodes.some(
    node => node.data.sourceId === sourceIdFromUrl
  );
  
  // Handle sourceId from URL parameter
  useEffect(() => {
    if (sourceIdFromUrl && sources && currentBoardId && !isSourceFromUrlAdded) {
      const sourceToAdd = sources.find((s: Doc<"sources">) => s._id === sourceIdFromUrl);
      if (sourceToAdd) {
        addSourceToCanvas(sourceToAdd);
        toast({
          title: "Source added",
          description: "Source added to your ideation canvas.",
        });
      }
    }
  }, [sourceIdFromUrl, sources, currentBoardId, isSourceFromUrlAdded, toast, addSourceToCanvas]);

  // Load board state from Convex
  useEffect(() => {
    if (boardItems && boardEdges) {
      const loadedNodes = boardItems.map((item: Doc<"boardItems">) => {
        // Check if this is a placeholder node by checking metadata
        const isPlaceholder = item.type === "placeholder" || item.metadata?.jobId;
        
        return {
          id: item.nodeId,
          type: "ideation" as const,
          position: item.position,
          draggable: true,
          data: {
            id: item.nodeId,
            type: item.type,
            content: item.content,
            title: item.title,
            sourceId: item.sourceId,
            assetId: item.assetId,
            parentNodeId: item.parentNodeId,
            templateUsed: item.templateUsed,
            promptUsed: item.promptUsed,
            tags: item.tags,
            isFavorite: item.isFavorite,
            metadata: item.metadata,
            // Restore placeholder-specific fields from metadata
            ...(isPlaceholder && item.metadata?.jobId ? {
              isPlaceholder: true,
              jobId: item.metadata.jobId,
              expectedCount: item.metadata.expectedCount,
              generationStatus: item.metadata.generationStatus || "queued",
            } : {}),
          },
        };
      });
      
      const loadedEdges = boardEdges.map((edge: Doc<"boardEdges">) => ({
        id: edge.edgeId,
        source: edge.source,
        target: edge.target,
        animated: edge.animated || false,
        type: 'default',
      }));
      
      loadBoardState(loadedNodes, loadedEdges);
    }
  }, [boardItems, boardEdges, loadBoardState]);


  // Sync from store to React Flow when store updates
  useEffect(() => {
    setNodes((currentNodes) => {
      // If store is empty (cleared), clear React Flow nodes
      if (storeNodes.length === 0) {
        return [];
      }
      
      // If it's initial load or significant change in node count
      if (currentNodes.length === 0 || Math.abs(currentNodes.length - storeNodes.length) > 0) {
        return storeNodes;
      }
      
      // Otherwise, only update node data (preserve positions from React Flow)
      return currentNodes.map(node => {
        const storeNode = storeNodes.find(n => n.id === node.id);
        if (storeNode) {
          return {
            ...node,
            data: storeNode.data
          };
        }
        return node;
      });
    });
  }, [storeNodes, setNodes]);

  useEffect(() => {
    // Always sync edges from store to React Flow
    // This handles both adding new edges and clearing all edges
    setEdges(storeEdges);
  }, [storeEdges, setEdges]);
  
  // Mark board as loaded when items are loaded
  useEffect(() => {
    if (boardItems !== undefined && boardEdges !== undefined) {
      setBoardLoaded(true);
    }
  }, [boardItems, boardEdges]);
  
  // Reset board loaded when switching boards
  useEffect(() => {
    setBoardLoaded(false);
  }, [currentBoardId]);
  
  // Auto-save board state with improved reliability
  useEffect(() => {
    if (!currentBoardId || !user?.email || isSaving || !boardLoaded) return;
    
    // Don't skip save for empty boards - allow clearing
    // Create a string representation of current state to check for changes
    const currentState = JSON.stringify({
      nodes: nodes.map(n => ({ id: n.id, position: n.position, data: n.data })),
      edges: edges.map(e => ({ id: e.id, source: e.source, target: e.target }))
    });
    
    // Skip save if nothing has changed
    if (currentState === lastSavedStateRef.current) {
      return;
    }
    
    // Reduce save delay to 1 second for better responsiveness
    const saveTimer = setTimeout(() => {
      setIsSaving(true);
      
      // Save all nodes including placeholders
      saveBoardState({
        boardId: currentBoardId,
        ownerEmail: user.email,
        nodes: nodes.map(node => ({
          nodeId: node.id,
          type: node.data.type,
          content: node.data.content,
          title: node.data.title,
          position: node.position,
          sourceId: node.data.sourceId,
          assetId: node.data.assetId,
          parentNodeId: node.data.parentNodeId,
          templateUsed: node.data.templateUsed,
          promptUsed: node.data.promptUsed,
          tags: node.data.tags,
          isFavorite: node.data.isFavorite,
          metadata: {
            ...node.data.metadata,
            // Store placeholder-specific fields in metadata
            ...(node.data.isPlaceholder ? {
              isPlaceholder: true,
              jobId: node.data.jobId,
              expectedCount: node.data.expectedCount,
              generationStatus: node.data.generationStatus,
              format: node.data.metadata?.format,
            } : {}),
            // Store note-specific fields
            ...(node.data.type === "note" ? {
              color: node.data.color,
            } : {}),
          },
        })),
        edges: edges.map(edge => ({
          edgeId: edge.id,
          source: edge.source,
          target: edge.target,
          animated: edge.animated || false,
        })),
      }).then(() => {
        // Update last saved state on successful save
        lastSavedStateRef.current = currentState;
      }).catch((error) => {
        console.error("Auto-save failed:", error);
        // Don't show error toast for auto-save failures as it would be annoying
        // Just log the error for debugging
      }).finally(() => {
        setIsSaving(false);
      });
    }, 1000); // Reduced save delay to 1 second for better responsiveness
    
    return () => clearTimeout(saveTimer);
  }, [nodes, edges, currentBoardId, user?.email, saveBoardState, isSaving, boardLoaded]);

  const handleAddSource = (source: Doc<"sources">) => {
    addSourceToCanvas(source);
  };
  
  const handleBoardChange = (boardId: Id<"boards">) => {
    setCurrentBoard(boardId);
  };
  
  const handleCreateBoard = async (name: string, description?: string) => {
    if (!user?.email) return;
    
    try {
      const boardId = await createBoard({
        ownerEmail: user.email,
        name,
        description,
      });
      
      // Refresh boards list - will happen automatically via useQuery
      setCurrentBoard(boardId);
      
      toast({
        title: "Board created",
        description: `Created "${name}" board.`,
      });
    } catch (error) {
      toast({
        title: "Create failed",
        description: "Try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleUpdateBoard = async (boardId: Id<"boards">, name: string, description?: string) => {
    try {
      await updateBoard({ boardId, name, description });
      
      // Boards will refresh automatically via useQuery
      
      toast({
        title: "Board updated",
        description: "Changes saved.",
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: "Try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleDeleteBoard = async (boardId: Id<"boards">) => {
    try {
      await deleteBoard({ boardId });
      
      // Switch to another board if current was deleted
      if (currentBoardId === boardId && userBoards && userBoards.length > 1) {
        const remainingBoards = userBoards.filter((b: Doc<"boards">) => b._id !== boardId);
        if (remainingBoards.length > 0) {
          setCurrentBoard(remainingBoards[0]._id);
        }
      }
      
      toast({
        title: "Board deleted",
        description: "Board removed.",
      });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: "Try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleItemFavorite = async (nodeId: string, isFavorite: boolean) => {
    // Update local state
    updateNode(nodeId, { isFavorite });
    
    // Update in Convex if we have the board item
    if (currentBoardId && boardItems) {
      const item = boardItems.find((i: Doc<"boardItems">) => i.nodeId === nodeId);
      if (item) {
        await updateBoardItem({ itemId: item._id, isFavorite });
      }
    }
  };
  
  const handleBulkCopy = async () => {
    const selectedNodes = nodes.filter(n => selectedItems.has(n.id));
    const content = selectedNodes.map(n => n.data.content).join("\n\n---\n\n");
    
    try {
      await navigator.clipboard.writeText(content);
      toast({
        title: "Copied",
        description: `Copied ${selectedNodes.length} items.`,
      });
      clearSelection();
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleClearBoard = () => {
    clearBoard();
    toast({
      title: "Board cleared",
      description: "All items have been removed from the board.",
    });
  };
  
  // Filter nodes based on search and filters
  const filteredNodes = useMemo(() => {
    let filtered = storeNodes;
    
    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(node => 
        node.data.content.toLowerCase().includes(searchLower) ||
        node.data.title?.toLowerCase().includes(searchLower) ||
        node.data.tags?.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }
    
    // Tag filter
    if (selectedTags.length > 0) {
      filtered = filtered.filter(node =>
        selectedTags.some(tag => node.data.tags?.includes(tag))
      );
    }
    
    // Favorites filter
    if (showFavoritesOnly) {
      filtered = filtered.filter(node => node.data.isFavorite);
    }
    
    return filtered;
  }, [storeNodes, searchTerm, selectedTags, showFavoritesOnly]);
  
  // Get all unique tags
  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    storeNodes.forEach(node => {
      node.data.tags?.forEach(tag => tags.add(tag));
    });
    return Array.from(tags).sort();
  }, [storeNodes]);
  
  // Filter sources based on source filter
  const filteredSources = useMemo(() => {
    if (!sources) return [];
    
    switch (sourceFilter) {
      case "source":
        return sources.filter((s: Doc<"sources">) => !s.metadata?.isGenerated);
      case "generated":
        return sources.filter((s: Doc<"sources">) => s.metadata?.isGenerated);
      default:
        return sources;
    }
  }, [sources, sourceFilter]);

  if (!user) {
    return (
      <div className="container mx-auto py-8 px-4">
        <p>Please sign in to use the ideation studio.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="border-b bg-background relative">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <BoardSelector
              boards={userBoards || []}
              currentBoardId={currentBoardId}
              onBoardChange={handleBoardChange}
              onCreateBoard={handleCreateBoard}
              onUpdateBoard={handleUpdateBoard}
              onDeleteBoard={handleDeleteBoard}
            />
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={nodes.length === 0}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Clear Board
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear board?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove all {nodes.length} items from the current board. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleClearBoard}>Clear Board</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <ViewToggle
              currentView={viewMode}
              onViewChange={setViewMode}
            />
            <Link href="/marketing-assets/crm">
              <Button variant="outline" size="sm">
                <ExternalLink className="h-4 w-4 mr-2" />
                View CRM
              </Button>
            </Link>
          </div>
          
          <div className="flex items-center gap-4">
            <SearchFilter
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedTags={selectedTags}
              onTagsChange={setSelectedTags}
              showFavoritesOnly={showFavoritesOnly}
              onFavoritesChange={setShowFavoritesOnly}
              availableTags={availableTags}
              itemCount={storeNodes.length}
              filteredCount={filteredNodes.length}
            />
            
            {viewMode === "canvas" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const { addNoteNode } = useIdeationStore.getState();
                  addNoteNode();
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Note
              </Button>
            )}
          </div>
        </div>
        
        {/* Saving indicator - positioned absolutely */}
        {isSaving && (
          <div className="absolute bottom-2 right-4 flex items-center gap-2 text-xs text-muted-foreground bg-background/90 backdrop-blur px-2 py-1 rounded">
            <Loader2 className="h-3 w-3 animate-spin" />
            Saving...
          </div>
        )}
      </div>
      
      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {viewMode === "canvas" ? (
          <div className="flex h-full">
            {/* Left Sidebar - Sources */}
            <div className="w-64 border-r bg-background p-4">
              <h3 className="mb-4 text-sm font-semibold">Your Sources</h3>
              <div className="mb-4">
                <SourceFilter value={sourceFilter} onChange={setSourceFilter} />
              </div>
              <ScrollArea className="h-[calc(100vh-200px)]">
                {filteredSources === undefined ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : filteredSources.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No sources found</p>
                ) : (
                  <div className="space-y-2">
                    {filteredSources.map((source: Doc<"sources">) => (
                      <Card
                        key={source._id}
                        className="cursor-pointer hover:bg-accent transition-colors"
                        onClick={() => handleAddSource(source)}
                      >
                        <CardHeader className="p-3">
                          <CardTitle className="text-sm line-clamp-2">
                            {source.metadata?.title || "Untitled Source"}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-3 pt-0">
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {source.content?.slice(0, 100) || source.metadata?.description || "No preview"}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>

            {/* Canvas */}
            <div className="flex-1">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={handleNodesChange}
                onEdgesChange={handleEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                nodesDraggable={true}
                nodesConnectable={true}
                elementsSelectable={true}
                fitView
                proOptions={{ hideAttribution: true }}
              >
                <Background />
                <Controls />
                <MiniMap />
              </ReactFlow>
            </div>
            
            {/* Right Panel - Progress and History */}
            <ProgressSidebar />
          </div>
        ) : viewMode === "grid" ? (
          <GridView
            items={filteredNodes.map(n => n.data)}
            selectedItems={selectedItems}
            onItemSelect={toggleItemSelection}
            onItemPreview={setPreviewNode}
            onItemFavorite={handleItemFavorite}
            onBulkCopy={handleBulkCopy}
          />
        ) : (
          <ListView
            items={filteredNodes.map(n => n.data)}
            selectedItems={selectedItems}
            onItemSelect={toggleItemSelection}
            onItemPreview={setPreviewNode}
            onItemFavorite={handleItemFavorite}
            onBulkCopy={handleBulkCopy}
            onSelectAll={selectAllItems}
          />
        )}
      </div>
      
      {/* Preview Modal */}
      <ContentPreviewModal
        isOpen={!!previewNode}
        onClose={() => setPreviewNode(null)}
        nodeData={previewNode}
      />
    </div>
  );
}