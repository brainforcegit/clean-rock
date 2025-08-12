import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Store, Check } from "lucide-react";

interface GMBTabProps {
  handleCreateGMB: () => void;
}

export function GMBTab({ handleCreateGMB }: GMBTabProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-5 w-5 text-green-600" />
              Google Business Profile
            </CardTitle>
            <CardDescription>
              Connect and manage your Google Business Profile
            </CardDescription>
          </div>
          <Button
            onClick={handleCreateGMB}
            variant="default"
          >
            <Store className="mr-2 h-4 w-4" />
            Open GMB
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-center py-8">
          <Store className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">Google Business Profile Management</h3>
          <p className="text-gray-500 mb-4">
            Manage your Google Business Profile directly from LocalRank.
          </p>
          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-6">
            <div className="flex items-center">
              <Check className="h-4 w-4 mr-2 text-green-500" />
              Post scheduling
            </div>
            <div className="flex items-center">
              <Check className="h-4 w-4 mr-2 text-green-500" />
              Review management
            </div>
            <div className="flex items-center">
              <Check className="h-4 w-4 mr-2 text-green-500" />
              Analytics insights
            </div>
            <div className="flex items-center">
              <Check className="h-4 w-4 mr-2 text-green-500" />
              Photo management
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 