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
-   **AI Engine**: Google Gemini API (`gemini-1.5-flash`)
    -   *Decision*: High speed and low latency, ideal for real-time chat bots.

### Data Model
-   **Users**: `id`, `bio`, `interests`
-   **Channel Logs**: `channel_id`, `content`, `timestamp` (for summarization context)

## 4. Future Roadmap

### Phase 2: Proactive Concierge
-   [ ] **Daily Digest**: DM users a summary of interesting topics discussed while they were away.
-   [ ] **Auto-Tagging**: analyzing user chat history to automatically suggest interest tags.

### Phase 3: Community Health
-   [ ] **Lounge Analytics**: Identify "dead" lounges that need archiving.
-   [ ] **Smart Notifications**: Notify users only when a *highly* relevant topic is discussed (e.g., "Someone is talking about `Rust` in #dev").

## 5. Deployment
-   **Current**: Self-hosted (Personal Server).
-   **Config**: Requires `GOOGLE_APPLICATION_CREDENTIALS` for Firebase Admin access.
-   **Scaling**: Serverless-ready. Can be deployed to any Node.js environment (e.g., Google Cloud Run, Railway) without worrying about local storage.
