import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Upload, Link, CloudUpload, Download, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface FileUploadProps {
  onJobCreated: (jobId: string) => void;
}

export function FileUpload({ onJobCreated }: FileUploadProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'url'>('upload');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [processingStage, setProcessingStage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    const file = files[0];
    
    // Validate file type
    if (!['video/mp4', 'video/quicktime', 'video/x-msvideo'].includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload an MP4, MOV, or AVI file.",
        variant: "destructive",
      });
      return;
    }
    
    // Validate file size (500MB)
    if (file.size > 500 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 500MB.",
        variant: "destructive",
      });
      return;
    }

    await uploadFile(file);
  };

  const uploadFile = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);
    setProcessingStage('Uploading video...');

    try {
      const formData = new FormData();
      formData.append('video', file);

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }

      const result = await response.json();
      
      toast({
        title: "Upload successful",
        description: "Your video is now being processed.",
      });

      onJobCreated(result.jobId);

    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      setProcessingStage('');
    }
  };

  const handleUrlSubmit = async () => {
    if (!videoUrl.trim()) {
      toast({
        title: "URL required",
        description: "Please enter a video URL.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setProcessingStage('Importing video...');

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 15, 85));
      }, 300);

      const response = await apiRequest('POST', '/api/ingest', { url: videoUrl });
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      const result = await response.json();
      
      toast({
        title: "Import successful",
        description: "Your video is now being processed.",
      });

      onJobCreated(result.jobId);

    } catch (error) {
      console.error('URL import error:', error);
      toast({
        title: "Import failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      setProcessingStage('');
      setVideoUrl('');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const files = e.dataTransfer.files;
    handleFileSelect(files);
  };

  if (isUploading) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardContent className="p-8">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900/20 mb-4">
              <Settings className="w-8 h-8 text-primary-600 dark:text-primary-400 animate-spin" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {processingStage}
            </h3>
            <Progress value={uploadProgress} className="w-full mb-4" />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              This may take a few minutes...
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardContent className="p-8">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'upload' | 'url')}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="upload" className="flex items-center space-x-2" data-testid="upload-tab">
              <Upload className="w-4 h-4" />
              <span>Upload File</span>
            </TabsTrigger>
            <TabsTrigger value="url" className="flex items-center space-x-2" data-testid="url-tab">
              <Link className="w-4 h-4" />
              <span>Paste URL</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload">
            <div
              className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-12 text-center hover:border-primary-400 dark:hover:border-primary-500 transition-colors cursor-pointer"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              data-testid="upload-zone"
            >
              <CloudUpload className="w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <p className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Drag & drop your video here
              </p>
              <p className="text-gray-600 dark:text-gray-400 mb-4">or click to browse</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Supports MP4, MOV files up to 500MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="video/mp4,video/quicktime,video/x-msvideo"
                onChange={(e) => handleFileSelect(e.target.files)}
                data-testid="file-input"
              />
            </div>
          </TabsContent>

          <TabsContent value="url">
            <div className="space-y-4">
              <Input
                type="url"
                placeholder="Paste YouTube, Zoom, or Vimeo URL here..."
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="w-full"
                data-testid="url-input"
              />
              <Button
                onClick={handleUrlSubmit}
                className="w-full bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700"
                data-testid="import-button"
              >
                <Download className="w-4 h-4 mr-2" />
                Import Video
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
