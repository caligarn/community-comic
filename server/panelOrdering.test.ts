import { describe, expect, it } from "vitest";
import * as db from "./db";

describe("Panel Ordering", () => {
  it("should return sequential panel numbers", async () => {
    // Test with a story that likely has panels
    const storyId = 1;
    
    // Get current next panel number
    const nextPanelNumber = await db.getNextPanelNumber(storyId);
    
    // Should be a positive integer
    expect(nextPanelNumber).toBeGreaterThan(0);
    expect(Number.isInteger(nextPanelNumber)).toBe(true);
  });

  it("should return 1 for story with no panels", async () => {
    // Use a very high story ID that likely doesn't exist
    const nonExistentStoryId = 999999;
    
    const nextPanelNumber = await db.getNextPanelNumber(nonExistentStoryId);
    
    expect(nextPanelNumber).toBe(1);
  });

  it("should retrieve panels in correct order", async () => {
    const storyId = 1;
    
    const panels = await db.getPanelsByStoryId(storyId);
    
    // Verify panels are ordered by panelNumber
    for (let i = 1; i < panels.length; i++) {
      expect(panels[i].panelNumber).toBeGreaterThanOrEqual(panels[i - 1].panelNumber);
    }
  });

  it("should handle multiple panels with sequential numbering", async () => {
    const storyId = 1;
    
    // Get panels
    const panels = await db.getPanelsByStoryId(storyId);
    
    if (panels.length > 0) {
      // Verify first panel starts at 1 or higher
      expect(panels[0].panelNumber).toBeGreaterThanOrEqual(1);
      
      // Verify no duplicate panel numbers
      const panelNumbers = panels.map(p => p.panelNumber);
      const uniqueNumbers = new Set(panelNumbers);
      expect(uniqueNumbers.size).toBe(panelNumbers.length);
    }
  });
});
