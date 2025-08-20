import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { videoProcessor } from "./services/videoProcessor";
import { s3Storage } from "./services/s3Storage";
import { insertJobSchema } from "@shared/schema";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { randomUUID } from "crypto";



// Rate limiting
const uploadLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  message: "Too many upload attempts, please try again later",
});

const apiLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests, please try again later",
});

// File upload configuration
const upload = multer({
  dest: "/tmp/uploads/",
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["video/mp4", "video/quicktime", "video/x-msvideo"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only MP4, MOV, and AVI files are allowed."));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Configure trust proxy for rate limiting
  app.set('trust proxy', 1);
  
  // Apply rate limiting to all API routes
  app.use("/api", apiLimit);

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // File upload endpoint
  app.post("/api/upload", uploadLimit, upload.single("video"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No video file uploaded" });
      }

      // TODO: In production, implement authentication
      const userId = "anonymous"; // For now, use anonymous user

      // Upload to S3
      const s3Key = `uploads/${userId}/${Date.now()}_${req.file.originalname}`;
      const videoUrl = await s3Storage.uploadFile(req.file.path, s3Key);

      // Create job
      const jobData = {
        userId,
        status: "pending",
        originalVideoUrl: videoUrl,
        originalFileName: req.file.originalname,
        videoType: "upload",
        processingProgress: 0,
      };

      const job = await storage.createJob(jobData);

      // Start processing (in background)
      setImmediate(() => videoProcessor.processVideo(job.id));

      res.json({
        jobId: job.id,
        message: "Video uploaded successfully. Processing started.",
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Upload failed" });
    }
  });

  // URL ingest endpoint
  app.post("/api/ingest", async (req, res) => {
    try {
      const { url } = req.body;
      
      if (!url) {
        return res.status(400).json({ message: "URL is required" });
      }

      // Validate URL format
      const urlPattern = /^https?:\/\/(www\.)?(youtube\.com|youtu\.be|zoom\.us|vimeo\.com)/;
      if (!urlPattern.test(url)) {
        return res.status(400).json({ 
          message: "Invalid URL. Please provide a YouTube, Zoom, or Vimeo URL." 
        });
      }

      // TODO: In production, implement authentication
      const userId = "anonymous";

      // Create job
      const jobData = {
        userId,
        status: "pending",
        sourceUrl: url,
        videoType: url.includes("youtube.com") || url.includes("youtu.be") ? "youtube" :
                  url.includes("zoom.us") ? "zoom" : "vimeo",
        processingProgress: 0,
      };

      const job = await storage.createJob(jobData);

      // Start processing (in background)
      setImmediate(() => videoProcessor.processVideo(job.id));

      res.json({
        jobId: job.id,
        message: "Video URL received. Processing started.",
      });
    } catch (error) {
      console.error("Ingest error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Ingest failed" });
    }
  });

  // Job status endpoint
  app.get("/api/status/:jobId", async (req, res) => {
    try {
      const { jobId } = req.params;
      
      const jobWithClips = await storage.getJobWithClips(jobId);
      if (!jobWithClips) {
        return res.status(404).json({ message: "Job not found" });
      }

      const response = {
        jobId: jobWithClips.id,
        status: jobWithClips.status,
        progress: jobWithClips.processingProgress,
        currentStage: jobWithClips.status,
        transcript: jobWithClips.transcript,
        highlights: jobWithClips.highlights,
        clips: jobWithClips.clips,
        errorMessage: jobWithClips.errorMessage,
        createdAt: jobWithClips.createdAt,
        updatedAt: jobWithClips.updatedAt,
      };

      res.json(response);
    } catch (error) {
      console.error("Status check error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Status check failed" });
    }
  });

  // Get clips for a job
  app.get("/api/clips/:jobId", async (req, res) => {
    try {
      const { jobId } = req.params;
      
      const clips = await storage.getJobClips(jobId);
      
      // Refresh download URLs if they're close to expiring
      const refreshedClips = await Promise.all(
        clips.map(async (clip) => {
          if (clip.videoUrl && (!clip.downloadUrl || isUrlExpiringSoon(clip.downloadUrl))) {
            const newDownloadUrl = await s3Storage.getSignedUrl(clip.videoUrl, 7 * 24 * 60 * 60);
            await storage.updateClipUrls(clip.id, clip.videoUrl, clip.thumbnailUrl || undefined, newDownloadUrl);
            return { ...clip, downloadUrl: newDownloadUrl };
          }
          return clip;
        })
      );

      res.json(refreshedClips);
    } catch (error) {
      console.error("Clips fetch error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Clips fetch failed" });
    }
  });

  // Download clip endpoint
  app.get("/api/download/:clipId", async (req, res) => {
    try {
      const { clipId } = req.params;
      
      const clip = await storage.getClip(clipId);
      if (!clip || !clip.videoUrl) {
        return res.status(404).json({ message: "Clip not found" });
      }

      // Generate fresh signed URL
      const downloadUrl = await s3Storage.getSignedUrl(clip.videoUrl, 3600); // 1 hour

      res.json({ downloadUrl });
    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Download failed" });
    }
  });

  // Cancel processing endpoint
  app.post("/api/cancel/:jobId", async (req, res) => {
    try {
      const { jobId } = req.params;
      
      const job = await storage.getJob(jobId);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      if (job.status === "completed") {
        return res.status(400).json({ message: "Job already completed" });
      }

      await storage.updateJobStatus(jobId, "cancelled", job.processingProgress || undefined);

      res.json({ message: "Job cancelled successfully" });
    } catch (error) {
      console.error("Cancel error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Cancel failed" });
    }
  });

  // Get user jobs (for future authenticated users)
  app.get("/api/jobs", async (req, res) => {
    try {
      // TODO: Get from authenticated user
      const userId = "anonymous";
      const limit = parseInt(req.query.limit as string) || 20;
      
      const jobs = await storage.getUserJobs(userId, limit);
      
      res.json(jobs);
    } catch (error) {
      console.error("Jobs fetch error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Jobs fetch failed" });
    }
  });

  // Error handling middleware
  app.use((error: any, req: any, res: any, next: any) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "File too large. Maximum size is 500MB." });
      }
      if (error.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({ message: "Unexpected file field." });
      }
    }
    
    console.error("Unhandled error:", error);
    res.status(500).json({ message: error.message || "Internal server error" });
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper function to check if URL is expiring soon (within 1 hour)
function isUrlExpiringSoon(url: string): boolean {
  try {
    const urlObj = new URL(url);
    const expires = urlObj.searchParams.get('Expires');
    if (!expires) return false;
    
    const expiryTime = parseInt(expires) * 1000; // Convert to milliseconds
    const now = Date.now();
    const oneHour = 60 * 60 * 1000;
    
    return (expiryTime - now) < oneHour;
  } catch {
    return true; // If we can't parse, assume it's expiring
  }
}
