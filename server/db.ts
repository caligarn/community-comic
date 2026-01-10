import { and, desc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, stories, panels, dailyPanelSubmissions, InsertStory, InsertPanel, InsertDailyPanelSubmission } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Story queries
export async function createStory(story: InsertStory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(stories).values(story);
  return result;
}

export async function getAllStories() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db
    .select({
      id: stories.id,
      title: stories.title,
      description: stories.description,
      status: stories.status,
      createdAt: stories.createdAt,
      updatedAt: stories.updatedAt,
      creatorId: stories.creatorId,
      creatorName: users.name,
      panelCount: sql<number>`(SELECT COUNT(*) FROM ${panels} WHERE ${panels.storyId} = ${stories.id})`,
    })
    .from(stories)
    .leftJoin(users, eq(stories.creatorId, users.id))
    .orderBy(desc(stories.updatedAt));
  
  return result;
}

export async function getStoryById(storyId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db
    .select({
      id: stories.id,
      title: stories.title,
      description: stories.description,
      status: stories.status,
      createdAt: stories.createdAt,
      updatedAt: stories.updatedAt,
      creatorId: stories.creatorId,
      creatorName: users.name,
    })
    .from(stories)
    .leftJoin(users, eq(stories.creatorId, users.id))
    .where(eq(stories.id, storyId))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function updateStory(storyId: number, updates: Partial<InsertStory>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(stories).set(updates).where(eq(stories.id, storyId));
}

export async function deleteStory(storyId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(stories).where(eq(stories.id, storyId));
}

// Panel queries
export async function createPanel(panel: InsertPanel) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(panels).values(panel);
  return result;
}

export async function getPanelsByStoryId(storyId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db
    .select({
      id: panels.id,
      storyId: panels.storyId,
      userId: panels.userId,
      contributorName: panels.contributorName,
      panelNumber: panels.panelNumber,
      textContent: panels.textContent,
      imageUrl: panels.imageUrl,
      imageKey: panels.imageKey,
      createdAt: panels.createdAt,
      userName: users.name,
    })
    .from(panels)
    .leftJoin(users, eq(panels.userId, users.id))
    .where(eq(panels.storyId, storyId))
    .orderBy(panels.panelNumber);
  
  return result;
}

export async function getNextPanelNumber(storyId: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db
    .select({ maxPanel: sql<number>`COALESCE(MAX(${panels.panelNumber}), 0)` })
    .from(panels)
    .where(eq(panels.storyId, storyId));
  
  return (result[0]?.maxPanel ?? 0) + 1;
}

export async function getPanelsByUserId(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db
    .select({
      id: panels.id,
      storyId: panels.storyId,
      storyTitle: stories.title,
      panelNumber: panels.panelNumber,
      textContent: panels.textContent,
      imageUrl: panels.imageUrl,
      createdAt: panels.createdAt,
    })
    .from(panels)
    .leftJoin(stories, eq(panels.storyId, stories.id))
    .where(eq(panels.userId, userId))
    .orderBy(desc(panels.createdAt));
  
  return result;
}

export async function deletePanel(panelId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(panels).where(eq(panels.id, panelId));
}

// Rate limiting queries
export async function getDailySubmissionCount(userId: number, dateStr: string): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db
    .select()
    .from(dailyPanelSubmissions)
    .where(
      and(
        eq(dailyPanelSubmissions.userId, userId),
        sql`${dailyPanelSubmissions.submissionDate} = ${dateStr}`
      )
    )
    .limit(1);
  
  return result.length > 0 ? result[0].count : 0;
}

export async function incrementDailySubmissionCount(userId: number, dateStr: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await db
    .select()
    .from(dailyPanelSubmissions)
    .where(
      and(
        eq(dailyPanelSubmissions.userId, userId),
        sql`${dailyPanelSubmissions.submissionDate} = ${dateStr}`
      )
    )
    .limit(1);
  
  if (existing.length > 0) {
    await db
      .update(dailyPanelSubmissions)
      .set({ count: existing[0].count + 1 })
      .where(eq(dailyPanelSubmissions.id, existing[0].id));
  } else {
    await db.insert(dailyPanelSubmissions).values({
      userId,
      submissionDate: sql`${dateStr}`,
      count: 1,
    });
  }
}
