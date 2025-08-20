import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Mic, Search, Scissors, CheckCircle } from 'lucide-react';
import { ProcessingStatus } from '@shared/schema';

interface ProcessingDashboardProps {
  status: ProcessingStatus;
  onCancel?: () => void;
}

export function ProcessingDashboard({ status, onCancel }: ProcessingDashboardProps) {
  const getStageIcon = (stage: string, isActive: boolean, isCompleted: boolean) => {
    const iconProps = {
      className: `w-6 h-6 ${
        isCompleted 
          ? 'text-green-600 dark:text-green-400' 
          : isActive 
            ? 'text-primary-600 dark:text-primary-400' 
            : 'text-gray-400'
      }`,
    };

    switch (stage) {
      case 'transcribing':
        return <Mic {...iconProps} />;
      case 'analyzing':
        return <Search {...iconProps} />;
      case 'clipping':
        return <Scissors {...iconProps} />;
      default:
        return <CheckCircle {...iconProps} />;
    }
  };

  const getStageProgress = (stage: string, overallProgress: number) => {
    switch (stage) {
      case 'transcribing':
        return Math.min(100, overallProgress * 250); // 0-40% maps to 0-100%
      case 'analyzing':
        return overallProgress > 0.4 ? Math.min(100, (overallProgress - 0.4) * 500) : 0; // 40-60% maps to 0-100%
      case 'clipping':
        return overallProgress > 0.6 ? Math.min(100, (overallProgress - 0.6) * 250) : 0; // 60-100% maps to 0-100%
      default:
        return 100;
    }
  };

  const stages = [
    {
      id: 'transcribing',
      title: 'Transcribing Audio',
      description: 'Converting speech to text with timestamps',
      isActive: status.status === 'transcribing',
      isCompleted: status.progress > 0.4,
    },
    {
      id: 'analyzing',
      title: 'Finding Highlights',
      description: 'AI analyzing content for viral moments',
      isActive: status.status === 'analyzing',
      isCompleted: status.progress > 0.6,
    },
    {
      id: 'clipping',
      title: 'Generating Clips',
      description: 'Creating vertical videos with captions',
      isActive: status.status === 'clipping',
      isCompleted: status.progress >= 1.0,
    },
  ];

  return (
    <div className="py-16 bg-gray-50 dark:bg-gray-800">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Processing Your Video
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            AI is analyzing your content to create the perfect clips
          </p>
        </div>

        <div className="space-y-6" data-testid="processing-stages">
          {stages.map((stage) => (
            <Card 
              key={stage.id} 
              className={`transition-all duration-300 ${
                stage.isActive ? 'ring-2 ring-primary-500 ring-opacity-50' : ''
              }`}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      stage.isCompleted 
                        ? 'bg-green-100 dark:bg-green-900/20' 
                        : stage.isActive 
                          ? 'bg-primary-100 dark:bg-primary-900/20' 
                          : 'bg-gray-100 dark:bg-gray-800'
                    }`}>
                      {getStageIcon(stage.id, stage.isActive, stage.isCompleted)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {stage.title}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {stage.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-32">
                      <Progress 
                        value={getStageProgress(stage.id, status.progress)} 
                        className="h-2"
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400 min-w-[3rem]">
                      {Math.round(getStageProgress(stage.id, status.progress))}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Overall Progress */}
        <div className="mt-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              Overall Progress
            </span>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {Math.round(status.progress * 100)}%
            </span>
          </div>
          <Progress value={status.progress * 100} className="h-3" />
        </div>

        {/* Cancel Button */}
        {onCancel && status.status !== 'completed' && status.status !== 'failed' && (
          <div className="text-center mt-8">
            <Button 
              variant="ghost" 
              onClick={onCancel}
              data-testid="cancel-button"
            >
              Cancel Processing
            </Button>
          </div>
        )}

        {/* Error Message */}
        {status.errorMessage && (
          <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-800 dark:text-red-200 text-sm">
              <strong>Error:</strong> {status.errorMessage}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
