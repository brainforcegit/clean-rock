import React, { useRef, useCallback } from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { History, Target, Star } from "lucide-react";
import { GMBAudit } from '@/lib/api/generated/models/GMBAudit';
import { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { Status316Enum } from '@/lib/api/generated/models/Status316Enum';
import { useAuditStore } from '../store/auditStore';

interface AuditHistoryProps {
  auditHistory: GMBAudit[];
  currentAudit: AuditResult | null;
  handleSelectAudit: (audit: GMBAudit) => void;
}

function AuditHistoryComponent({ 
  auditHistory, 
  currentAudit, 
  handleSelectAudit 
}: AuditHistoryProps) {
  const { 
    showAuditHistory, 
    setShowAuditHistory, 
    showAllAudits, 
    setShowAllAudits 
  } = useAuditStore();
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollPositionRef = useRef<number>(0);
  
  // Save scroll position before re-render
  const saveScrollPosition = useCallback(() => {
    if (scrollContainerRef.current) {
      scrollPositionRef.current = scrollContainerRef.current.scrollTop;
    }
  }, []);
  
  // Restore scroll position after re-render
  React.useEffect(() => {
    if (scrollContainerRef.current && scrollPositionRef.current > 0) {
      scrollContainerRef.current.scrollTop = scrollPositionRef.current;
    }
  });

  // Show audit history if we have any audits OR if there's a current audit being processed
  if (auditHistory.length === 0 && !currentAudit) {
    return null;
  }

  return (
    <div className="border rounded-lg bg-white">
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50"
        onClick={() => setShowAuditHistory(!showAuditHistory)}
        role="button"
        tabIndex={0}
        aria-expanded={showAuditHistory}
        aria-controls="audit-history-content"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setShowAuditHistory(!showAuditHistory);
          }
        }}
      >
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-gray-600" />
          <h4 className="font-medium text-gray-900">Audit History</h4>
          <Badge variant="secondary" className="text-xs">
            {auditHistory.length} audit{auditHistory.length === 1 ? '' : 's'}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">
            {showAuditHistory ? 'Hide' : 'Show'}
          </span>
          <div className={`transform transition-transform ${showAuditHistory ? 'rotate-180' : ''}`}>
            <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>

      {showAuditHistory && (
        <div id="audit-history-content" className="border-t p-4">
          <div 
            ref={scrollContainerRef}
            onScroll={saveScrollPosition}
            className={`space-y-2 overflow-y-auto ${showAllAudits ? 'max-h-96' : 'max-h-48'}`}>
            {auditHistory.slice(0, showAllAudits ? undefined : 5).map((audit) => (
              <div
                key={audit.id}
                className={`audit-history-item flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                  currentAudit?.audit_id === audit.id
                    ? 'border-purple-500 bg-purple-50'
                    : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                }`}
                onClick={() => handleSelectAudit(audit)}
                role="button"
                tabIndex={0}
                aria-label={`View audit from ${new Date(audit.created_at).toLocaleDateString()}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectAudit(audit);
                  }
                }}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col">
                      <div className="text-sm font-medium">
                        {new Date(audit.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(audit.created_at).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          audit.status === Status316Enum.COMPLETED 
                            ? "default" 
                            : audit.status === Status316Enum.FAILED 
                              ? "destructive" 
                              : "secondary"
                        }
                        className="text-xs"
                      >
                        {audit.status || 'pending'}
                      </Badge>
                    </div>
                  </div>

                  {/* Key Metrics Preview - Only show for currently selected audit */}
                  {audit.status === Status316Enum.COMPLETED && currentAudit?.audit_id === audit.id && (
                    <div className="flex items-center gap-4 text-xs text-gray-600">
                      <div className="flex items-center gap-1">
                        <Target className="h-3 w-3" />
                        <span>Position: {currentAudit?.ranking_data?.current_ranking || 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3" />
                        <span>Rating: {
                          currentAudit?.review_stats?.average_rating
                            ? currentAudit.review_stats.average_rating.toFixed(1)
                            : 'N/A'
                        }</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                        <span className="font-medium">Current</span>
                      </div>
                    </div>
                  )}

                  {/* Show "Click to view details" for other completed audits */}
                  {audit.status === Status316Enum.COMPLETED && currentAudit?.audit_id !== audit.id && (
                    <div className="text-xs text-gray-500 italic">
                      Click to view details
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          {auditHistory.length > 5 && (
            <div className="text-center mt-3">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => setShowAllAudits(!showAllAudits)}
              >
                {showAllAudits ? 'Show Less' : `View All ${auditHistory.length} Audits`}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export const AuditHistory = React.memo(AuditHistoryComponent);