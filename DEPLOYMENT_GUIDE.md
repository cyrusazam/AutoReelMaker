# Free OpusClip - Complete Deployment Guide

A production-ready free alternative to OpusClip with AI-powered video-to-short-clips functionality.

## 📦 What's Included

**Two ZIP files are ready for deployment:**

### 1. `frontend.zip` - Next.js Frontend (Netlify)
- Clean, modern UI similar to Opus.pro
- Supabase authentication (signup/login)
- Video upload interface (files + URLs)
- Real-time processing dashboard
- Responsive design for mobile/desktop

### 2. `backend.zip` - Node.js API (Render.com)
- Video upload & URL download (yt-dlp)
- OpenAI Whisper transcription
- GPT-4 highlight detection
- FFmpeg video processing
- Vertical format conversion (9:16)
- JWT authentication with Supabase

---

## 🚀 Step-by-Step Deployment

### Prerequisites

You'll need accounts for:
- [Netlify](https://netlify.com) (Frontend hosting - Free)
- [Render.com](https://render.com) (Backend hosting - Free)
- [Supabase](https://supabase.com) (Database & Auth - Free)
- [OpenAI](https://openai.com) (AI processing - Pay per use)

---

## Phase 1: Setup Supabase (Database & Authentication)

1. **Create Supabase Project:**
   - Go to [supabase.com](https://supabase.com)
   - Create a new project
   - Choose a region close to your users
   - Note down your project URL and keys

2. **Configure Authentication:**
   - Go to Authentication > Settings
   - Enable email authentication
   - Set site URL to your future Netlify domain
   - Configure email templates (optional)

3. **Get Environment Variables:**
   ```
   SUPABASE_URL: https://your-project.supabase.co
   SUPABASE_ANON_KEY: eyJhb... (found in API settings)
   SUPABASE_SERVICE_KEY: eyJhb... (found in API settings - keep secret!)
   ```

---

## Phase 2: Deploy Backend API (Render.com)

1. **Extract backend.zip**
   - Download and extract `backend.zip`
   - You'll see: `server.js`, `package.json`, `render.yaml`, etc.

2. **Deploy to Render:**
   
   **Option A: Git Repository (Recommended)**
   - Upload backend files to a new GitHub repository
   - Connect repository to Render.com
   - Choose "Web Service" deployment type
   
   **Option B: Direct Upload**
   - Go to [render.com](https://render.com)
   - Create new "Web Service"
   - Upload the backend folder directly

3. **Configure Build Settings:**
   ```
   Build Command: npm install
   Start Command: npm start
   Environment: Node.js
   Plan: Free
   ```

4. **Set Environment Variables:**
   ```
   PORT=3001
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_KEY=your-service-key-here
   OPENAI_API_KEY=your-openai-api-key-here
   ```

5. **Deploy & Test:**
   - Deploy the service
   - Note your backend URL (e.g., `https://your-app.onrender.com`)
   - Test health endpoint: `GET https://your-app.onrender.com/health`

---

## Phase 3: Deploy Frontend (Netlify)

1. **Extract frontend.zip**
   - Download and extract `frontend.zip`
   - You'll see: `src/`, `package.json`, `netlify.toml`, etc.

2. **Configure Environment Variables:**
   
   Create `.env.local` (for local development):
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.onrender.com
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

3. **Deploy to Netlify:**
   
   **Option A: Drag & Drop (Quick)**
   - Build locally: `npm install && npm run build`
   - Drag the `out` folder to Netlify deploy area
   
   **Option B: Git Repository (Recommended)**
   - Upload frontend files to GitHub repository
   - Connect to Netlify
   - Build settings are already configured in `netlify.toml`

4. **Set Netlify Environment Variables:**
   - Go to Site settings > Environment variables
   - Add the same variables from `.env.local`
   - Redeploy the site

5. **Update Supabase Site URL:**
   - Go back to Supabase > Authentication > Settings
   - Set Site URL to your Netlify domain (e.g., `https://your-app.netlify.app`)

---

## Phase 4: Testing & Verification

### 1. Test Authentication Flow
- Visit your Netlify frontend
- Try signing up with a new account
- Check email for verification (if enabled)
- Try logging in

### 2. Test Video Processing
- Log into dashboard
- Try uploading a small MP4 file
- Try a YouTube URL
- Monitor processing status

### 3. Check API Health
- Visit `https://your-backend.onrender.com/health`
- Should return: `{"status":"OK","timestamp":"..."}`

---

## 🔧 Environment Variables Reference

### Frontend (.env.local)
| Variable | Example | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `https://api.onrender.com` | Backend API URL |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://proj.supabase.co` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhb...` | Supabase anonymous key |

### Backend (.env)
| Variable | Example | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Server port (auto-set on Render) |
| `SUPABASE_URL` | `https://proj.supabase.co` | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | `eyJhb...` | Supabase service role key |
| `OPENAI_API_KEY` | `sk-...` | OpenAI API key |

---

## 📋 Post-Deployment Checklist

- [ ] Supabase project created and configured
- [ ] Backend API deployed and health check passes
- [ ] Frontend deployed and loads correctly
- [ ] Environment variables set in both platforms
- [ ] Authentication signup/login works
- [ ] Video upload accepts files
- [ ] URL download works (test with YouTube)
- [ ] Processing pipeline completes
- [ ] Video clips can be downloaded

---

## 🚨 Troubleshooting

### Common Issues

**"Authentication failed"**
- Check SUPABASE_SERVICE_KEY is correct
- Verify Supabase site URL matches your frontend domain

**"Upload failed"**
- Check file size (max 500MB)
- Verify backend environment variables
- Check Render.com logs

**"Processing stuck"**
- Check OpenAI API key and credits
- Monitor backend logs for FFmpeg errors
- Verify yt-dlp can download the URL

**"Download not working"**
- Check if clips were created in backend
- Verify file paths and permissions

### Getting Help

1. **Check logs:**
   - Render.com: View deployment logs
   - Netlify: Check function logs
   - Supabase: Monitor auth logs

2. **Test components individually:**
   - Test API endpoints with curl/Postman
   - Check Supabase dashboard for user data
   - Verify OpenAI API key with a test call

---

## 🎉 Success!

Once deployed, you'll have a fully functional free alternative to OpusClip that can:

- ✅ Accept video uploads and URLs
- ✅ Generate AI-powered transcripts
- ✅ Detect engaging highlights automatically  
- ✅ Create vertical short clips optimized for social media
- ✅ Provide download links for all processed clips

Your users can now create viral short clips from long videos completely free!

---

## 📈 Scaling Considerations

**Free Tier Limits:**
- Netlify: 100GB bandwidth/month
- Render: 750 hours/month (sleeps after 15min inactivity)
- Supabase: 2 projects, 500MB database, 2GB bandwidth
- OpenAI: Pay per API usage

**Upgrade Path:**
- Add Redis for job queuing
- Implement video compression
- Add clip previews/thumbnails
- Support batch processing
- Add social media direct publishing