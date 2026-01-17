# tools Specification

## Purpose
TBD - created by archiving change add-google-image-tool. Update Purpose after archive.
## Requirements
### Requirement: Google Image Generation Tool

The system SHALL provide a tool named `google_image_generation` that generates images using Google Gemini 3 Pro Image model (`gemini-3-pro-image-preview`).

The tool SHALL accept the following parameters:
- `prompt` (required): Text description of the image to generate
- `aspectRatio` (optional): Image aspect ratio, defaults to "1:1". Supported values: "1:1", "16:9", "9:16", "4:3", "3:4"
- `imageSize` (optional): Output resolution, defaults to "1K". Supported values: "1K", "2K", "4K"

The tool SHALL return a public URL to the generated image stored in Supabase Storage.

The tool SHALL be disabled by default and require manual opt-in via the tool selector.

#### Scenario: Successful image generation

- **WHEN** user provides a valid prompt "A cute cat wearing a wizard hat"
- **THEN** the tool generates an image using `gemini-3-pro-image-preview`
- **AND** uploads the image to Supabase Storage
- **AND** returns a public URL to the uploaded image

#### Scenario: Generation with custom aspect ratio

- **WHEN** user provides prompt "Mountain landscape" with aspectRatio "16:9"
- **THEN** the generated image has 16:9 aspect ratio

#### Scenario: Missing API key

- **WHEN** `GOOGLE_API_KEY` environment variable is not set
- **THEN** the tool returns an error message indicating missing configuration

#### Scenario: Generation failure

- **WHEN** the Google API returns an error or no image data
- **THEN** the tool returns a descriptive error message

