"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Crown, ArrowRight } from 'lucide-react';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTestMode: boolean;
  onEnableTestMode?: () => void;
}

export default function UpgradeModal({ isOpen, onClose, isTestMode, onEnableTestMode }: UpgradeModalProps) {
  const router = useRouter();
  
  const handleUpgrade = () => {
    router.push('/upgrade');
  };
  
  const handleContinueWithTestMode = () => {
    if (onEnableTestMode) {
      onEnableTestMode();
    }
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Crown className="w-6 h-6 text-yellow-500" />
            <DialogTitle className="text-xl">Upgrade Required</DialogTitle>
          </div>
          <DialogDescription className="text-base leading-relaxed">
            {isTestMode ? (
              <>
                Free plan users can only create <span className="font-semibold text-orange-600">test campaigns</span>. 
                Please upgrade to create live campaigns with real email sending.
              </>
            ) : (
              <>
                You can create <span className="font-semibold text-orange-600">test campaigns</span> for free, 
                or upgrade to create live campaigns with real email sending.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h4 className="font-semibold text-blue-900 mb-2">With an upgrade you get:</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Unlimited live campaigns</li>
            <li>• Real email sending to customers</li>
            <li>• Advanced analytics & reporting</li>
            <li>• Priority support</li>
          </ul>
        </div>

        <DialogFooter className="flex gap-3">
          <Button
            variant="outline"
            onClick={handleContinueWithTestMode}
            className="flex-1"
          >
            Continue with Test Mode
          </Button>
          <Button
            onClick={handleUpgrade}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
          >
            Upgrade Now
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}