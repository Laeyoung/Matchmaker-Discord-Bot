# Matchmaker Bot - Project Plan

## 1. Vision & Purpose
To solve the "discovery" and "information overload" problems in a Discord server with 140+ members and 30+ channels. The bot acts as a **Concierge**, helping members find relevant people and catch up on missed conversations without reading every message.

## 2. Current Implementation Status
-   [x] **Project Setup**: Node.js + TypeScript + Discord.js.
-   [x] **AI Integration**: Google Gemini 1.5 Flash for summarization and matching.
-   [x] **Database**: Migrated from SQLite to **Firestore**.
    -   *Note*: Requires a composite index for `channel_logs` (channel_id + timestamp). Link provided in error logs if missing.
-   [x] **Features**:
    -   `/profile update`: Works.
    -   `/match people`: Works (AI-driven).
    -   `/match lounge`: Works (AI-driven).

## 3. Core Features (MVP)

### A. User Profiling (`/profile`)
-   **Goal**: meaningful identity beyond just a username.
-   **Mechanism**: Users self-report "Bio" and "Interests".
-   **Storage**: **Firebase Firestore** (Cloud NoSQL) for scalable, real-time persistence.

### B. Smart Matchmaking (`/match people`)
-   **Goal**: Connect members with similar interests.
-   **Mechanism**: Uses **Google Gemini AI** to semantically match a user's search query (e.g., "looking for a co-founder") with user profiles.
-   **Why AI?**: Logic-based keyword matching is too brittle. AI understands that "React" and "Frontend" are related.

### C. Context Summarization (`/match lounge`)
-   **Goal**: Rapidly understand the "vibe" of a channel.
-   **Mechanism**: Fetches the last 50 messages and uses **Google Gemini AI** to generate a one-sentence summary.
-   **Benefit**: Saves users from scrolling through pages of chat logs.

## 3. Technical Architecture

### Stack
-   **Runtime**: Node.js & TypeScript
-   **Framework**: `discord.js` (v14)
-   **Database**: `Firebase Firestore`
    -   *Decision*: Cloud-native, scalable, and easy to manage without a dedicated database server.
-   **AI Engine**: Google Gemini API (`gemini-2.5-flash`)
    -   *Decision*: High speed and low latency, ideal for real-time chat bots.

### Data Model
-   **Users**: `id`, `bio`, `interests`
-   **Channel Logs**: `channel_id`, `content`, `timestamp` (for summarization context)

## 4. Future Roadmap

### Phase 2: Proactive Engagement ("The Concierge")
**Goal**: Move from reactive commands to proactive helpfulness.
-   [ ] **Daily Digest System**
    -   *Tech*: `node-cron` (or Cloud Scheduler if serverless).
    -   *Logic*: Every morning, fetch the top 3 active channels' logs, use Gemini to summarize them ("Yesterday in #dev: Debate on Rust vs C++"), and DM subscribed users.
-   [x] **Auto-Profile Tagging**
    -   *Logic*: A background job that analyzes a user's last 100 messages.
    -   *Action*: If they mention "Next.js" 10+ times, the bot DMs them: "You talk about Next.js a lot. Add it to your interests?"

### Phase 3: Community Health & Analytics
**Goal**: Help admins manage the noise.
-   [ ] **"Trending Topics" Dashboard**
    -   *Feature*: `/match trends`.
    -   *Logic*: AI clusters keywords from all channel logs in the last 6 hours to show what the server is discussing right now.
-   [ ] **Dead Channel Detection**
    -   *Logic*: Query Firestore for channels where `last_scanned_at` is older than 30 days. Suggest archiving to admins.
-   [ ] **Smart Notifications**
    -   *Feature*: Users can subscribe to keywords (e.g., "Hiring", "Meetup").
    -   *Logic*: When AI detects a message matching high-intent keywords, it notifies relevant users.

## 5. Deployment
-   **Current**: Self-hosted (Personal Server).
-   **Config**: Requires `GOOGLE_APPLICATION_CREDENTIALS` for Firebase Admin access.
-   **Scaling**: Serverless-ready. Can be deployed to any Node.js environment (e.g., Google Cloud Run, Railway) without worrying about local storage.
