import React from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface SyncButtonProps {
  isSyncing: boolean;
  onSync: () => void;
  className?: string;
}

const SyncButton: React.FC<SyncButtonProps> = ({ isSyncing, onSync, className }) => {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onSync}
      disabled={isSyncing}
      className={className}
    >
      {isSyncing ? (
        <>
          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          Syncing...
        </>
      ) : (
        <>
          <RefreshCw className="h-4 w-4 mr-2" />
          Sync Posts
        </>
      )}
    </Button>
  );
};

export default SyncButton; 