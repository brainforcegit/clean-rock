"use client";

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { createCitation } from '@/lib/server-actions/citations';
import { useToast } from '@/components/hooks/use-toast';
import { Zap } from 'lucide-react';

interface BoostButtonProps {
  businessName: string;
}

const BoostButton: React.FC<BoostButtonProps> = ({ businessName }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  if (!isVisible) {
    return null;
  }

  const handleBoost = async () => {
    if (!businessName) {
      toast({
        title: "Error",
        description: "Business name is required to create a citation",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      console.log('Creating citation for business:', businessName);
      
      router.push(`/citations?businessName=${encodeURIComponent(businessName)}`);
    } catch (error) {
      console.error('Error creating citation:', error);
      toast({
        title: "Error creating citation",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="absolute bottom-4 right-4 z-20">
      <div className="bg-white rounded-full shadow-md py-3 px-6 flex items-center">
        <button
          onClick={() => setIsVisible(false)}
          className="text-gray-400 hover:text-gray-600 mr-3"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-center flex-1 mr-4">
          <div className="flex items-center">
            <p className="text-sm text-gray-700">
              {businessName && businessName !== 'Business Location' 
                ? (
                  <>
                    Rank <span className="font-bold">{businessName}</span> higher on Google<br />
                    Maps by adding 250+ citations  with <span className="font-bold">one-click</span>
                  </>
                ) 
                : (
                  <>
                    Rank higher on Google Maps<br />
                    by adding 250+ citations  with <span className="font-bold">one-click</span>
                  </>
                )}
            </p>
          </div>
        </div>
        <Button 
          onClick={handleBoost} 
          className="border border-gray-600 text-gray-600 hover:bg-gray-50 font-semibold text-sm px-3 py-0.5 rounded whitespace-nowrap group"
          disabled={isLoading}
          variant="outline"
        >
          <span className="flex items-center gap-1">
            {isLoading ? "Creating..." : "Boost"}
            <Zap className="h-4 w-4 text-yellow-600 group-hover:animate-[shake_0.5s_ease-in-out_infinite]" />
          </span>
        </Button>
      </div>
    </div>
  );
};

export default BoostButton;
