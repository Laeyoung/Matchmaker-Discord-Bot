# Changelog

All notable changes to the Matchmaker Discord Bot project will be documented in this file.

## [0.2.0] - 2025-12-08

### Added
-   **Admin Commands**:
    -   `/admin backfill`: Fetches and stores recent chat history to populate the database with correct timestamps.
    -   `/admin run-auto-tag-all`: Bulk processes all server members to generate interest tags using AI (sequentially with rate limiting).
-   **Services**:
    -   `ProfileService`: Reusable logic for user profile analysis.
-   **Permissions**: Updated instructions for `GuildMembers` and `MessageContent` intents.

### Fixed
-   **Interaction Handling**: Fixed a crash where the bot attempted to reply to expired/unknown interactions.

## [0.1.0] - 2025-12-08

### Added
-   **Core Infrastructure**: Initialized Node.js project with TypeScript and `discord.js` v14.
-   **AI Service**: Integrated Google Gemini 2.5 Flash (`@google/generative-ai`) for:
    -   Semantic user matching.
    -   Chat log summarization.
-   **Slash Commands**:
    -   `/profile update`: Allows users to set their Bio and Interests.
    -   `/match people`: Finds users with similar interests using AI.
    -   `/match lounge`: Summarizes the last 50 messages in a channel using AI.
-   **Database**: Implemented **Firebase Firestore** adapter.
    -   Collections: `users`, `channels`, `channel_logs`.
    -   Automated message logging to Firestore for context awareness.
-   **Testing**:
    -   `test/verify-ai.ts`: Validates Gemini API connectivity and logic.
    -   `test/verify-db.ts`: Validates Firestore CRUD operations.

### Changed
-   **Database Migration**: Switched from **SQLite** (`better-sqlite3`) to **Firebase Firestore** (`firebase-admin`) to support serverless scaling and cloud persistence.
    -   Updated all DB interfaces to be asynchronous.
    -   Added `GOOGLE_APPLICATION_CREDENTIALS` support in `.env`.
-   **Documentation**: Updated `PLAN.md` and `RESEARCH.md` to reflect the architecture shift.

### Removed
-   Removed `better-sqlite3` dependency and local `schema.sql` file.
