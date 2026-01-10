import { describe, expect, it } from "vitest";
import { fal } from "@fal-ai/client";

describe("fal.ai API Integration", () => {
  it("should successfully authenticate and generate an image with Flux Schnell", async () => {
    // Configure fal.ai client with API key
    fal.config({
      credentials: process.env.FAL_KEY
    });

    // Test with a simple prompt
    const result = await fal.subscribe("fal-ai/flux/schnell", {
      input: {
        prompt: "A simple red circle on white background",
        num_inference_steps: 4,
        num_images: 1,
      },
      timeout: 60000, // 60 second timeout
    });

    // Verify response structure
    expect(result).toBeDefined();
    expect(result.data).toBeDefined();
    expect(result.data.images).toBeDefined();
    expect(result.data.images.length).toBeGreaterThan(0);
    expect(result.data.images[0].url).toBeDefined();
    expect(typeof result.data.images[0].url).toBe("string");
    expect(result.data.images[0].url).toMatch(/^https?:\/\//);
  }, 90000); // 90 second test timeout
});
