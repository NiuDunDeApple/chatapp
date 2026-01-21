# Change: Add Google Image Generation Tool

## Why

Users need the ability to generate images directly within chat conversations. Google's Gemini 3 Pro Image (Nano Banana Pro) model provides high-quality image generation capabilities that should be exposed as an agent tool.

## What Changes

- Add new custom tool `google_image_generation` using Google GenAI SDK
- Tool calls `gemini-3-pro-image-preview` model to generate images
- Generated images are uploaded to Supabase Storage and returned as public URLs
- Tool is disabled by default (manual opt-in via tool selector)
- Requires `GOOGLE_API_KEY` environment variable (already used by chat models)

## Impact

- Affected specs: tools (new capability)
- Affected code:
  - `app/agent/tools/google-image-generation.tool.ts` (new)
  - `app/agent/config/unified-tools.config.ts` (register tool)
  - `app/services/storage.service.ts` (new, for image upload)
