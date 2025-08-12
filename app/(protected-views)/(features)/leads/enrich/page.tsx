"use client";

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, ChevronLeft, Zap, FileSpreadsheet, Users, TrendingUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import Papa from "papaparse";

interface EnrichmentStatus {
  total: number;
  processed: number;
  enriched: number;
  failed: number;
}

export default function LeadsEnrichPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enrichmentStatus, setEnrichmentStatus] = useState<EnrichmentStatus | null>(null);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === "text/csv") {
      handleFileSelect(droppedFile);
    } else {
      setError("Please upload a CSV file");
    }
  }, []);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);
    
    // Parse CSV for preview
    Papa.parse(selectedFile, {
      header: true,
      preview: 5,
      complete: (results) => {
        setPreviewData(results.data);
        // Simulate upload progress
        let progress = 0;
        const interval = setInterval(() => {
          progress += 10;
          setUploadProgress(progress);
          if (progress >= 100) {
            clearInterval(interval);
          }
        }, 100);
      },
      error: (err) => {
        setError("Failed to parse CSV file");
      }
    });
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      handleFileSelect(selectedFile);
    }
  };

  const handleEnrichment = async () => {
    if (!file) return;

    setIsProcessing(true);
    setError(null);

    try {
      // Parse the full CSV
      Papa.parse(file, {
        header: true,
        complete: async (results) => {
          const leads = results.data;
          
          // Initialize status
          setEnrichmentStatus({
            total: leads.length,
            processed: 0,
            enriched: 0,
            failed: 0
          });

          // TODO: Implement actual enrichment API call
          // For now, simulate processing
          for (let i = 0; i < leads.length; i++) {
            await new Promise(resolve => setTimeout(resolve, 100)); // Simulate API delay
            
            setEnrichmentStatus(prev => ({
              ...prev!,
              processed: i + 1,
              enriched: Math.floor((i + 1) * 0.85), // Simulate 85% success rate
              failed: Math.floor((i + 1) * 0.15)
            }));
          }

          // After completion, redirect to results or download
          setTimeout(() => {
            setIsProcessing(false);
            // TODO: Implement download of enriched CSV
          }, 1000);
        },
        error: (err) => {
          setError("Failed to process CSV file");
          setIsProcessing(false);
        }
      });
    } catch (err) {
      setError("An error occurred during enrichment");
      setIsProcessing(false);
    }
  };

  const progressPercentage = enrichmentStatus 
    ? (enrichmentStatus.processed / enrichmentStatus.total) * 100 
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="container mx-auto py-8 max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Header with back navigation */}
        <div className="mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/enrich")}
            className="mb-4 -ml-1"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back to Dashboard
          </Button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                Enrich Your Leads
              </h1>
              <p className="text-muted-foreground text-lg">
                Upload a CSV file to enrich your leads with valuable business data
              </p>
            </div>
            <div className="hidden lg:block">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <div className="bg-blue-100 rounded-full p-2">
                    <Zap className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-blue-900">Quick Tip</p>
                    <p className="text-xs text-blue-700">Include name, email, or phone for best results</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      {!isProcessing && !enrichmentStatus && (
        <Card className="mb-6 border-0 shadow-lg hover:shadow-xl transition-shadow duration-300">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl">Upload Your CSV File</CardTitle>
                <CardDescription className="mt-1">
                  We'll enrich your leads with emails, phone numbers, and company data
                </CardDescription>
              </div>
              <FileSpreadsheet className="h-8 w-8 text-gray-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div
              className={`
                relative border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300
                ${isDragging ? 'border-blue-500 bg-blue-50 scale-105' : 'border-gray-300'}
                ${file ? 'bg-gray-50' : 'hover:border-gray-400 hover:bg-gray-50'}
              `}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              {/* Animated background pattern */}
              <div className="absolute inset-0 opacity-5">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-500" />
              </div>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileInput}
                className="hidden"
                id="csv-upload"
              />
              
              {!file ? (
                <label htmlFor="csv-upload" className="cursor-pointer relative z-10">
                  <div className="mx-auto h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center mb-4 animate-pulse">
                    <Upload className="h-8 w-8 text-blue-600" />
                  </div>
                  <p className="text-lg font-semibold mb-2">
                    Drop your CSV file here
                  </p>
                  <p className="text-sm text-muted-foreground mb-4">
                    or click to browse from your computer
                  </p>
                  <div className="flex items-center justify-center space-x-4 text-xs text-gray-500">
                    <span className="flex items-center">
                      <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
                      Up to 10,000 rows
                    </span>
                    <span className="flex items-center">
                      <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
                      .csv format
                    </span>
                    <span className="flex items-center">
                      <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
                      Instant preview
                    </span>
                  </div>
                </label>
              ) : (
                <div className="relative z-10">
                  <div className="mx-auto h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <FileText className="h-8 w-8 text-green-600" />
                  </div>
                  <p className="text-lg font-semibold mb-1">{file.name}</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    {(file.size / 1024 / 1024).toFixed(2)} MB • {previewData.length > 0 ? `${previewData.length} rows detected` : 'Processing...'}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFile(null);
                      setPreviewData([]);
                      setUploadProgress(0);
                    }}
                    className="hover:bg-red-50 hover:text-red-600 hover:border-red-300 transition-colors"
                  >
                    Remove file
                  </Button>
                </div>
              )}
            </div>

            {error && (
              <Alert variant="destructive" className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {previewData.length > 0 && !isProcessing && !enrichmentStatus && (
        <Card className="mb-6 border-0 shadow-lg animate-fadeIn">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl flex items-center">
                  <Sparkles className="h-5 w-5 mr-2 text-yellow-500" />
                  Data Preview
                </CardTitle>
                <CardDescription className="mt-1">
                  First 5 rows of your CSV file
                </CardDescription>
              </div>
              <Badge variant="secondary" className="bg-blue-50 text-blue-700">
                {previewData.length} rows
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {Object.keys(previewData[0]).map((header) => (
                      <th
                        key={header}
                        className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {previewData.map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                      {Object.values(row).map((value: any, idx) => (
                        <td key={idx} className="px-4 py-3 text-sm text-gray-900">
                          {value || <span className="text-gray-400">-</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {isProcessing && enrichmentStatus && (
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-xl">
              <div className="bg-blue-100 rounded-full p-2">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              </div>
              Enriching Your Leads
            </CardTitle>
            <CardDescription>
              Finding emails, phone numbers, and company data...
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Progress</span>
                <span className="font-medium">{Math.round(progressPercentage)}%</span>
              </div>
              <Progress value={progressPercentage} className="h-3" />
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <div className="flex justify-center mb-2">
                  <Users className="h-6 w-6 text-gray-400" />
                </div>
                <p className="text-2xl font-bold">{enrichmentStatus.total}</p>
                <p className="text-sm text-muted-foreground">Total Leads</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-4 text-center">
                <div className="flex justify-center mb-2">
                  <Loader2 className="h-6 w-6 text-blue-500 animate-spin" />
                </div>
                <p className="text-2xl font-bold text-blue-600">{enrichmentStatus.processed}</p>
                <p className="text-sm text-muted-foreground">Processing</p>
              </div>
              <div className="bg-green-50 rounded-lg p-4 text-center">
                <div className="flex justify-center mb-2">
                  <CheckCircle className="h-6 w-6 text-green-500" />
                </div>
                <p className="text-2xl font-bold text-green-600">{enrichmentStatus.enriched}</p>
                <p className="text-sm text-muted-foreground">Enriched</p>
              </div>
              <div className="bg-red-50 rounded-lg p-4 text-center">
                <div className="flex justify-center mb-2">
                  <AlertCircle className="h-6 w-6 text-red-500" />
                </div>
                <p className="text-2xl font-bold text-red-600">{enrichmentStatus.failed}</p>
                <p className="text-sm text-muted-foreground">Failed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {enrichmentStatus && !isProcessing && (
        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-white">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-xl">
              <div className="bg-green-100 rounded-full p-2">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              Enrichment Complete!
            </CardTitle>
            <CardDescription>
              Your leads have been successfully enriched
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-lg p-4 text-center border border-gray-200">
                <div className="flex justify-center mb-2">
                  <Users className="h-6 w-6 text-gray-400" />
                </div>
                <p className="text-2xl font-bold">{enrichmentStatus.total}</p>
                <p className="text-sm text-muted-foreground">Total Leads</p>
              </div>
              <div className="bg-white rounded-lg p-4 text-center border border-gray-200">
                <div className="flex justify-center mb-2">
                  <TrendingUp className="h-6 w-6 text-blue-500" />
                </div>
                <p className="text-2xl font-bold text-blue-600">{enrichmentStatus.processed}</p>
                <p className="text-sm text-muted-foreground">Processed</p>
              </div>
              <div className="bg-white rounded-lg p-4 text-center border border-green-200">
                <div className="flex justify-center mb-2">
                  <CheckCircle className="h-6 w-6 text-green-500" />
                </div>
                <p className="text-2xl font-bold text-green-600">{enrichmentStatus.enriched}</p>
                <p className="text-sm text-muted-foreground">Successfully Enriched</p>
                <p className="text-xs text-green-600 mt-1">
                  {Math.round((enrichmentStatus.enriched / enrichmentStatus.total) * 100)}% success rate
                </p>
              </div>
              <div className="bg-white rounded-lg p-4 text-center border border-red-200">
                <div className="flex justify-center mb-2">
                  <AlertCircle className="h-6 w-6 text-red-500" />
                </div>
                <p className="text-2xl font-bold text-red-600">{enrichmentStatus.failed}</p>
                <p className="text-sm text-muted-foreground">Failed</p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="bg-green-600 hover:bg-green-700">
                <FileText className="h-4 w-4 mr-2" />
                Download Enriched CSV
              </Button>
              <Button size="lg" variant="outline" onClick={() => router.push("/enrich")}>
                Back to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {file && !isProcessing && !enrichmentStatus && (
        <div className="flex flex-col items-center space-y-4">
          <Button 
            size="lg" 
            onClick={handleEnrichment}
            className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-6 h-auto"
          >
            <Zap className="h-5 w-5 mr-2" />
            Start Enrichment Process
          </Button>
          <p className="text-sm text-gray-500">This will take approximately 2-5 minutes</p>
        </div>
      )}
      </div>
    </div>
  );
}