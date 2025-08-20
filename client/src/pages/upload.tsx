import React from 'react';
import { Navigation } from '@/components/Navigation';
import { FileUpload } from '@/components/FileUpload';
import { Card, CardContent } from '@/components/ui/card';
import { useLocation } from 'wouter';
import { Brain, Smartphone, MessageSquare } from 'lucide-react';

export default function Upload() {
  const [, setLocation] = useLocation();

  const handleJobCreated = (jobId: string) => {
    setLocation(`/processing?jobId=${jobId}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
            Upload Your Video
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Get started by uploading your video file or pasting a URL from YouTube, Zoom, or Vimeo.
          </p>
        </div>

        <div className="max-w-2xl mx-auto mb-16">
          <FileUpload onJobCreated={handleJobCreated} />
        </div>

        {/* Features Preview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card data-testid="feature-ai-analysis">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Brain className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                AI-Powered Analysis
              </h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                GPT-4 detects the most engaging moments in your content automatically.
              </p>
            </CardContent>
          </Card>
          
          <Card data-testid="feature-vertical-format">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Smartphone className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                Perfect Vertical Format
              </h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Smart 9:16 conversion with face-aware cropping for all platforms.
              </p>
            </CardContent>
          </Card>
          
          <Card data-testid="feature-dynamic-captions">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                Dynamic Captions
              </h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Auto-generated subtitles with keyword highlighting and emoji effects.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
