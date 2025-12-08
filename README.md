# Matchmaker Discord Bot

**Your AI-Powered Community Concierge**

Matchmaker Bot solves "information overload" in active Discord communities. It helps members discover relevant people and catch up on conversations without reading every single message.

## ✨ Features

-   **🧠 AI-Powered Matchmaking**: Uses **Google Gemini** to semantically match users based on interests, not just keywords. (e.g., "looking for a frontend dev" matches "React enthusiast").
-   **💬 Smart Summarization**: Instantly summarizes the last 50 messages in a channel to give you the "current vibe" using `/match lounge`.
-   **👤 User Profiling**: Simple command to build your identity: `/profile update`.
-   **☁️ Cloud Native**: Built on **Firebase Firestore** for real-time, serverless persistence.

## 🤖 Available Commands

### `/profile`
Manage your user identity. The bot uses this information to match you with others.
-   **`/profile update [bio] [interests]`**
    -   `bio`: A short description of yourself.
    -   `interests`: Comma-separated list of your interests (e.g., "React, Climbing, Sci-Fi").

### `/match`
AI-powered discovery tools.
-   **`/match people [topic]`**
    -   Finds other members interested in the given `topic` based on their profile bio and interests.
    -   *Example*: `/match people query: "Looking for a co-founder"`
-   **`/match lounge`**
    -   Summarizes the last 50 messages in the current channel to help you understand the current conversation topic.
    -   Summarizes the last 50 messages in the current channel to help you understand the current conversation topic.

### `/admin`
Administrative tools for server management.
-   **`/admin backfill [days]`**
    -   Imports recent chat history (default 7 days) from the current channel into the database. Timestamps are preserved.
-   **`/admin run-auto-tag-all`**
    -   Triggers the auto-tagging process for **all users** in the server. Useful for initializing profiles after a backfill.

## 🛠️ Tech Stack

-   **Runtime**: Node.js, TypeScript
-   **Framework**: [discord.js](https://discord.js.org/) (v14)
-   **AI**: [Google Gemini API](https://ai.google.dev/) (`gemini-2.5-flash`)
-   **Database**: [Firebase Firestore](https://firebase.google.com/docs/firestore) (`firebase-admin`)

## 🚀 Getting Started

### Prerequisites
-   Node.js (v18+)
-   A Discord Bot Token ([Discord Developer Portal](https://discord.com/developers/applications))
-   A Google Gemini API Key ([Google AI Studio](https://aistudio.google.com/))
-   A Firebase Project & Service Account JSON

### Privileged Gateway Intents
For this bot to function correctly (fetching members, reading messages), you **MUST** enable the following intents in the [Discord Developer Portal](https://discord.com/developers/applications):
1.  Go to your Application → **Bot** tab.
2.  Scroll down to **Privileged Gateway Intents**.
3.  Enable **Server Members Intent**.
4.  Enable **Message Content Intent**.
5.  Click **Save Changes**.

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/yourusername/matchmaker-bot.git
    cd matchmaker-bot
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Configure Environment**
    Create a `.env` file based on `.env.example`:
    ```env
    DISCORD_TOKEN=your_discord_token
    CLIENT_ID=your_client_id
    GEMINI_API_KEY=your_gemini_key
    GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
    ```

4.  **Setup Firebase Credentials**
    -   Download your Firebase Admin SDK Service Account JSON.
    -   Place it in the root directory and name it `service-account.json` (or update the path in `.env`).

### 5. Invite Bot to Server
To add the bot to your Discord server, you need to generate an invite link:
1.  Go to the [Discord Developer Portal](https://discord.com/developers/applications).
2.  Select your application -> **OAuth2** -> **URL Generator**.
3.  **Integration Type**: Select **Guild Install**.
4.  **Scopes**: Select `bot` and `applications.commands`.
5.  **Permissions**: Select `Administrator` (or minimal: `Read Messages`, `Send Messages`, `Embed Links`, `Message Content`).
6.  Copy the generated URL and open it in your browser to invite the bot.

### Running the Bot

1.  **Deploy Slash Commands** (Run this once or whenever you change commands)
    ```bash
    npm run deploy
    ```

2.  **Start Development Server**
    ```bash
    npm run dev
    ```

3.  **Production Build**
    ```bash
    npm run build
    npm start
    ```

## 🧪 Testing

We have included verification scripts to ensure your API keys and Database connections are working:

-   **Verify AI (Gemini)**: `npx ts-node test/verify-ai.ts`
-   **Verify DB (Firestore)**: `npx ts-node test/verify-db.ts`

## 📂 Project Structure

```
├── src/
│   ├── commands/       # Slash command definitions (/profile, /match)
│   ├── events/         # Discord event handlers (messageCreate, interactionCreate)
│   ├── services/       # External services (Gemini AI)
│   ├── db/             # Database adapter (Firestore)
│   └── index.ts        # Entry point
├── test/               # Verification scripts
└── PLAN.md             # Project Roadmap & Architecture
```

## 📄 License
MIT
