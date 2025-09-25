# Reddit Autopilot Implementation Plan

## Backend Implementation

### 1. Cron Job (Every 5 minutes)
- Check redditAutomationProjects table for projects with autopilot:true
- Add new convex field "autopilot: v.optional(v.boolean())" to redditAutomationProjectsTableFields schema

### 2. Schema Updates
- Add to both redditThreadsTableFields & realtimeRedditPostsTableFields:
  - autopilotStatus: v.optional(v.union("none","sent","published","error"))
  - orderId: v.optional(v.string()) for BuyUpvotes tracking

### 3. Processing Logic
- Check Reddit Posts from both redditThreads table (SERP monitor) + realtimeRedditPosts (Reddit signals)
- Find first post with AutoPilotResponse="none" and mark as queued
- If AI generated reply exists, use it; otherwise generate AI reply using exact same prompt + data + model
- Use same comments data + posts data exactly as discover or reddit signals tabs for AI reply generation
- Store AI reply in thread's convex table in same field as the regular useAIREplygeneration hook would store.
- Pass comment and reddit URL to BuyUpvotes service check @buyupvotedocs.md file for API reference to BuyUpvotes service.
- Mark status as "sent"

### 4. Status Checking
- Check threads in both tables with AutoPilotResponse status="sent"
- Use existing orderId to query BuyUpvotes API for posting status
- If posted, mark status as "published"

### 5. Credit Charging
- After comment marked as "published", charge 20 credits from user

### 6. Logging
- Create autopilotLogs table in schema
- Log all major steps and errors

### 7. Environment Variables
- Use existing BUYUPVOTES_API_KEY from convex/.env.local (already deployed)
- Use existing OPENROUTER_API_KEY for AI generation

### 8. Emulation Layer for Testing
- Create separate HTTP action `convex/emulator/buyUpvotesEmulator.ts`
- Returns same output structure as real BuyUpvotes API
- Two endpoints:
  - `/emulator/send-comment` - Returns mock order ID
  - `/emulator/check-status` - Returns status based on order age
- Enable via environment flag `AUTOPILOT_EMULATION_MODE=true`
- Conditional logic in autopilot functions to use emulator vs real API
- No credit charging in emulation mode
- Special logging for emulated actions

CONVEX HTTP ACTIONS URL IS https://brave-chinchilla-40.convex.site so use this for making the mock call when emulation mode is turned on via env otherwise swap it out for the real API.


## UI Implementation

### 1. Toggle Interface
- Users see toggle in Autopilot tab
- Detailed explanation of feature functionality


### 2. Realtime progress indicator
- Shows progrees logs in similarl UI style to the sentiment analysis page.

### 3. Activity Table
- Display combined data from redditThreads + realtimeRedditPosts tables
- Show: title, clipped body snippet, subreddit, AI generated reply, reddit URL (with external link icon), status
- Combine both table data sources as expected