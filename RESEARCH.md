# Research & Analysis

## 1. Functional Analysis

The core problem is **discovery** in a high-volume environment (140+ users, 30+ lounges). Users struggle to find relevant peers and active conversations amidst the noise.

### Core Concept: "The Concierge"
The bot acts as a concierge that knows everyone's interests and what is currently happening in every room.

### Proposed Features

#### A. User Profiling (Who is here?)
*   **Self-Introduction**: Users can register a short bio or interest tags. (e.g., `/profile set interests: AI, Gaming, Startup`)
*   **Activity Analysis**: (Advanced) Bot creates a "persona" for a user based on which channels they frequent.

#### B. Context Awareness (What is happening?)
*   **Live Topic Extraction**: The bot periodically scans recent messages in active "Lounge" channels.
*   **Summarization**: uses AI to convert 100+ raw messages into a 1-sentence summary (e.g., "Lounge A is debating the merits of Next.js vs Remix").

#### C. Matchmaking & Discovery (Connect me)
*   **Find People**: `/match people [keyword]` - Finds users with matching interests.
*   **Find Conversations**: `/match channel [keyword]` - Finds channels currently discussing a topic.
*   **Daily Digest**: A scheduled summary of "What you missed" (optional).

---

## 2. Technical Analysis

### Architecture Stack
*   **Runtime**: Node.js (LTS)
*   **Language**: TypeScript
*   **Library**: `discord.js` (v14) - utilizing Slash Commands for modern UX.

### Data Storage Strategy
Given the scale (~140 users, ~30 channels), a heavy database server (Postgres/MySQL) is overkill, but a raw JSON file is fragile.
*   **Recommendation**: **SQLite** (using `better-sqlite3` or `Prisma`).
*   **Why**: standard SQL querying power, single-file portability, zero networking overhead, handles this scale effortlessly.

### AI / NLP Integration
To truly solve "information overload," keyword matching is often too rigid.
*   **Proposal**: Integrate a lightweight LLM (e.g., Gemini 1.5 Flash or GPT-4o-mini).
*   **Usage**:
    1.  **Summarization**: Feed chat logs -> Get topic summary.
    2.  **Semantic Search**: Match "coding" query to "software engineering" bio.

### Implementation Roadmap (Draft)
1.  **Phase 1**: Skeleton + Slash Commands setup + SQLite DB setup.
2.  **Phase 2**: User Profile system (Create/Read/Update).
3.  **Phase 3**: Channel Logger & Summarizer (requires LLM API).
4.  **Phase 4**: Search logic.

---

## 3. Questions
1.  **AI Capabilities**: Do we have an API Key (Google Gemini / OpenAI) available for this project? Or should we rely solely on exact string matching?
2.  **Hosting Environment**: Where will this bot run? (e.g., A personal server, AWS, Railway, Heroku?)
    *   *Why this matters*: If using Heroku (ephemeral filesystem), SQLite won't persist data without paid add-ons. If using a VPS/Home Server, SQLite is perfect.
