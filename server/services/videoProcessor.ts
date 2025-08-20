import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import { openaiService } from "./openai";
import { s3Storage } from "./s3Storage";
import { storage } from "../storage";
import { HighlightSegment } from "@shared/schema";

const execAsync = promisify(exec);

export interface VideoInfo {
  duration: number;
  width: number;
  height: number;
  fps: number;
  format: string;
}

export class VideoProcessor {
  private tempDir = "/tmp/autoreel";

  constructor() {
    // Ensure temp directory exists
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async getVideoInfo(videoPath: string): Promise<VideoInfo> {
    try {
      const { stdout } = await execAsync(
        `ffprobe -v quiet -print_format json -show_format -show_streams "${videoPath}"`
      );
      
      const info = JSON.parse(stdout);
      const videoStream = info.streams.find((s: any) => s.codec_type === "video");
      
      return {
        duration: parseFloat(info.format.duration),
        width: videoStream.width,
        height: videoStream.height,
        fps: eval(videoStream.r_frame_rate), // e.g., "30/1" -> 30
        format: info.format.format_name,
      };
    } catch (error) {
      throw new Error(`Failed to get video info: ${error.message}`);
    }
  }

  async extractAudio(videoPath: string): Promise<string> {
    const audioPath = path.join(this.tempDir, `audio_${Date.now()}.wav`);
    
    try {
      await execAsync(
        `ffmpeg -i "${videoPath}" -ac 1 -ar 16000 -f wav "${audioPath}" -y`
      );
      return audioPath;
    } catch (error) {
      throw new Error(`Failed to extract audio: ${error.message}`);
    }
  }

  async downloadVideo(url: string): Promise<string> {
    const outputPath = path.join(this.tempDir, `video_${Date.now()}.mp4`);
    
    try {
      // Use yt-dlp to download video
      await execAsync(
        `yt-dlp -f "best[height<=1080]" -o "${outputPath}" "${url}"`
      );
      
      if (!fs.existsSync(outputPath)) {
        throw new Error("Video download failed - file not found");
      }
      
      return outputPath;
    } catch (error) {
      throw new Error(`Failed to download video: ${error.message}`);
    }
  }

  async createVerticalClip(
    videoPath: string,
    segment: HighlightSegment,
    jobId: string,
    clipId: string,
    options: {
      resolution: string;
      captionsEnabled: boolean;
      emojisEnabled: boolean;
      transcript?: any;
    }
  ): Promise<{ videoUrl: string; thumbnailUrl: string }> {
    const outputPath = path.join(this.tempDir, `clip_${clipId}.mp4`);
    const thumbnailPath = path.join(this.tempDir, `thumb_${clipId}.jpg`);
    
    try {
      const videoInfo = await this.getVideoInfo(videoPath);
      const { start, end } = segment;
      const duration = end - start;
      
      // Determine output resolution
      const height = options.resolution === "1080p" ? 1920 : 1280;
      const width = Math.round(height * (9/16)); // 9:16 aspect ratio
      
      let ffmpegCommand = `ffmpeg -ss ${start} -i "${videoPath}" -t ${duration}`;
      
      // Video filters for vertical conversion
      const filters = [
        `scale=${width}:${height}:force_original_aspect_ratio=increase`,
        `crop=${width}:${height}`,
        "fps=30"
      ];
      
      // Add captions if enabled and transcript available
      if (options.captionsEnabled && options.transcript) {
        const captionsPath = await this.generateCaptions(
          options.transcript,
          segment,
          clipId,
          options.emojisEnabled
        );
        filters.push(`subtitles=${captionsPath.replace(/:/g, '\\:')}`);
      }
      
      ffmpegCommand += ` -vf "${filters.join(',')}" -c:v libx264 -preset fast -crf 23 -c:a aac -b:a 128k "${outputPath}" -y`;
      
      await execAsync(ffmpegCommand);
      
      // Generate thumbnail
      await execAsync(
        `ffmpeg -ss ${start + duration / 2} -i "${videoPath}" -vframes 1 -vf "scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}" "${thumbnailPath}" -y`
      );
      
      // Upload to S3
      const videoUrl = await s3Storage.uploadFile(outputPath, `clips/${jobId}/${clipId}.mp4`);
      const thumbnailUrl = await s3Storage.uploadFile(thumbnailPath, `thumbnails/${jobId}/${clipId}.jpg`);
      
      // Cleanup temp files
      this.cleanupFile(outputPath);
      this.cleanupFile(thumbnailPath);
      
      return { videoUrl, thumbnailUrl };
      
    } catch (error) {
      this.cleanupFile(outputPath);
      this.cleanupFile(thumbnailPath);
      throw new Error(`Failed to create vertical clip: ${error.message}`);
    }
  }

  private async generateCaptions(
    transcript: any,
    segment: HighlightSegment,
    clipId: string,
    emojisEnabled: boolean
  ): Promise<string> {
    const captionsPath = path.join(this.tempDir, `captions_${clipId}.ass`);
    
    try {
      // Filter words within the segment timeframe
      const segmentWords = transcript.words?.filter((word: any) =>
        word.start >= segment.start && word.end <= segment.end
      ) || [];
      
      // Generate ASS subtitle file with dynamic styling
      let assContent = `[Script Info]
Title: AutoReel Captions
ScriptType: v4.00+

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,3,2,2,10,10,10,1
Style: Highlight,Arial,52,&H0000FFFF,&H000000FF,&H00000000,&H80000000,1,0,0,0,110,110,0,0,1,3,2,2,10,10,10,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

      // Group words into 3-4 second chunks for better readability
      const chunks: any[] = [];
      let currentChunk: any[] = [];
      let chunkStart = segmentWords[0]?.start || segment.start;
      
      for (const word of segmentWords) {
        if (!currentChunk.length) {
          chunkStart = word.start;
        }
        
        currentChunk.push(word);
        
        // Create chunk every 3-4 seconds or 6-8 words
        if (word.end - chunkStart >= 3.5 || currentChunk.length >= 7) {
          chunks.push({
            start: chunkStart - segment.start, // Relative to clip start
            end: word.end - segment.start,
            words: [...currentChunk]
          });
          currentChunk = [];
        }
      }
      
      // Add remaining words
      if (currentChunk.length) {
        chunks.push({
          start: chunkStart - segment.start,
          end: currentChunk[currentChunk.length - 1].end - segment.start,
          words: currentChunk
        });
      }
      
      // Generate subtitle lines
      for (const chunk of chunks) {
        let text = chunk.words.map((w: any) => w.word).join(' ');
        
        // Highlight keywords
        for (const keyword of segment.keywords || []) {
          const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
          text = text.replace(regex, `{\\c&H0000FFFF&}$&{\\c&H00FFFFFF&}`);
        }
        
        // Add emojis for emphasis if enabled
        if (emojisEnabled) {
          if (segment.emotion === 'excitement') text += ' 🚀';
          else if (segment.emotion === 'surprise') text += ' 🤯';
          else if (segment.emotion === 'humor') text += ' 😂';
          else if (segment.emotion === 'insight') text += ' 💡';
        }
        
        const startTime = this.formatAssTime(chunk.start);
        const endTime = this.formatAssTime(chunk.end);
        
        assContent += `Dialogue: 0,${startTime},${endTime},Default,,0,0,0,,${text}\n`;
      }
      
      fs.writeFileSync(captionsPath, assContent);
      return captionsPath;
      
    } catch (error) {
      console.error("Caption generation error:", error);
      // Return simple captions as fallback
      const simpleText = transcript.text?.substring(0, 100) || "Generated clip";
      const assContent = `[Script Info]
Title: Simple Captions

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,48,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,3,2,2,10,10,10,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.00,0:00:05.00,Default,,0,0,0,,${simpleText}
`;
      fs.writeFileSync(captionsPath, assContent);
      return captionsPath;
    }
  }
  
  private formatAssTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const centiseconds = Math.floor((seconds % 1) * 100);
    
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
  }

  private cleanupFile(filePath: string): void {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.warn(`Failed to cleanup file ${filePath}:`, error);
    }
  }

  async processVideo(jobId: string): Promise<void> {
    try {
      const job = await storage.getJob(jobId);
      if (!job) throw new Error("Job not found");

      // Update status to transcribing
      await storage.updateJobStatus(jobId, "transcribing", 0.1);

      let videoPath: string;
      
      // Download video if URL, otherwise use uploaded file
      if (job.sourceUrl) {
        videoPath = await this.downloadVideo(job.sourceUrl);
      } else if (job.originalVideoUrl) {
        // Download from S3
        videoPath = await s3Storage.downloadFile(job.originalVideoUrl, `temp_${jobId}.mp4`);
      } else {
        throw new Error("No video source found");
      }

      // Extract audio for transcription
      const audioPath = await this.extractAudio(videoPath);
      
      // Transcribe audio
      const transcript = await openaiService.transcribeAudio(audioPath);
      await storage.updateJobTranscript(jobId, transcript);
      await storage.updateJobStatus(jobId, "analyzing", 0.4);

      // Detect highlights
      const highlights = await openaiService.detectHighlights(
        transcript.text,
        transcript.duration,
        transcript.words
      );
      await storage.updateJobHighlights(jobId, highlights);
      await storage.updateJobStatus(jobId, "clipping", 0.6);

      // Generate clips
      const clips = [];
      for (let i = 0; i < highlights.length; i++) {
        const segment = highlights[i];
        
        const clipData = {
          jobId,
          userId: job.userId,
          title: segment.title,
          description: `AI-generated clip from ${segment.start}s to ${segment.end}s`,
          startTime: segment.start,
          endTime: segment.end,
          duration: segment.end - segment.start,
          confidence: segment.confidence,
          keywords: segment.keywords,
          resolution: "720p",
          captionsEnabled: true,
          emojisEnabled: true,
        };

        const clip = await storage.createClip(clipData);
        
        try {
          // Generate the actual video clip
          const { videoUrl, thumbnailUrl } = await this.createVerticalClip(
            videoPath,
            segment,
            jobId,
            clip.id,
            {
              resolution: "720p",
              captionsEnabled: true,
              emojisEnabled: true,
              transcript,
            }
          );
          
          // Generate signed download URL (valid for 7 days)
          const downloadUrl = await s3Storage.getSignedUrl(videoUrl, 7 * 24 * 60 * 60);
          
          await storage.updateClipUrls(clip.id, videoUrl, thumbnailUrl, downloadUrl);
          clips.push({ ...clip, videoUrl, thumbnailUrl, downloadUrl });
          
        } catch (clipError) {
          console.error(`Failed to generate clip ${clip.id}:`, clipError);
          // Continue with other clips
        }
        
        // Update progress
        const progress = 0.6 + (0.4 * (i + 1)) / highlights.length;
        await storage.updateJobStatus(jobId, "clipping", progress);
      }

      // Cleanup temp files
      this.cleanupFile(videoPath);
      this.cleanupFile(audioPath);

      // Mark job as completed
      await storage.updateJobStatus(jobId, "completed", 1.0);
      
    } catch (error) {
      console.error(`Video processing failed for job ${jobId}:`, error);
      await storage.updateJobStatus(jobId, "failed", 0, error.message);
    }
  }
}

export const videoProcessor = new VideoProcessor();
