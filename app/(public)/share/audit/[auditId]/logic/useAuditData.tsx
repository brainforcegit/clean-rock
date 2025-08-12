import { useState, useEffect } from 'react';
import { GmbAuditService } from '@/lib/api/generated';
import type { AuditResult } from '@/lib/api/generated/models/AuditResult';
import { useAuditStore } from '../store/auditStore';

export const useAuditData = (shareToken: string) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { 
    auditData, 
    setAuditData, 
    setGmbAnalysis, 
    setCitationsData,
    processGMBAnalysis 
  } = useAuditStore();

  useEffect(() => {
    const fetchAuditData = async () => {
      if (!shareToken) {
        setError('No audit ID provided');
        setLoading(false);
        return;
      }

      try {
        const data = await GmbAuditService.apiGmbAuditShareRetrieve(shareToken);
        setAuditData(data);
        
        // Process GMB analysis if available
        if ((data as any).serpapi_maps_response?.place_results) {
          const analysis = processGMBAnalysis((data as any).serpapi_maps_response.place_results);
          setGmbAnalysis(analysis);
        }
        
        // Process citations if available
        if ((data as any).citations_analysis) {
          setCitationsData((data as any).citations_analysis);
        }
      } catch (err) {
        console.error('Error fetching audit data:', err);
        setError('Failed to load audit data. Please check the URL and try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchAuditData();
  }, [shareToken, setAuditData, setGmbAnalysis, setCitationsData, processGMBAnalysis]);

  return {
    auditData,
    loading,
    error
  };
};