import { useState } from "react";
import { Plus, ChevronDown, Edit2, Trash2, Check, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Doc, Id } from "@/convex/_generated/dataModel";
import { useIdeationStore } from "../store/ideationStore";
import { Badge } from "@/components/ui/badge";

interface BoardSelectorProps {
  boards: Doc<"boards">[];
  currentBoardId: Id<"boards"> | null;
  onBoardChange: (boardId: Id<"boards">) => void;
  onCreateBoard: (name: string, description?: string) => void;
  onUpdateBoard: (boardId: Id<"boards">, name: string, description?: string) => void;
  onDeleteBoard: (boardId: Id<"boards">) => void;
}

export function BoardSelector({
  boards,
  currentBoardId,
  onBoardChange,
  onCreateBoard,
  onUpdateBoard,
  onDeleteBoard,
}: BoardSelectorProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState<Doc<"boards"> | null>(null);
  const [newBoardName, setNewBoardName] = useState("");
  const [newBoardDescription, setNewBoardDescription] = useState("");
  const [isRenaming, setIsRenaming] = useState<Id<"boards"> | null>(null);
  const [renamingValue, setRenamingValue] = useState("");

  const currentBoard = boards.find(b => b._id === currentBoardId);

  const handleCreateBoard = () => {
    if (newBoardName.trim()) {
      onCreateBoard(newBoardName.trim(), newBoardDescription.trim());
      setNewBoardName("");
      setNewBoardDescription("");
      setIsCreateDialogOpen(false);
    }
  };

  const handleEditBoard = () => {
    if (editingBoard && newBoardName.trim()) {
      onUpdateBoard(editingBoard._id, newBoardName.trim(), newBoardDescription.trim());
      setEditingBoard(null);
      setNewBoardName("");
      setNewBoardDescription("");
      setIsEditDialogOpen(false);
    }
  };

  const handleStartRename = (e: React.MouseEvent, board: Doc<"boards">) => {
    e.stopPropagation();
    setIsRenaming(board._id);
    setRenamingValue(board.name);
  };

  const handleRename = (boardId: Id<"boards">) => {
    if (renamingValue.trim() && renamingValue.trim() !== boards.find(b => b._id === boardId)?.name) {
      onUpdateBoard(boardId, renamingValue.trim());
    }
    setIsRenaming(null);
    setRenamingValue("");
  };

  const handleDelete = (e: React.MouseEvent, boardId: Id<"boards">) => {
    e.stopPropagation();
    if (boards.length > 1) {
      onDeleteBoard(boardId);
    }
  };

  const openEditDialog = (e: React.MouseEvent, board: Doc<"boards">) => {
    e.stopPropagation();
    setEditingBoard(board);
    setNewBoardName(board.name);
    setNewBoardDescription(board.description || "");
    setIsEditDialogOpen(true);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="min-w-[200px] justify-between">
            <span className="truncate">
              {currentBoard?.name || "Select a board"}
            </span>
            <div className="flex items-center gap-1 ml-2">
              {currentBoard?.isDefault && (
                <Badge variant="secondary" className="text-xs px-1">
                  Default
                </Badge>
              )}
              <ChevronDown className="h-4 w-4" />
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[250px]">
          {boards.map((board) => (
            <DropdownMenuItem
              key={board._id}
              onClick={() => onBoardChange(board._id)}
              className="flex items-center justify-between group"
            >
              {isRenaming === board._id ? (
                <div className="flex items-center gap-2 flex-1" onClick={(e) => e.stopPropagation()}>
                  <Input
                    value={renamingValue}
                    onChange={(e) => setRenamingValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleRename(board._id);
                      } else if (e.key === "Escape") {
                        setIsRenaming(null);
                      }
                    }}
                    className="h-6 text-sm"
                    autoFocus
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6"
                    onClick={() => handleRename(board._id)}
                  >
                    <Check className="h-3 w-3" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6"
                    onClick={() => setIsRenaming(null)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 flex-1">
                    <span className={board._id === currentBoardId ? "font-semibold" : ""}>
                      {board.name}
                    </span>
                    {board.isDefault && (
                      <Badge variant="secondary" className="text-xs px-1">
                        Default
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      onClick={(e) => openEditDialog(e, board)}
                    >
                      <Edit2 className="h-3 w-3" />
                    </Button>
                    {boards.length > 1 && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 text-destructive"
                        onClick={(e) => handleDelete(e, board._id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </>
              )}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create new board
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Create Board Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Board</DialogTitle>
            <DialogDescription>
              Organize campaigns and ideas in boards.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Board Name</Label>
              <Input
                id="name"
                placeholder="e.g., Q1 Social Media Campaign"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newBoardName.trim()) {
                    handleCreateBoard();
                  }
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                placeholder="Add a description for this board..."
                value={newBoardDescription}
                onChange={(e) => setNewBoardDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateBoard} disabled={!newBoardName.trim()}>
              Create Board
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Board Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Board</DialogTitle>
            <DialogDescription>
              Edit board details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Board Name</Label>
              <Input
                id="edit-name"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newBoardName.trim()) {
                    handleEditBoard();
                  }
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description (optional)</Label>
              <Textarea
                id="edit-description"
                value={newBoardDescription}
                onChange={(e) => setNewBoardDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditBoard} disabled={!newBoardName.trim()}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}