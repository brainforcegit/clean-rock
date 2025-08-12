'use client';

import { useState, useRef, useEffect } from 'react';
import { ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface PDFViewerProps {
  fileUrl?: string;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onDrop?: (e: React.DragEvent, page: number) => void;
  onDragOver?: (e: React.DragEvent) => void;
  children?: React.ReactNode;
  className?: string;
}

export function PDFViewer({
  fileUrl,
  currentPage,
  totalPages,
  onPageChange,
  onDrop,
  onDragOver,
  children,
  className
}: PDFViewerProps) {
  const [zoom, setZoom] = useState(100);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 25, 200));
  };
  
  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 25, 50));
  };
  
  const handleFitToWidth = () => {
    if (containerRef.current) {
      const containerWidth = containerRef.current.clientWidth - 48; // Padding
      const documentWidth = 816; // Standard letter width in pixels at 96 DPI
      const newZoom = Math.floor((containerWidth / documentWidth) * 100);
      setZoom(Math.min(newZoom, 200));
    }
  };
  
  // Mock PDF pages - in real implementation, use a PDF library
  const renderPage = () => {
    if (!fileUrl) {
      return (
        <div className="bg-white shadow-lg" style={{ width: '816px', height: '1056px' }}>
          <div className="p-8">
            <div className="space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-full"></div>
              <div className="h-4 bg-gray-200 rounded w-full"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              <div className="mt-8 space-y-3">
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-4/5"></div>
              </div>
              <div className="mt-8 space-y-3">
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            </div>
          </div>
        </div>
      );
    }
    
    // In real implementation, render actual PDF page
    return (
      <div className="bg-white shadow-lg" style={{ width: '816px', height: '1056px' }}>
        <Image 
          src="/api/placeholder/816/1056" 
          alt={`Page ${currentPage}`}
          width={816}
          height={1056}
          className="w-full h-full object-contain"
        />
      </div>
    );
  };
  
  return (
    <div className={cn("flex flex-col h-full bg-gray-100", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between p-4 bg-white border-b">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-gray-600 min-w-[100px] text-center">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleZoomOut} disabled={zoom <= 50}>
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-sm text-gray-600 min-w-[60px] text-center">{zoom}%</span>
          <Button variant="outline" size="sm" onClick={handleZoomIn} disabled={zoom >= 200}>
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={handleFitToWidth}>
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* PDF Container */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-auto p-6"
      >
        <div className="flex justify-center">
          <div
            className="relative"
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            onDrop={onDrop ? (e) => onDrop(e, currentPage) : undefined}
            onDragOver={onDragOver}
          >
            {renderPage()}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}