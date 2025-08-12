import React from 'react';
import { CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Search, Loader2, Share2, Copy, ExternalLink } from "lucide-react";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';
import { useAuditStore } from '../store/auditStore';
import { useAuditActions } from '../logic/useAuditActions';
import { auditTheme } from '@/lib/styles/audit-theme';

interface AuditHeaderProps {
  business: UnifiedBusiness;
  currentAudit: AuditResult | null;
  isRunningAudit: boolean;
  hasAuditReport: boolean;
  handleRunAudit: (business: UnifiedBusiness | null) => void;
}

function AuditHeaderComponent({
  business,
  currentAudit,
  isRunningAudit,
  hasAuditReport,
  handleRunAudit
}: AuditHeaderProps) {
  const { 
    currentAuditShareUrl 
  } = useAuditStore();
  
  const { 
    handleCopyShareLink, 
    handleOpenShareLink 
  } = useAuditActions();

  const isProcessing = currentAudit?.status === Status316Enum.PROCESSING;
  const showShareActions = currentAuditShareUrl && currentAudit;

  return (
    <div className="flex items-center justify-between">
      <div>
        <CardTitle className="flex items-center gap-2 text-base text-neutral-900">
          <Search className="h-4 w-4 text-primary-600" />
          Local SEO Audit Tool
        </CardTitle>
        <CardDescription className="text-xs text-neutral-600">
          Comprehensive analysis of your latest reviews and their impact on local rankings
        </CardDescription>
      </div>
      <div className="flex gap-2">
        {showShareActions && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                disabled={isProcessing}
                className="text-sm"
              >
                <Share2 className="mr-2 h-4 w-4" />
                Share Audit
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleCopyShareLink}>
                <Copy className="mr-2 h-4 w-4" />
                Copy Link
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleOpenShareLink}>
                <ExternalLink className="mr-2 h-4 w-4" />
                Open in New Tab
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button
          onClick={() => handleRunAudit(business)}
          disabled={isRunningAudit || currentAudit?.status === Status316Enum.PROCESSING}
          variant="default"
          className="bg-primary-600 hover:bg-primary-700 text-sm"
        >
          {isRunningAudit ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Scanning...
            </>
          ) : (
            <>
              <Search className="mr-2 h-4 w-4" />
              {hasAuditReport ? 'Run Audit Again' : 'Run Audit'}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

export const AuditHeader = React.memo(AuditHeaderComponent);