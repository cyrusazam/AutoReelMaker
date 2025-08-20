import { sql, relations } from "drizzle-orm";
import {
  pgTable,
  varchar,
  text,
  timestamp,
  json,
  integer,
  boolean,
  real,
  index,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  plan: varchar("plan").default("free"), // free, pro, enterprise
  creditsUsed: integer("credits_used").default(0),
  creditsLimit: integer("credits_limit").default(3),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Video processing jobs
export const jobs = pgTable("jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  status: varchar("status").notNull(), // pending, transcribing, analyzing, clipping, completed, failed
  originalVideoUrl: varchar("original_video_url"),
  originalFileName: varchar("original_file_name"),
  videoType: varchar("video_type"), // upload, youtube, zoom, vimeo
  sourceUrl: text("source_url"), // original URL if from external source
  transcript: json("transcript"), // { text: string, words: Array<{word: string, start: number, end: number}> }
  highlights: json("highlights"), // Array<{start: number, end: number, confidence: number, title: string, keywords: string[]}>
  processingProgress: real("processing_progress").default(0), // 0-1
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Generated clips
export const clips = pgTable("clips", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").references(() => jobs.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  title: varchar("title").notNull(),
  description: text("description"),
  startTime: real("start_time").notNull(), // seconds
  endTime: real("end_time").notNull(), // seconds
  duration: real("duration").notNull(), // seconds
  confidence: real("confidence").notNull(), // 0-1
  keywords: json("keywords").$type<string[]>(), // Array of keywords
  videoUrl: varchar("video_url"), // S3 URL to generated clip
  thumbnailUrl: varchar("thumbnail_url"), // S3 URL to thumbnail
  downloadUrl: varchar("download_url"), // Signed S3 URL for download
  resolution: varchar("resolution").default("720p"), // 720p, 1080p
  captionsEnabled: boolean("captions_enabled").default(true),
  emojisEnabled: boolean("emojis_enabled").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const jobsRelations = relations(jobs, ({ one, many }) => ({
  user: one(users, {
    fields: [jobs.userId],
    references: [users.id],
  }),
  clips: many(clips),
}));

export const clipsRelations = relations(clips, ({ one }) => ({
  job: one(jobs, {
    fields: [clips.jobId],
    references: [jobs.id],
  }),
  user: one(users, {
    fields: [clips.userId],
    references: [users.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  jobs: many(jobs),
  clips: many(clips),
}));

// Zod schemas
export const insertJobSchema = createInsertSchema(jobs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertClipSchema = createInsertSchema(clips).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = typeof users.$inferInsert;

export type Job = typeof jobs.$inferSelect;
export type InsertJob = z.infer<typeof insertJobSchema>;

export type Clip = typeof clips.$inferSelect;
export type InsertClip = z.infer<typeof insertClipSchema>;

// API response types
export type JobWithClips = Job & {
  clips: Clip[];
};

export type ProcessingStatus = {
  jobId: string;
  status: string;
  progress: number;
  currentStage: string;
  transcript?: any;
  highlights?: any[];
  clips?: Clip[];
  errorMessage?: string;
};

export type HighlightSegment = {
  start: number;
  end: number;
  confidence: number;
  title: string;
  keywords: string[];
  emotion?: string;
};
