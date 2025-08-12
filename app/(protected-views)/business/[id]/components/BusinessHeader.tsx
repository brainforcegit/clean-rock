import React from 'react';
import Link from 'next/link';
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { UnifiedBusiness } from '@/lib/api/generated/models/UnifiedBusiness';
import { decodeBusinessName } from '@/lib/utils/decode-helpers';

interface BusinessHeaderProps {
  business: UnifiedBusiness;
}

export function BusinessHeader({ business }: BusinessHeaderProps) {
  return (
    <div className="bg-white border-b">
      <div className="container max-w-7xl mx-auto px-4 py-6">
        <Card className="border-0 shadow-none bg-transparent">
          <CardContent className="p-0">
            <div className="flex items-center gap-4 mb-2">
              <Link
                href="/business"
                className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Businesses
              </Link>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">
              {decodeBusinessName(business.display_name) || decodeBusinessName(business.name)}
            </h1>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 