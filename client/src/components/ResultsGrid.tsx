import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Download, 
  Play, 
  Edit, 
  Clock, 
  Zap, 
  Heart, 
  Smile, 
  Lightbulb,
  Plus
} from 'lucide-react';
import { FaTiktok, FaInstagram, FaYoutube } from 'react-icons/fa';
import { Clip } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';

interface ResultsGridProps {
  clips: Clip[];
  onDownloadAll?: () => void;
  onDownloadClip?: (clip: Clip) => void;
  onEditClip?: (clip: Clip) => void;
  onGenerateMore?: () => void;
}

export function ResultsGrid({ 
  clips, 
  onDownloadAll, 
  onDownloadClip, 
  onEditClip, 
  onGenerateMore 
}: ResultsGridProps) {
  const { toast } = useToast();

  const getEmotionIcon = (emotion?: string) => {
    switch (emotion?.toLowerCase()) {
      case 'excitement':
        return <Zap className="w-3 h-3" />;
      case 'humor':
        return <Smile className="w-3 h-3" />;
      case 'surprise':
        return <Heart className="w-3 h-3" />;
      default:
        return <Lightbulb className="w-3 h-3" />;
    }
  };

  const getConfidenceBadgeColor = (confidence: number) => {
    if (confidence >= 0.9) return 'bg-green-500';
    if (confidence >= 0.7) return 'bg-orange-500';
    return 'bg-blue-500';
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleShare = (platform: string, clip: Clip) => {
    toast({
      title: `Share to ${platform}`,
      description: "Share functionality would be implemented with platform APIs.",
    });
  };

  const handleDownloadClip = async (clip: Clip) => {
    if (onDownloadClip) {
      onDownloadClip(clip);
    } else if (clip.downloadUrl) {
      // Direct download
      window.open(clip.downloadUrl, '_blank');
      toast({
        title: "Download started",
        description: `Downloading "${clip.title}"`,
      });
    } else {
      // Fetch fresh download URL
      try {
        const response = await fetch(`/api/download/${clip.id}`);
        const result = await response.json();
        window.open(result.downloadUrl, '_blank');
        toast({
          title: "Download started",
          description: `Downloading "${clip.title}"`,
        });
      } catch (error) {
        toast({
          title: "Download failed",
          description: "Failed to generate download link.",
          variant: "destructive",
        });
      }
    }
  };

  if (clips.length === 0) {
    return (
      <div className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Play className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No clips generated yet
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Your video is still being processed. Please wait...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Your Clips Are Ready!
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              {clips.length} viral clips generated from your video
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            {onDownloadAll && (
              <Button
                onClick={onDownloadAll}
                className="bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700"
                data-testid="download-all-button"
              >
                <Download className="w-4 h-4 mr-2" />
                Download All
              </Button>
            )}
          </div>
        </div>

        {/* Clips Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
          {clips.map((clip) => (
            <Card
              key={clip.id}
              className="overflow-hidden hover:shadow-xl transition-shadow"
              data-testid={`clip-card-${clip.id}`}
            >
              {/* Video Preview */}
              <div className="relative aspect-[9/16] bg-gray-900">
                <div className="absolute inset-0 bg-gradient-to-br from-primary-500/20 to-secondary-500/20 flex items-center justify-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-16 h-16 bg-white/90 hover:bg-white rounded-full shadow-lg"
                    data-testid={`play-preview-${clip.id}`}
                  >
                    <Play className="w-6 h-6 text-gray-800 ml-1" />
                  </Button>
                </div>
                
                {/* Sample Caption Overlay */}
                {clip.captionsEnabled && (
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="bg-black/80 rounded-lg p-2 text-center">
                      <p className="text-white text-sm font-semibold line-clamp-2">
                        {clip.title}
                      </p>
                    </div>
                  </div>
                )}
                
                {/* Confidence Badge */}
                <div className="absolute top-3 right-3">
                  <Badge 
                    className={`${getConfidenceBadgeColor(clip.confidence)} text-white`}
                    data-testid={`confidence-badge-${clip.id}`}
                  >
                    {Math.round(clip.confidence * 100)}%
                  </Badge>
                </div>
              </div>

              {/* Clip Details */}
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                  {clip.title}
                </h3>
                
                <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-3">
                  <span className="flex items-center">
                    <Clock className="w-3 h-3 mr-1" />
                    {formatDuration(clip.duration)}
                  </span>
                  <span className="flex items-center">
                    {getEmotionIcon()}
                    <span className="ml-1 capitalize">High Energy</span>
                  </span>
                </div>

                {/* Keywords */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {clip.keywords?.slice(0, 3).map((keyword, index) => (
                    <Badge
                      key={index}
                      variant="secondary"
                      className="text-xs"
                      data-testid={`keyword-${keyword}`}
                    >
                      {keyword}
                    </Badge>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-2 mb-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onEditClip?.(clip)}
                    data-testid={`edit-button-${clip.id}`}
                  >
                    <Edit className="w-3 h-3 mr-1" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => handleDownloadClip(clip)}
                    data-testid={`download-button-${clip.id}`}
                  >
                    <Download className="w-3 h-3 mr-1" />
                    Download
                  </Button>
                </div>

                {/* Share Options */}
                <div className="flex justify-center space-x-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => handleShare('TikTok', clip)}
                    data-testid={`share-tiktok-${clip.id}`}
                  >
                    <FaTiktok className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => handleShare('Instagram', clip)}
                    data-testid={`share-instagram-${clip.id}`}
                  >
                    <FaInstagram className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => handleShare('YouTube', clip)}
                    data-testid={`share-youtube-${clip.id}`}
                  >
                    <FaYoutube className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Generate More Button */}
        {onGenerateMore && (
          <div className="text-center">
            <Button
              onClick={onGenerateMore}
              className="bg-gradient-to-r from-secondary-500 to-secondary-600 hover:from-secondary-600 hover:to-secondary-700 shadow-lg hover:shadow-xl"
              data-testid="generate-more-button"
            >
              <Plus className="w-4 h-4 mr-2" />
              Generate More Clips
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
