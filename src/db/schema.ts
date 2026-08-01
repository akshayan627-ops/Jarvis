import { pgTable, uuid, text, timestamp, jsonb, integer, boolean, varchar } from "drizzle-orm/pg-core";

// ─── Conversations & Messages ───
export const conversations = pgTable("conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  conversationId: uuid("conversation_id").references(() => conversations.id),
  role: text("role").notNull(), // user | assistant | system
  content: text("content").notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Businesses ───
export const businesses = pgTable("businesses", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  niche: text("niche"),
  website: text("website"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  city: text("city"),
  region: text("region"),
  country: text("country"),
  notes: text("notes"),
  tags: text("tags"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ─── Leads ───
export const leads = pgTable("leads", {
  id: uuid("id").defaultRandom().primaryKey(),
  businessId: uuid("business_id").references(() => businesses.id),
  businessName: text("business_name").notNull(),
  niche: text("niche"),
  website: text("website"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  city: text("city"),
  region: text("region"),
  country: text("country"),
  source: text("source"),
  score: integer("score"),
  status: text("status").default("new"), // new | contacted | interested | not_interested | follow_up | closed
  outreachDraft: text("outreach_draft"),
  outreachSent: boolean("outreach_sent").default(false),
  outreachType: text("outreach_type"), // email | sms | call
  outreachDate: timestamp("outreach_date", { withTimezone: true }),
  lastFollowUpDate: timestamp("last_follow_up_date", { withTimezone: true }),
  followUpCount: integer("follow_up_count").default(0),
  interested: boolean("interested").default(false),
  tags: text("tags"),
  notes: text("notes"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ─── Tasks ───
export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").default("pending"), // pending | in_progress | completed | failed
  priority: text("priority").default("medium"), // low | medium | high | urgent
  agentType: text("agent_type"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

// ─── Agent Runs ───
export const agentRuns = pgTable("agent_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  agentType: text("agent_type").notNull(),
  status: text("status").default("running"), // running | completed | failed
  input: jsonb("input"),
  output: jsonb("output"),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

// ─── Approvals ───
export const approvals = pgTable("approvals", {
  id: uuid("id").defaultRandom().primaryKey(),
  actionType: text("action_type").notNull(),
  description: text("description").notNull(),
  status: text("status").default("pending"), // pending | approved | rejected
  payload: jsonb("payload"),
  result: jsonb("result"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

// ─── Notifications ───
export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  read: boolean("read").default(false),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Memories ───
export const memories = pgTable("memories", {
  id: uuid("id").defaultRandom().primaryKey(),
  content: text("content").notNull(),
  category: text("category").default("general"), // general | preference | business | lead | contact | instruction
  source: text("source"),
  pinned: boolean("pinned").default(false),
  tags: text("tags"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Campaigns ───
export const campaigns = pgTable("campaigns", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // lead_outreach | content | follow_up
  status: text("status").default("draft"), // draft | active | paused | completed
  niche: text("niche"),
  region: text("region"),
  targetCount: integer("target_count"),
  completedCount: integer("completed_count").default(0),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ─── Content Projects ───
export const contentProjects = pgTable("content_projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  type: text("type").notNull(), // video | blog | social_post
  status: text("status").default("draft"), // draft | generating | editing | ready | published
  platform: text("platform"), // youtube | tiktok | instagram | twitter | linkedin | all
  aiVideoUrl: text("ai_video_url"),
  aiVideoProvider: text("ai_video_provider"), // runway | pika | heygen | etc
  compiledVideoUrl: text("compiled_video_url"),
  backgroundMusicUrl: text("background_music_url"),
  script: text("script"),
  description: text("description"),
  tags: text("tags"),
  publishedUrls: jsonb("published_urls"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ─── Connectors ───
export const connectors = pgTable("connectors", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // gmail | google_calendar | google_sheets | browserbase | notion | etc
  status: text("status").default("disconnected"), // connected | disconnected | error
  config: jsonb("config"),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Research ───
export const research = pgTable("research", {
  id: uuid("id").defaultRandom().primaryKey(),
  query: text("query").notNull(),
  results: jsonb("results"),
  source: text("source"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Revenue Tracking ───
export const revenue = pgTable("revenue", {
  id: uuid("id").defaultRandom().primaryKey(),
  businessId: uuid("business_id").references(() => businesses.id),
  amount: integer("amount"),
  source: text("source"),
  date: timestamp("date", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});
