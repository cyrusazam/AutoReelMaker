import React, { useEffect } from 'react';
import { Navigation } from '@/components/Navigation';
import { ProcessingDashboard } from '@/components/ProcessingDashboard';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';

export default function Processing() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Extract jobId from URL params
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  const jobId = urlParams.get('jobId');

  // Redirect if no jobId
  useEffect(() => {
    if (!jobId) {
      setLocation('/');
    }
  }, [jobId, setLocation]);

  // Poll job status
  const { data: jobStatus, isLoading, error } = useQuery({
    queryKey: ['/api/status', jobId],
    enabled: !!jobId,
    refetchInterval: (data) => {
      // Stop polling when job is completed or failed
      if (data?.status === 'completed' || data?.status === 'failed') {
        return false;
      }
      return 2000; // Poll every 2 seconds
    },
  });

  // Redirect to results when completed
  useEffect(() => {
    if (jobStatus?.status === 'completed') {
      setLocation(`/results?jobId=${jobId}`);
    }
  }, [jobStatus?.status, jobId, setLocation]);

  // Handle errors
  useEffect(() => {
    if (error) {
      toast({
        title: "Processing Error",
        description: "Failed to check processing status. Please try again.",
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const handleCancel = async () => {
    if (!jobId) return;
    
    try {
      const response = await fetch(`/api/cancel/${jobId}`, {
        method: 'POST',
      });
      
      if (response.ok) {
        toast({
          title: "Processing cancelled",
          description: "Your video processing has been cancelled.",
        });
        setLocation('/');
      }
    } catch (error) {
      toast({
        title: "Cancel failed",
        description: "Failed to cancel processing.",
        variant: "destructive",
      });
    }
  };

  if (isLoading || !jobStatus) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading processing status...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navigation />
      <ProcessingDashboard 
        status={jobStatus}
        onCancel={handleCancel}
      />
    </div>
  );
}
