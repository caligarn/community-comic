import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { generateImage } from "./_core/imageGeneration";
import { nanoid } from "nanoid";
import { storagePut } from "./storage";
import * as db from "./db";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  stories: router({
    list: publicProcedure.query(async () => {
      return await db.getAllStories();
    }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const story = await db.getStoryById(input.id);
        if (!story) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Story not found' });
        }
        return story;
      }),

    create: protectedProcedure
      .input(z.object({
        title: z.string().min(1).max(255),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const result = await db.createStory({
          title: input.title,
          description: input.description || null,
          creatorId: ctx.user.id,
        });
        return { id: Number((result as any).insertId) };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().min(1).max(255).optional(),
        description: z.string().optional(),
        status: z.enum(['active', 'completed', 'archived']).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...updates } = input;
        await db.updateStory(id, updates);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteStory(input.id);
        return { success: true };
      }),
  }),

  panels: router({
    listByStory: publicProcedure
      .input(z.object({ storyId: z.number() }))
      .query(async ({ input }) => {
        return await db.getPanelsByStoryId(input.storyId);
      }),

    listByUser: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getPanelsByUserId(ctx.user.id);
      }),

    checkRateLimit: protectedProcedure
      .query(async ({ ctx }) => {
        const today = new Date().toISOString().split('T')[0];
        const count = await db.getDailySubmissionCount(ctx.user.id, today);
        const remaining = Math.max(0, 10 - count);
        return {
          count,
          remaining,
          limit: 10,
          canSubmit: count < 10,
        };
      }),

    create: protectedProcedure
      .input(z.object({
        storyId: z.number(),
        textContent: z.string().min(1),
        imagePrompt: z.string().min(1),
      }))
      .mutation(async ({ ctx, input }) => {
        // Check rate limit
        const today = new Date().toISOString().split('T')[0];
        const submissionCount = await db.getDailySubmissionCount(ctx.user.id, today);
        
        if (submissionCount >= 10) {
          throw new TRPCError({
            code: 'TOO_MANY_REQUESTS',
            message: 'Daily panel limit reached (10 panels per day)',
          });
        }

        // Verify story exists
        const story = await db.getStoryById(input.storyId);
        if (!story) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Story not found' });
        }

        // Generate image
        const imageResult = await generateImage({
          prompt: input.imagePrompt,
        });
        
        if (!imageResult.url) {
          throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Failed to generate image' });
        }

        // Download and re-upload to our S3 for persistence
        const imageResponse = await fetch(imageResult.url);
        if (!imageResponse.ok) {
          throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Failed to download generated image' });
        }
        
        const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
        const imageKey = `panels/${ctx.user.id}/${nanoid()}.png`;
        const storageResult = await storagePut(imageKey, imageBuffer, 'image/png');
        const persistentUrl = storageResult.url;

        // Get next panel number
        const panelNumber = await db.getNextPanelNumber(input.storyId);

        // Create panel
        const result = await db.createPanel({
          storyId: input.storyId,
          userId: ctx.user.id,
          panelNumber,
          textContent: input.textContent,
          imageUrl: persistentUrl,
          imageKey,
        });

        // Increment rate limit counter
        await db.incrementDailySubmissionCount(ctx.user.id, today);

        return {
          id: Number((result as any).insertId),
          panelNumber,
          imageUrl: persistentUrl,
        };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deletePanel(input.id);
        return { success: true };
      }),
  }),

  admin: router({
    getAllStories: adminProcedure
      .query(async () => {
        return await db.getAllStories();
      }),

    getAllPanels: adminProcedure
      .input(z.object({
        storyId: z.number().optional(),
      }))
      .query(async ({ input }) => {
        if (input.storyId) {
          return await db.getPanelsByStoryId(input.storyId);
        }
        // For admin, we could add a query to get all panels across all stories
        return [];
      }),
  }),
});

export type AppRouter = typeof appRouter;
