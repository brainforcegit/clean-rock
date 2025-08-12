"use client";

import { useParams, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion, AnimatePresence } from 'framer-motion';
import '@/lib/api/client-config';

import { LoadingState } from './components/LoadingState';
import { ErrorState } from './components/ErrorState';
import { CreatorSidebar } from './components/CreatorSidebar';
import { BusinessHeader } from './components/BusinessHeader';
import { OverviewTab } from './components/OverviewTab';
import { ReviewsTab } from './components/ReviewsTab';
import { CitationsTab } from './components/CitationsTab';
import { GMBDataTab } from './components/GMBDataTab';
import { VerificationBadge } from '../../../components/VerificationBadge';
import { useAuditData } from './logic/useAuditData';
import { useAuditStore } from './store/auditStore';
import { auditTheme } from '@/lib/styles/audit-theme';

export default function AuditSharePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const shareToken = params?.auditId as string;
  const shouldPrint = searchParams.get('print') === 'true';
  const { auditData, loading, error } = useAuditData(shareToken);
  const { gmbAnalysis, citationsData, activeTab, setActiveTab } = useAuditStore();

  // Print functionality
  useEffect(() => {
    if (shouldPrint && auditData && !loading && !error) {
      // Dispatch custom event to indicate data is loaded
      window.dispatchEvent(new CustomEvent('auditDataLoaded'));
      
      // Auto-print after a short delay to ensure all content is rendered
      const printTimeout = setTimeout(() => {
        window.print();
      }, 1000);

      return () => clearTimeout(printTimeout);
    }
  }, [shouldPrint, auditData, loading, error]);

  if (loading) {
    return <LoadingState />;
  }

  if (error || !auditData) {
    return <ErrorState message={error || 'Audit data not found'} />;
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          /* Hide elements that shouldn't appear in print */
          .print-hidden {
            display: none !important;
          }
          
          /* Reset page margins and padding */
          @page {
            margin: 0.5in;
            size: letter;
          }
          
          /* Reset body for print */
          body {
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
            font-size: 12pt !important;
          }
          
          /* Container adjustments */
          .print-container {
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          
          /* Avoid page breaks */
          .print-avoid-break {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          
          /* Force page breaks where needed */
          .print-page-break {
            page-break-before: always !important;
            break-before: page !important;
            margin-top: 0 !important;
          }
          
          /* Grid layout for print */
          .print-grid {
            display: block !important;
            width: 100% !important;
          }
          
          /* Sidebar styling */
          .print-sidebar {
            width: 100% !important;
            margin-bottom: 30px !important;
            page-break-inside: avoid !important;
          }
          
          /* Main content */
          .print-content {
            width: 100% !important;
          }
          
          /* Hide all animations and transitions */
          *, *::before, *::after {
            animation: none !important;
            transition: none !important;
          }
          
          /* Card components */
          .print-card {
            border: 1px solid #e5e7eb !important;
            border-radius: 4px !important;
            margin-bottom: 20px !important;
            padding: 16px !important;
            background: white !important;
            box-shadow: none !important;
            page-break-inside: avoid !important;
          }
          
          /* Tabs container */
          .print-tabs {
            display: block !important;
          }
          
          /* Tab content spacing */
          .print-tab-content {
            display: block !important;
            margin-bottom: 40px !important;
            page-break-inside: avoid !important;
          }
          
          /* Show all tab contents in print */
          [role="tabpanel"][data-state="inactive"] {
            display: block !important;
            opacity: 1 !important;
            animation: none !important;
            visibility: visible !important;
          }
          
          /* Ensure all tab panels are visible */
          [role="tabpanel"] {
            display: block !important;
            opacity: 1 !important;
            visibility: visible !important;
            height: auto !important;
            overflow: visible !important;
          }
          
          /* Hide tab navigation */
          .print-tab-nav {
            display: none !important;
          }
          
          /* Add spacing between tab contents */
          [role="tabpanel"] + [role="tabpanel"] {
            margin-top: 40px !important;
            padding-top: 20px !important;
            border-top: 2px solid #e5e5e5 !important;
          }
          
          /* Map container */
          .print-map {
            height: 150px !important;
            background: #f3f4f6 !important;
            border: 1px solid #d1d5db !important;
            page-break-inside: avoid !important;
          }
          
          /* Hide metadata like timestamps */
          .text-xs, .text-gray-400, .text-gray-500 {
            display: none !important;
          }
          
          /* But show important small text */
          .print-show-text-xs {
            display: block !important;
            font-size: 10pt !important;
          }
          
          /* Section headers */
          h1, h2, h3, h4 {
            page-break-after: avoid !important;
            margin-top: 0 !important;
          }
          
          /* Lists and content blocks */
          ul, ol, p {
            page-break-inside: avoid !important;
          }
          
          /* Images and figures */
          img, figure {
            page-break-inside: avoid !important;
            max-width: 100% !important;
            height: auto !important;
          }
          
          /* Tables */
          table {
            page-break-inside: avoid !important;
          }
          
          /* Progress bars and visual indicators */
          .progress, [role="progressbar"] {
            page-break-inside: avoid !important;
          }
          
          /* Hide interactive elements */
          button:not(.print-show-button) {
            display: none !important;
          }
          
          /* Ensure text is readable */
          p, li, td, th {
            font-size: 11pt !important;
            line-height: 1.5 !important;
          }
          
          /* Headers sizing */
          h1 { font-size: 20pt !important; }
          h2 { font-size: 16pt !important; }
          h3 { font-size: 14pt !important; }
          h4 { font-size: 12pt !important; }
          
          /* Remove shadows and borders where not needed */
          .shadow-sm, .shadow, .shadow-md, .shadow-lg {
            box-shadow: none !important;
          }
          
          /* Ensure content sections don't break */
          .space-y-4 > *, .space-y-6 > * {
            page-break-inside: avoid !important;
          }
        }
      `}</style>
      
      <div className="print-hidden">
        <VerificationBadge />
      </div>
      
      <div className="min-h-screen bg-neutral-50">
        <div className="max-w-7xl mx-auto p-4 print-container">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print-grid">
          <div className="lg:col-span-1 print-sidebar">
            <div className="lg:sticky lg:top-4 print-avoid-break">
              <CreatorSidebar auditData={auditData} />
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4 print-content">
            <div className="print-avoid-break">
              <BusinessHeader auditData={auditData} />
            </div>

            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="print-tabs"
            >
              <Card className={`${auditTheme.components.card} print-card`}>
                <CardContent className="p-4">
                  <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-4 bg-neutral-100 p-1 h-10 print-tab-nav">
                      <TabsTrigger 
                        value="overview"
                        className="data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm text-sm"
                      >
                        Overview
                      </TabsTrigger>
                      <TabsTrigger 
                        value="reviews"
                        className="data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm text-sm"
                      >
                        Reviews
                      </TabsTrigger>
                      <TabsTrigger 
                        value="citations"
                        className="data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm text-sm"
                      >
                        Citations
                      </TabsTrigger>
                      <TabsTrigger 
                        value="gmb"
                        className="data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm text-sm"
                      >
                        GMB Data
                      </TabsTrigger>
                    </TabsList>
                    
                    <div className="mt-4">
                      <AnimatePresence mode="wait">
                        <TabsContent key="overview" value="overview" className="mt-0 print-tab-content focus-visible:outline-none">
                          <h2 className="text-lg font-semibold text-neutral-900 mb-3 hidden print:block">Overview</h2>
                          <OverviewTab 
                            auditData={auditData} 
                            gmbAnalysis={gmbAnalysis}
                            citationsData={citationsData}
                          />
                        </TabsContent>
                        
                        <TabsContent key="reviews" value="reviews" className="mt-0 print-tab-content focus-visible:outline-none">
                          <h2 className="text-lg font-semibold text-neutral-900 mb-3 hidden print:block">Reviews</h2>
                          <ReviewsTab auditData={auditData} />
                        </TabsContent>
                        
                        <TabsContent key="citations" value="citations" className="mt-0 print-tab-content focus-visible:outline-none">
                          <h2 className="text-lg font-semibold text-neutral-900 mb-3 hidden print:block">Citations</h2>
                          <CitationsTab citationsData={citationsData} />
                        </TabsContent>
                        
                        <TabsContent key="gmb" value="gmb" className="mt-0 print-tab-content focus-visible:outline-none">
                          <h2 className="text-lg font-semibold text-neutral-900 mb-3 hidden print:block">GMB Data</h2>
                          <GMBDataTab auditData={auditData} gmbAnalysis={gmbAnalysis} />
                        </TabsContent>
                      </AnimatePresence>
                    </div>
                  </Tabs>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="mt-8 text-center text-xs text-neutral-500 print-hidden"
        >
          <p>© 2025 LocalRank • Professional Local SEO Analysis</p>
          <p className="mt-1">
            Powered by advanced SEO analytics • Valid for 14 days
          </p>
        </motion.div>
        </div>
      </div>
    </>
  );
}