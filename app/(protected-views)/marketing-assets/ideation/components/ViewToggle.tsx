import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Grid3X3, List, GitBranch } from "lucide-react";
import { ViewMode } from "../store/ideationStore";

interface ViewToggleProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
}

export function ViewToggle({ currentView, onViewChange }: ViewToggleProps) {
  return (
    <Tabs value={currentView} onValueChange={(value) => onViewChange(value as ViewMode)}>
      <TabsList>
        <TabsTrigger value="canvas" className="flex items-center gap-2">
          <GitBranch className="h-4 w-4" />
          Canvas
        </TabsTrigger>
        <TabsTrigger value="grid" className="flex items-center gap-2">
          <Grid3X3 className="h-4 w-4" />
          Grid
        </TabsTrigger>
        <TabsTrigger value="list" className="flex items-center gap-2">
          <List className="h-4 w-4" />
          List
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}