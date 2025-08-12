"use client";

import React, { useState } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, Sparkles, ArrowRight } from "lucide-react";
import Link from "next/link";

export function NewReleaseNotification() {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <Card className="mb-6 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">
            <Sparkles className="h-5 w-5 text-blue-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-blue-900">
              🎉 New Release Available! 
              <span className="ml-2 text-blue-700 font-normal">
                Upgrade to Growth and get 20 free audits per month to help close more clients
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/upgrade">
            <Button 
              size="sm" 
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 h-auto"
            >
              Upgrade Now
              <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsVisible(false)}
            className="text-blue-600 hover:text-blue-800 hover:bg-blue-100 h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}