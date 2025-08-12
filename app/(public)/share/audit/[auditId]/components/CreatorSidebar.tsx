import { motion } from 'framer-motion';
import { User, Mail, Award, Check, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MapPreview } from "./MapPreview";
import type { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { useState } from 'react';
import { auditTheme } from '@/lib/styles/audit-theme';

interface CreatorSidebarProps {
  auditData: AuditResult;
}

export const CreatorSidebar = ({ auditData }: CreatorSidebarProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const creatorName = (auditData as any)?.audit_metadata?.generated_by || 'SEO Professional';
  const creatorEmail = (auditData as any)?.audit_metadata?.generated_by_email || '';
  const createdDate = auditData.created_at 
    ? new Date(auditData.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : 'Recently';

  const handleBookConsult = async () => {
    if (creatorEmail) {
      try {
        await navigator.clipboard.writeText(creatorEmail);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy email:', err);
        // Fallback to mailto if clipboard fails
        window.location.href = `mailto:${creatorEmail}?subject=SEO Consultation Request&body=Hi ${creatorName},%0D%0A%0D%0AI saw the audit you created and would like to discuss SEO services for my business.%0D%0A%0D%0AThank you!`;
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      className={`${auditTheme.components.card} overflow-hidden`}
    >
      {/* Map Cover with Gradient Overlay */}
      <div className="relative h-40">
        <MapPreview business={auditData} />
        {/* Gradient Overlay to blend with card background */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white"></div>
      </div>

      {/* User Details Below Map */}
      <div className="px-4 pt-4 pb-3 -mt-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="relative flex-shrink-0">
            <div className="w-14 h-14 bg-primary-600 rounded-full flex items-center justify-center shadow-sm">
              <User className="h-7 w-7 text-white" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg text-neutral-900 leading-tight">{creatorName}</h3>
            <p className="text-sm text-neutral-600 mt-0.5 print-show-text-xs">Local SEO Specialist</p>
            {creatorEmail && (
              <p className="text-xs text-neutral-500 flex items-center gap-1 mt-1 print-show-text-xs">
                <Mail className="h-3 w-3 flex-shrink-0" />
                <span className="truncate">{creatorEmail}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-neutral-200">
        <div className="space-y-3">
          <div>
            <h4 className="font-medium text-sm text-neutral-900 mb-1">About This Audit</h4>
            <p className="text-xs text-neutral-600 leading-relaxed">
              This comprehensive audit was specially created by {creatorName} for your business on {createdDate}.
            </p>
          </div>
          
          <div className="bg-primary-50 rounded-lg p-3 print-avoid-break">
            <h5 className="font-medium text-sm text-neutral-900 mb-2 flex items-center gap-2">
              <Award className="h-4 w-4 text-primary-600" />
              What's Included
            </h5>
            <ul className="space-y-1 text-xs text-neutral-700 print-show-text-xs">
              <li className="flex items-center gap-2">
                <Check className="h-3 w-3 text-primary-600" />
                GMB Profile Analysis
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3 w-3 text-primary-600" />
                Review Management Audit
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3 w-3 text-primary-600" />
                Citations Analysis
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3 w-3 text-primary-600" />
                Revenue Impact Assessment
              </li>
            </ul>
          </div>
        </div>
      </div>


      <div className="p-4 bg-neutral-50 border-t border-neutral-200 print-hidden">
        <div className="text-center">
          <h4 className="font-semibold text-sm text-neutral-900 mb-1">Ready to Improve Your Rankings?</h4>
          <p className="text-xs text-neutral-600 mb-3">
            Get personalized SEO strategy and implementation support.
          </p>
          <Button 
            onClick={handleBookConsult}
            className="w-full bg-primary-600 hover:bg-primary-700 text-white text-sm"
          >
            {isCopied ? (
              <>
                <Check className="h-4 w-4 mr-2" />
                Email Copied!
              </>
            ) : (
              <>
                <Calendar className="h-4 w-4 mr-2" />
                Book a Consult
              </>
            )}
          </Button>
        </div>
      </div>
    </motion.div>
  );
};