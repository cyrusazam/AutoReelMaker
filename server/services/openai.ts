import OpenAI from "openai";
import { HighlightSegment } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.WHISPER_API_KEY 
});

export interface TranscriptWord {
  word: string;
  start: number;
  end: number;
}

export interface TranscriptResult {
  text: string;
  words: TranscriptWord[];
  duration: number;
}

export class OpenAIService {
  async transcribeAudio(audioFilePath: string): Promise<TranscriptResult> {
    try {
      const fs = await import("fs");
      const audioReadStream = fs.createReadStream(audioFilePath);

      const transcription = await openai.audio.transcriptions.create({
        file: audioReadStream,
        model: "whisper-1",
        response_format: "verbose_json",
        timestamp_granularities: ["word"],
      });

      return {
        text: transcription.text,
        words: transcription.words || [],
        duration: transcription.duration || 0,
      };
    } catch (error) {
      console.error("Transcription error:", error);
      throw new Error(`Transcription failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  async detectHighlights(
    transcript: string,
    duration: number,
    words: TranscriptWord[]
  ): Promise<HighlightSegment[]> {
    try {
      const prompt = `
Analyze this video transcript and identify the 5-10 best segments for viral short-form content (30-60 seconds each).

Transcript: "${transcript}"
Video Duration: ${duration} seconds

Look for segments with:
- High energy, emotion, laughter, or applause
- Hook phrases like "let me explain", "the secret is", "here's why", "this changes everything"
- Surprising revelations or "aha" moments  
- Strong emotional reactions or excitement
- Clear, complete thoughts that work as standalone clips
- Keywords that indicate valuable content

For each segment, provide:
- start: start time in seconds
- end: end time in seconds (30-60 second duration)
- confidence: score 0-1 based on viral potential
- title: catchy title for the clip
- keywords: array of important keywords/phrases
- emotion: primary emotion (excitement, surprise, humor, insight, etc.)

Return JSON array of segments, ranked by confidence score.
`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are an expert video editor specializing in creating viral short-form content. Analyze transcripts and identify the most engaging segments.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      
      // Validate and ensure we have segments array
      const segments = result.segments || result.highlights || [];
      
      // Filter and validate segments
      return segments
        .filter((segment: any) => 
          segment.start >= 0 && 
          segment.end <= duration && 
          segment.end > segment.start &&
          (segment.end - segment.start) >= 20 && // Minimum 20 seconds
          (segment.end - segment.start) <= 90    // Maximum 90 seconds
        )
        .slice(0, 10) // Limit to 10 segments
        .map((segment: any) => ({
          start: Math.max(0, segment.start),
          end: Math.min(duration, segment.end),
          confidence: Math.min(1, Math.max(0, segment.confidence || 0.5)),
          title: segment.title || "Highlight Clip",
          keywords: Array.isArray(segment.keywords) ? segment.keywords : [],
          emotion: segment.emotion || "insight",
        }));

    } catch (error) {
      console.error("Highlight detection error:", error);
      throw new Error(`Highlight detection failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  async generateClipTitle(transcript: string, keywords: string[]): Promise<string> {
    try {
      const prompt = `
Create a catchy, viral title for a short video clip based on this content:

Transcript: "${transcript}"
Keywords: ${keywords.join(", ")}

Generate a title that:
- Is 5-8 words maximum
- Creates curiosity or urgency
- Uses power words when appropriate
- Would work well on TikTok, Instagram Reels, or YouTube Shorts
- Captures the essence of the content

Return just the title, no explanation.
`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 50,
      });

      return response.choices[0].message.content?.trim().replace(/^"|"$/g, "") || "Amazing Moment";
    } catch (error) {
      console.error("Title generation error:", error);
      return "Amazing Moment";
    }
  }
}

export const openaiService = new OpenAIService();
