"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus } from 'lucide-react'; // Removed MoreVertical

// Mock data update: Removed logoUrl
const mockBrandKits = [
  {
    id: '1',
    name: 'Primary Brand Kit',
    primaryColor: '#3B82F6', // Blue
    secondaryColor: '#10B981', // Green
    accentColor: '#F59E0B', // Added accent for display
    lastUpdated: '2024-07-15'
  },
  {
    id: '2',
    name: 'Marketing Campaign Kit',
    primaryColor: '#EF4444', // Red
    secondaryColor: '#F59E0B', // Amber
    accentColor: '#6366F1', // Added accent
    lastUpdated: '2024-07-10'
  },
  {
    id: '3',
    name: 'Sub-Brand Alpha',
    primaryColor: '#6366F1', // Indigo
    secondaryColor: '#EC4899', // Pink
    accentColor: '#8B5CF6', // Added accent
    lastUpdated: '2024-06-28'
  },
];

const BrandKitListPage = () => {
  const router = useRouter();

  const handleAddNew = () => {
    router.push('/brand-kit/new');
  };

  const handleRowClick = (kitId: string) => {
    router.push(`/brand-kit/edit/${kitId}`);
  };

  return (
    <div className="container mx-auto py-8 px-4 md:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Brand Kits</h1>
          <p className="text-muted-foreground mt-1">
            Manage your brand assets for consistency across generated content.
          </p>
        </div>
        <Button onClick={handleAddNew}>
          <Plus className="mr-2 h-4 w-4" /> Add New Kit
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Brand Kits</CardTitle>
          <CardDescription>Click on a row to view or edit a brand kit.</CardDescription> {/* Updated description */}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                {/* Removed Logo Head */}
                <TableHead>Colors</TableHead> {/* Combined Colors Head */}
                <TableHead>Last Updated</TableHead>
                {/* Removed Actions Head */}
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockBrandKits.length > 0 ? (
                mockBrandKits.map((kit) => (
                  <TableRow key={kit.id} onClick={() => handleRowClick(kit.id)} className="cursor-pointer hover:bg-muted/50">
                    <TableCell className="font-medium">{kit.name}</TableCell>
                    {/* Removed Logo Cell */}
                    <TableCell>{/* Combined Colors Cell */}
                      <div className="flex items-center gap-1.5">
                        <span className="h-4 w-4 rounded-full border" title={`Primary: ${kit.primaryColor}`} style={{ backgroundColor: kit.primaryColor }}></span>
                        <span className="h-4 w-4 rounded-full border" title={`Secondary: ${kit.secondaryColor}`} style={{ backgroundColor: kit.secondaryColor }}></span>
                        <span className="h-4 w-4 rounded-full border" title={`Accent: ${kit.accentColor}`} style={{ backgroundColor: kit.accentColor }}></span>
                      </div>
                    </TableCell>
                    <TableCell>{kit.lastUpdated}</TableCell>
                    {/* Removed Actions Cell */}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center text-muted-foreground"> {/* Adjusted colSpan */}
                    No brand kits found. Get started by adding a new one.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default BrandKitListPage; 