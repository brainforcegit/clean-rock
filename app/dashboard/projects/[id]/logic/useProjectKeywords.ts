"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

export function useProjectKeywords(projectId: Id<"projects">) {
  const user = useCurrentConvexUser();
  
  // Query to get keywords with aggregated ranking data from all scans
  const keywordsData = useQuery(
    api.projects.getProjectKeywordsAggregated,
    user?._id ? { projectId, userId: user._id } : "skip"
  );

  // Mutations for keyword management
  const addKeywords = useMutation(api.projects.addKeywordsToProject);
  const removeKeywords = useMutation(api.projects.removeKeywordsFromProject);
  const updateKeywords = useMutation(api.projects.updateProjectKeywords);

  const handleAddKeywords = async (keywords: string[]) => {
    if (!user?._id) throw new Error("User not authenticated");
    
    return await addKeywords({
      projectId,
      keywords,
      userId: user._id
    });
  };

  const handleRemoveKeywords = async (keywords: string[]) => {
    if (!user?._id) throw new Error("User not authenticated");
    
    return await removeKeywords({
      projectId,
      keywords,
      userId: user._id
    });
  };

  const handleUpdateKeywords = async (keywords: string[]) => {
    if (!user?._id) throw new Error("User not authenticated");
    
    return await updateKeywords({
      projectId,
      keywords,
      userId: user._id
    });
  };

  // Parse CSV content to extract keywords (primarily newline-separated)
  const parseCSVKeywords = (csvContent: string): string[] => {
    const lines = csvContent.split('\n');
    const keywords: string[] = [];
    
    for (const line of lines) {
      const cleanLine = line.trim().replace(/"/g, '');
      if (cleanLine.length > 0) {
        // If line contains commas, split by comma, otherwise treat as single keyword
        if (cleanLine.includes(',')) {
          const values = cleanLine.split(',').map(val => val.trim()).filter(val => val.length > 0);
          keywords.push(...values);
        } else {
          keywords.push(cleanLine);
        }
      }
    }
    
    return [...new Set(keywords)]; // Remove duplicates
  };

  // Generate demo CSV content
  const generateDemoCSV = (): string => {
    const demoKeywords = [
      'AI automation tools',
      'enterprise software solutions',
      'business process automation',
      'workflow optimization',
      'digital transformation',
      'machine learning platforms',
      'cloud computing services',
      'data analytics software'
    ];
    return demoKeywords.join('\n');
  };

  // Download demo CSV file
  const downloadDemoCSV = () => {
    const csvContent = generateDemoCSV();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'keywords-demo.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Process CSV file and add keywords
  const handleCSVUpload = async (file: File): Promise<{ success: boolean; addedCount: number; error?: string }> => {
    try {
      const content = await file.text();
      const csvKeywords = parseCSVKeywords(content);
      
      if (csvKeywords.length === 0) {
        return { success: false, addedCount: 0, error: "No valid keywords found in CSV" };
      }

      const result = await handleAddKeywords(csvKeywords);
      return { success: true, addedCount: result.addedCount };
    } catch (error) {
      return { 
        success: false, 
        addedCount: 0, 
        error: error instanceof Error ? error.message : "Failed to process CSV" 
      };
    }
  };

  return {
    keywordsData,
    isLoading: keywordsData === undefined,
    addKeywords: handleAddKeywords,
    removeKeywords: handleRemoveKeywords,
    updateKeywords: handleUpdateKeywords,
    uploadCSV: handleCSVUpload,
    parseCSVKeywords,
    downloadDemoCSV
  };
}