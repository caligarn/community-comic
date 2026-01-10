import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, date, index } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Comic stories that users collaborate on
 */
export const stories = mysqlTable("stories", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  creatorId: int("creatorId").notNull().references(() => users.id),
  status: mysqlEnum("status", ["active", "completed", "archived"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Story = typeof stories.$inferSelect;
export type InsertStory = typeof stories.$inferInsert;

/**
 * Individual comic panels within stories
 * panelNumber ensures sequential ordering within each story
 */
export const panels = mysqlTable("panels", {
  id: int("id").autoincrement().primaryKey(),
  storyId: int("storyId").notNull().references(() => stories.id, { onDelete: "cascade" }),
  userId: int("userId").references(() => users.id),
  contributorName: varchar("contributorName", { length: 255 }),
  panelNumber: int("panelNumber").notNull(),
  textContent: text("textContent").notNull(),
  imageUrl: text("imageUrl").notNull(),
  imageKey: text("imageKey").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  storyIdIdx: index("storyId_idx").on(table.storyId),
}));

export type Panel = typeof panels.$inferSelect;
export type InsertPanel = typeof panels.$inferInsert;

/**
 * Track daily panel submissions for rate limiting
 * Each user can submit up to 10 panels per day
 */
export const dailyPanelSubmissions = mysqlTable("dailyPanelSubmissions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  submissionDate: date("submissionDate").notNull(),
  count: int("count").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userDateIdx: index("user_date_idx").on(table.userId, table.submissionDate),
}));

export type DailyPanelSubmission = typeof dailyPanelSubmissions.$inferSelect;
export type InsertDailyPanelSubmission = typeof dailyPanelSubmissions.$inferInsert;
