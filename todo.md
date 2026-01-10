# Community Comic - Project TODO

## Database Schema
- [x] Create stories table (id, title, description, creator, status, timestamps)
- [x] Create panels table (id, storyId, userId, panelNumber, textContent, imageUrl, imageKey, timestamps)
- [x] Create panelSubmissions table for rate limiting tracking (userId, submissionDate, count)

## Backend API
- [x] Story CRUD procedures (create, list, get by id, update, delete)
- [x] Panel creation procedure with AI image generation
- [x] Rate limiting logic (10 panels per day per user)
- [x] Panel listing by story with sequential ordering
- [x] User panel submission history
- [x] Admin procedures for content moderation

## Frontend - Public Interface
- [x] Home page with story browsing interface
- [x] Story detail page showing all panels in sequential order
- [x] Panel creation interface with text input fields
- [x] AI image generation integration for panel artwork
- [x] Story creation form
- [x] Rate limit display and enforcement in UI

## Frontend - Admin Panel
- [x] Admin dashboard layout
- [x] Story management interface
- [x] Panel moderation tools
- [x] User activity monitoring

## Testing & Deployment
- [x] Write vitest tests for rate limiting logic
- [x] Write vitest tests for panel ordering
- [x] Test AI image generation integration
- [x] Create checkpoint for deployment

## New Requirements - Anonymous Access & Redesign
- [x] Remove authentication requirement for panel creation
- [x] Add contributor name field to panels table
- [x] Integrate fal.ai Flux Schnell API for image generation
- [x] Request fal.ai API key from user
- [x] Update backend to use Flux Schnell instead of built-in image generation
- [x] Remove rate limiting (no longer needed without user accounts)
- [x] Redesign frontend as comic book page gallery view
- [x] Implement page turning functionality (6 panels per page)
- [x] Add name input field to panel creation form
- [x] Update admin panel to work with anonymous contributions
- [x] Test new image generation and gallery interface

## New Requirements - Context-Aware Image Generation
- [x] Remove separate image prompt field from panel creation
- [x] Automatically generate images from text content
- [x] Add "comic book style" to all image generation prompts
- [x] Include previous panel context in image generation for narrative continuity
- [x] Update backend to fetch previous panels and build contextual prompt
- [x] Update frontend to remove imagePrompt input field
- [x] Show previous panel context in the creation dialog
