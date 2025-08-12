import { motion } from 'framer-motion';
import { Building, MapPin } from "lucide-react";
import type { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { auditTheme } from '@/lib/styles/audit-theme';

interface BusinessHeaderProps {
  auditData: AuditResult;
}

export const BusinessHeader = ({ auditData }: BusinessHeaderProps) => {
  const businessName = auditData.business_info?.name || auditData.business_name || 'Business';
  const businessAddress = auditData.business_info?.address || '';

  return (
    <motion.div 
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`${auditTheme.components.card} p-4`}
    >
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary-50 rounded-lg">
          <Building className="h-5 w-5 text-primary-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-neutral-900">{businessName}</h1>
          <p className="text-neutral-600 text-sm flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {businessAddress}
          </p>
        </div>
      </div>
    </motion.div>
  );
};