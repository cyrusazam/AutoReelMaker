# AutoReel Maker + Free OpusClip Projects

## Overview

This workspace contains two production-ready AI video editing applications:

### 1. AutoReel Maker (Completed)
AutoReel Maker is an AI-powered video editing application that automatically transforms long-form videos into short, vertical social media clips. The application analyzes videos using GPT-4 to identify the most engaging moments, then creates optimized 9:16 vertical clips with auto-generated captions, keyword highlighting, and dynamic effects. It supports multiple input sources including file uploads (MP4/MOV) and URLs from YouTube, Zoom, and Vimeo platforms.

### 2. Free OpusClip (NEW - August 21, 2025)
Free OpusClip is a complete Next.js + Supabase alternative to Opus.pro, built as a separate application with modern tech stack:
- **Frontend**: Next.js 14 + TailwindCSS (Netlify deployment)
- **Backend**: Node.js + Express (Render.com deployment) 
- **Features**: Full authentication system, video upload/URL processing, AI transcription with OpenAI Whisper, GPT-4 highlight detection, FFmpeg video processing, vertical format conversion
- **Deployment**: Production-ready ZIP files created (`frontend.zip`, `backend.zip`) with complete deployment guide

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Full-Stack Monorepo Structure
The application follows a monorepo pattern with shared TypeScript types and schemas between frontend and backend, enabling type-safe communication and consistent data models across the entire stack.

### Frontend Architecture
- **React 18 with TypeScript**: Modern React application using functional components and hooks
- **Vite Build System**: Fast development server and optimized production builds
- **Tailwind CSS + Shadcn/UI**: Utility-first styling with a comprehensive component library
- **TanStack Query**: Server state management with caching, background updates, and optimistic updates
- **Wouter Router**: Lightweight client-side routing solution

### Backend Architecture
- **Node.js + Express**: RESTful API server with middleware for rate limiting, file uploads, and error handling
- **Drizzle ORM**: Type-safe database operations with PostgreSQL
- **FFmpeg Integration**: Video processing pipeline for format conversion, cropping, and subtitle rendering
- **Multer**: File upload handling with validation and temporary storage

### AI Processing Pipeline
- **OpenAI Whisper**: Audio transcription with word-level timestamps
- **GPT-4**: Content analysis for identifying viral moments and generating metadata
- **Highlight Detection**: AI-driven selection of 5-10 optimal segments based on engagement patterns, emotional content, and semantic novelty

### Video Processing Workflow
- **Multi-format Input**: Support for MP4/MOV uploads and URL-based downloads via yt-dlp
- **Smart Vertical Conversion**: Automatic 9:16 aspect ratio conversion with intelligent cropping
- **Dynamic Subtitle System**: ASS/SRT subtitle generation with keyword highlighting and emoji effects
- **Progressive Enhancement**: Optional background music, auto-zoom, and platform-specific templates

### Data Storage Strategy
- **PostgreSQL Database**: User accounts, job tracking, and clip metadata storage
- **AWS S3 Storage**: Original video files, processed clips, and thumbnails with CDN distribution
- **Session Management**: PostgreSQL-backed sessions with connect-pg-simple

### Authentication & Authorization
- **Session-based Auth**: Server-side session management with optional OAuth integration
- **Rate Limiting**: IP-based request throttling for upload and API endpoints
- **Credit System**: Usage tracking with plan-based quotas (free tier: 3 clips, pro: unlimited)

### Real-time Processing Updates
- **Polling-based Status**: Client polls job status every 2 seconds during processing
- **Progress Tracking**: Multi-stage progress reporting through transcription, analysis, and clipping phases
- **Error Handling**: Comprehensive error states with user-friendly messaging

## External Dependencies

### AI Services
- **OpenAI API**: GPT-4 for content analysis and Whisper for transcription
- **Alternative Options**: AssemblyAI support for transcription (configurable via environment)

### Cloud Infrastructure
- **AWS S3**: Primary file storage with bucket configuration for videos, clips, and thumbnails
- **Alternative Storage**: Adapters for Supabase Storage and Firebase (configurable)

### Video Processing Tools
- **FFmpeg**: Required system dependency for all video operations
- **yt-dlp**: Python tool for downloading videos from external URLs

### Database
- **PostgreSQL**: Primary database with Neon.tech serverless support
- **Connection Pooling**: @neondatabase/serverless for scalable connections

### Development Dependencies
- **Replit Integration**: Development banner and cartographer plugin for Replit environment
- **TypeScript**: Full type safety across frontend, backend, and shared modules
- **ESBuild**: Production bundle optimization for server code