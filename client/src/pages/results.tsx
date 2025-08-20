import React, { useEffect } from 'react';
import { Navigation } from '@/components/Navigation';
import { ResultsGrid } from '@/components/ResultsGrid';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft } from 'lucide-react';
import { Clip } from '@shared/schema';

export default function Results() {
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

  // Fetch clips for the job
  const { data: clips = [], isLoading, error, refetch } = useQuery({
    queryKey: ['/api/clips', jobId],
    enabled: !!jobId,
  });

  // Handle errors
  useEffect(() => {
    if (error) {
      toast({
        title: "Error loading clips",
        description: "Failed to load your clips. Please try again.",
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const handleDownloadAll = () => {
    if (clips.length === 0) return;
    
    clips.forEach((clip: Clip) => {
      if (clip.downloadUrl) {
        // Create a temporary link and click it to download
        const link = document.createElement('a');
        link.href = clip.downloadUrl;
        link.download = `${clip.title}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    });
    
    toast({
      title: "Download started",
      description: `Downloading ${clips.length} clips`,
    });
  };

  const handleDownloadClip = async (clip: Clip) => {
    try {
      if (clip.downloadUrl) {
        // Use existing download URL
        const link = document.createElement('a');
        link.href = clip.downloadUrl;
        link.download = `${clip.title}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Fetch fresh download URL
        const response = await fetch(`/api/download/${clip.id}`);
        const result = await response.json();
        
        const link = document.createElement('a');
        link.href = result.downloadUrl;
        link.download = `${clip.title}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      
      toast({
        title: "Download started",
        description: `Downloading "${clip.title}"`,
      });
    } catch (error) {
      toast({
        title: "Download failed",
        description: "Failed to download the clip. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEditClip = (clip: Clip) => {
    // TODO: Implement clip editing functionality
    toast({
      title: "Edit Clip",
      description: "Clip editing functionality will be available soon.",
    });
  };

  const handleGenerateMore = () => {
    setLocation('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading your clips...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navigation />
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocation('/')}
                data-testid="back-button"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Create New
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Generated Clips
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  {clips.length} clips ready for download
                </p>
              </div>
            </div>
            
            <Button
              onClick={() => refetch()}
              variant="outline"
              data-testid="refresh-button"
            >
              Refresh
            </Button>
          </div>
        </div>
      </div>

      <ResultsGrid
        clips={clips}
        onDownloadAll={clips.length > 0 ? handleDownloadAll : undefined}
        onDownloadClip={handleDownloadClip}
        onEditClip={handleEditClip}
        onGenerateMore={handleGenerateMore}
      />
    </div>
  );
}
