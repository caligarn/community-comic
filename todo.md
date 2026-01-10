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
- [ ] Create checkpoint for deployment
