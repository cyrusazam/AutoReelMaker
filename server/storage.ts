import {
  users,
  jobs,
  clips,
  type User,
  type UpsertUser,
  type Job,
  type InsertJob,
  type Clip,
  type InsertClip,
  type JobWithClips,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserCredits(userId: string, creditsUsed: number): Promise<void>;

  // Job operations
  createJob(job: InsertJob): Promise<Job>;
  getJob(id: string): Promise<Job | undefined>;
  getJobWithClips(id: string): Promise<JobWithClips | undefined>;
  getUserJobs(userId: string, limit?: number): Promise<Job[]>;
  updateJobStatus(
    id: string,
    status: string,
    progress?: number,
    errorMessage?: string
  ): Promise<void>;
  updateJobTranscript(id: string, transcript: any): Promise<void>;
  updateJobHighlights(id: string, highlights: any[]): Promise<void>;

  // Clip operations
  createClip(clip: InsertClip): Promise<Clip>;
  getClip(id: string): Promise<Clip | undefined>;
  getJobClips(jobId: string): Promise<Clip[]>;
  getUserClips(userId: string, limit?: number): Promise<Clip[]>;
  updateClipUrls(
    id: string,
    videoUrl: string,
    thumbnailUrl?: string,
    downloadUrl?: string
  ): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserCredits(userId: string, creditsUsed: number): Promise<void> {
    await db
      .update(users)
      .set({
        creditsUsed,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  // Job operations
  async createJob(job: InsertJob): Promise<Job> {
    const [newJob] = await db.insert(jobs).values(job).returning();
    return newJob;
  }

  async getJob(id: string): Promise<Job | undefined> {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, id));
    return job;
  }

  async getJobWithClips(id: string): Promise<JobWithClips | undefined> {
    const job = await this.getJob(id);
    if (!job) return undefined;

    const jobClips = await this.getJobClips(id);
    return {
      ...job,
      clips: jobClips,
    };
  }

  async getUserJobs(userId: string, limit: number = 20): Promise<Job[]> {
    return await db
      .select()
      .from(jobs)
      .where(eq(jobs.userId, userId))
      .orderBy(desc(jobs.createdAt))
      .limit(limit);
  }

  async updateJobStatus(
    id: string,
    status: string,
    progress?: number,
    errorMessage?: string
  ): Promise<void> {
    const updates: any = {
      status,
      updatedAt: new Date(),
    };

    if (progress !== undefined) {
      updates.processingProgress = progress;
    }

    if (errorMessage !== undefined) {
      updates.errorMessage = errorMessage;
    }

    await db.update(jobs).set(updates).where(eq(jobs.id, id));
  }

  async updateJobTranscript(id: string, transcript: any): Promise<void> {
    await db
      .update(jobs)
      .set({
        transcript,
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, id));
  }

  async updateJobHighlights(id: string, highlights: any[]): Promise<void> {
    await db
      .update(jobs)
      .set({
        highlights,
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, id));
  }

  // Clip operations
  async createClip(clip: InsertClip): Promise<Clip> {
    const [newClip] = await db.insert(clips).values(clip).returning();
    return newClip;
  }

  async getClip(id: string): Promise<Clip | undefined> {
    const [clip] = await db.select().from(clips).where(eq(clips.id, id));
    return clip;
  }

  async getJobClips(jobId: string): Promise<Clip[]> {
    return await db
      .select()
      .from(clips)
      .where(eq(clips.jobId, jobId))
      .orderBy(desc(clips.confidence));
  }

  async getUserClips(userId: string, limit: number = 50): Promise<Clip[]> {
    return await db
      .select()
      .from(clips)
      .where(eq(clips.userId, userId))
      .orderBy(desc(clips.createdAt))
      .limit(limit);
  }

  async updateClipUrls(
    id: string,
    videoUrl: string,
    thumbnailUrl?: string,
    downloadUrl?: string
  ): Promise<void> {
    const updates: any = {
      videoUrl,
      updatedAt: new Date(),
    };

    if (thumbnailUrl) {
      updates.thumbnailUrl = thumbnailUrl;
    }

    if (downloadUrl) {
      updates.downloadUrl = downloadUrl;
    }

    await db.update(clips).set(updates).where(eq(clips.id, id));
  }
}

export const storage = new DatabaseStorage();
