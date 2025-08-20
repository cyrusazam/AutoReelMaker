# AutoReel Maker

AI-powered video editing that automatically finds the best moments and creates perfect Reels, TikToks, and Shorts in minutes.

## Features

- **AI-Powered Analysis**: GPT-4 detects the most engaging moments in your content automatically
- **Perfect Vertical Format**: Smart 9:16 conversion with face-aware cropping for all platforms
- **Dynamic Captions**: Auto-generated subtitles with keyword highlighting and emoji effects
- **Multiple Input Sources**: Support for MP4/MOV uploads and YouTube/Zoom/Vimeo URLs
- **Professional Output**: Export in 720p or 1080p with optimized compression
- **Real-time Processing**: Live progress tracking through transcription, analysis, and clipping phases

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite build tool
- Tailwind CSS for styling
- Shadcn/UI components
- TanStack Query for state management
- Wouter for routing

### Backend
- Node.js with Express
- FFmpeg for video processing
- OpenAI GPT-4 and Whisper for AI analysis
- AWS S3 for file storage
- PostgreSQL with Drizzle ORM
- yt-dlp for video downloading

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database
- AWS S3 bucket
- OpenAI API key
- FFmpeg installed

### Environment Setup

1. Copy the environment template:
```bash
cp .env.example .env
