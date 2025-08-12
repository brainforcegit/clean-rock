import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Check, Loader2 } from "lucide-react";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';

interface AuditEmptyStateProps {
  business: UnifiedBusiness;
  currentAudit: AuditResult | null;
  isRunningAudit: boolean;
  hasAuditReport: boolean;
  handleRunAudit: (business: UnifiedBusiness | null) => void;
}

export function AuditEmptyState({
  business,
  currentAudit,
  isRunningAudit,
  hasAuditReport,
  handleRunAudit
}: AuditEmptyStateProps) {
  return (
    <Card className="border-0 shadow-none">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5 text-blue-600" />
              Local SEO Audit Tool
            </CardTitle>
            <CardDescription>
              Comprehensive analysis of your latest reviews and their impact on local rankings
            </CardDescription>
          </div>
          <Button
            onClick={() => handleRunAudit(business)}
            disabled={isRunningAudit || currentAudit?.status === Status316Enum.PROCESSING}
            variant="default"
            className="bg-blue-600 hover:bg-blue-700"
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
      </CardHeader>
      <CardContent>
        <div className="text-center py-8">
          <Search className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">Run Local SEO Audit</h3>
          <p className="text-gray-500 mb-4">
            Get a comprehensive analysis of your recent reviews and their impact on local search rankings.
          </p>
          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-6">
            <div className="flex items-center">
              <Check className="h-4 w-4 mr-2 text-green-500" />
              Review analytics
            </div>
            <div className="flex items-center">
              <Check className="h-4 w-4 mr-2 text-green-500" />
              Revenue impact analysis
            </div>
            <div className="flex items-center">
              <Check className="h-4 w-4 mr-2 text-green-500" />
              Ranking performance
            </div>
            <div className="flex items-center">
              <Check className="h-4 w-4 mr-2 text-green-500" />
              Shareable reports
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}