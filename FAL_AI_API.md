# fal.ai Flux Schnell API Documentation

## Endpoint
`fal-ai/flux/schnell`

## Authentication
- Requires `FAL_KEY` environment variable or manual configuration
- Server-side only (do not expose key in client-side code)

## Request Format
```javascript
const result = await fal.subscribe("fal-ai/flux/schnell", {
  input: {
    prompt: "Your image description here",
    num_inference_steps: 4,  // default: 4
    image_size: "landscape_4_3",  // or custom {width, height}
    seed: 12345,  // optional
    num_images: 1,  // default: 1
    output_format: "jpeg"  // or "png"
  }
});
```

## Response Format
```javascript
{
  images: [
    {
      url: "https://...",
      width: 1024,
      height: 768,
      content_type: "image/jpeg"
    }
  ],
  seed: 12345,
  prompt: "..."
}
```

## Installation
```bash
npm install --save @fal-ai/client
```

## Usage in Node.js
```javascript
import { fal } from "@fal-ai/client";

fal.config({
  credentials: process.env.FAL_KEY
});

const result = await fal.subscribe("fal-ai/flux/schnell", {
  input: { prompt: "..." }
});
```
