import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Share2, Download, Copy, ExternalLink } from "lucide-react";
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';
import { useAuditStore } from '../store/auditStore';
import { useAuditActions } from '../logic/useAuditActions';

export function AuditActions() {
  const { 
    currentAudit, 
    currentAuditShareUrl, 
    showSharePopup, 
    setShowSharePopup 
  } = useAuditStore();
  
  const { 
    handleCopyShareLink, 
    handleOpenShareLink, 
    handleDownload 
  } = useAuditActions();

  // Don't show actions if no audit or no share URL
  if (!currentAuditShareUrl || !currentAudit) {
    return null;
  }

  const isProcessing = currentAudit?.status === Status316Enum.PROCESSING;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          disabled={isProcessing}
          className="h-10 w-10 p-0 hover:bg-blue-50 hover:border-blue-300 transition-colors"
          title="Audit actions"
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleCopyShareLink}>
          <Copy className="mr-2 h-4 w-4" />
          Copy share link
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleOpenShareLink}>
          <ExternalLink className="mr-2 h-4 w-4" />
          Open in new tab
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleDownload}>
          <Download className="mr-2 h-4 w-4" />
          Download PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}