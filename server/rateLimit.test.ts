import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `test-user-${userId}`,
    email: `user${userId}@example.com`,
    name: `Test User ${userId}`,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

describe("Rate Limiting", () => {
  it("should return correct rate limit status", async () => {
    // Use owner's openId which should exist
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    const result = await caller.panels.checkRateLimit();

    expect(result.limit).toBe(10);
    expect(result.canSubmit).toBeDefined();
    expect(result.remaining).toBeGreaterThanOrEqual(0);
    expect(result.remaining).toBeLessThanOrEqual(10);
  });

  it("should calculate remaining panels correctly", async () => {
    const ctx = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.panels.checkRateLimit();
    
    // Verify the math: remaining = limit - count
    expect(result.remaining).toBe(result.limit - result.count);
    expect(result.canSubmit).toBe(result.count < 10);
  });
});
