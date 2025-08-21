# Free OpusClip Frontend

A Next.js frontend for the Free OpusClip application - a free alternative to Opus.pro for creating AI-powered video clips.

## Features

- 🎥 Video upload (MP4/MOV files up to 500MB)
- 🔗 URL support (YouTube, Vimeo, and other platforms)
- 🤖 AI-powered highlight detection
- 📱 Responsive design for mobile and desktop
- 🔐 Supabase authentication
- ⚡ Real-time processing updates

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Styling**: Tailwind CSS
- **Authentication**: Supabase Auth
- **Icons**: Lucide React
- **Deployment**: Netlify (static export)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy environment variables:
```bash
cp .env.example .env.local
```

3. Update environment variables in `.env.local`:
```
NEXT_PUBLIC_API_URL=https://your-backend-url.onrender.com
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

## Development

Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build & Deploy

### Netlify Deployment

1. Build for production:
```bash
npm run build
```

2. The build will create an `out` directory with static files.

3. Deploy to Netlify:
   - Drag and drop the `out` folder to Netlify
   - Or connect your Git repository to Netlify

4. Set environment variables in Netlify dashboard:
   - `NEXT_PUBLIC_API_URL`
   - `NEXT_PUBLIC_SUPABASE_URL` 
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Configuration

The `netlify.toml` file configures:
- Build command: `npm run build`
- Publish directory: `out`
- Redirect rules for SPA routing

## Project Structure

```
src/
├── app/
│   ├── auth/          # Authentication pages
│   ├── dashboard/     # User dashboard
│   ├── globals.css    # Global styles
│   ├── layout.tsx     # Root layout
│   └── page.tsx       # Landing page
├── lib/
│   └── utils.ts       # Utility functions
└── components/        # Reusable components
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_API_URL` | Backend API URL | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key | Yes |

## Features Overview

### Landing Page
- Hero section with clear value proposition
- Feature overview
- Call-to-action buttons

### Authentication
- Email/password signup and login
- Supabase authentication integration
- Protected route handling

### Dashboard
- Video upload interface
- Processing status tracking
- Clip management and download
- User session management

## Deployment Notes

- Uses Next.js static export for Netlify compatibility
- All images are unoptimized for static deployment
- Environment variables must be prefixed with `NEXT_PUBLIC_`
- Backend API URL is configurable via environment variable