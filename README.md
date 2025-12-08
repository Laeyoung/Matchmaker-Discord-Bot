# Matchmaker Discord Bot

**AI 기반 커뮤니티 컨시어지**

Matchmaker Bot은 활발한 디스코드 커뮤니티의 "정보 과부하" 문제를 해결합니다. 사용자가 모든 메시지를 읽지 않아도 관련 있는 사람을 발견하고 대화 내용을 파악할 수 있도록 돕습니다.

> **실행 전 필수 요구 사항**
> 이 프로젝트를 실행하려면 다음 항목들이 반드시 필요합니다:
> - **Discord Server**: Admin 권한 보유한 Discord Server (활동하는 유저 최소 2명 이상, 제대로 확인하려면 10명 이상 권장)
> - **Discord Bot**: Bot 애플리케이션 생성 및 Token 발급
> - **Firebase Project**: Firebase 프로젝트 및 Firestore 활성화
> - **Gemini API Key**: AI 기능을 위한 API 키

## ✨ 주요 기능

-   **🧠 AI 기반 매치메이킹**: **Google Gemini**를 사용하여 단순 키워드가 아닌 관심사와 역할(Role)을 기반으로 사용자를 의미론적으로 연결합니다. (예: "프론트엔드 개발자 구함"은 "React 애호가"와 매칭됨).
-   **🔄 안정적인 AI 응답**: **GemBack**을 도입하여 주요 모델 사용량 초과 시 자동으로 폴백 모델로 전환, 중단 없는 서비스를 제공합니다.
-   **💬 스마트 요약**: `/match lounge` 명령어를 사용하여 채널의 최근 메시지 50개를 즉시 요약하고 "현재 분위기"를 파악할 수 있게 해줍니다.
-   **👤 사용자 프로필**: `/profile update` 명령어로 자신의 역할(Role)과 관심사를 설정하여 정체성을 표현할 수 있습니다.
-   **☁️ 클라우드 네이티브**: **Firebase Firestore**를 기반으로 구축되어 실시간 서버리스 영속성을 제공합니다.

## 🤖 사용 가능한 명령어

### `/profile`
사용자 정체성을 관리합니다. 봇은 이 정보를 사용하여 다른 사용자와 매칭합니다.
-   **`/profile update [role] [interests]`**
    -   `role`: 자신의 역할(Role)을 선택합니다 (예: 💼 문제 보유자, 🌈 연결자, ⚒️ 문제 해결자).
    -   `interests`: 관심사 목록을 쉼표로 구분하여 입력합니다 (예: "React, 클라이밍, 공상과학").
-   **`/profile auto-tag`**
    -   최근 채팅 기록을 AI가 분석하여 관심사를 자동으로 추출하고 프로필에 업데이트합니다.
-   **`/profile view`**
    -   현재 저장된 자신의 프로필 정보(역할, 관심사, 최근 분석 시각)를 확인합니다.

### `/match`
AI 기반 탐색 도구입니다.
-   **`/match people [topic]`**
    -   프로필 소개와 관심사를 기반으로 주어진 `topic`에 관심 있는 다른 멤버를 찾습니다.
    -   *예시*: `/match people topic: "공동 창업자를 찾습니다"`
-   **`/match auto`**
    -   나의 프로필(역할 및 관심사)을 바탕으로 나와 가장 잘 맞을 것 같은 다른 사용자를 자동으로 추천해줍니다.
-   **`/match lounge`**
    -   현재 채널의 최근 메시지 50개를 요약하여 현재 대화 주제를 이해하도록 돕습니다.

### `/admin`
서버 관리를 위한 관리자 도구입니다.
-   **`/admin backfill [days]`**
    -   현재 채널의 최근 채팅 기록(기본 7일)을 데이터베이스로 가져옵니다. 타임스탬프는 보존됩니다.
-   **`/admin run-auto-tag-all [days]`**
    -   서버의 **모든 텍스트 채널**을 백업하고, **모든 사용자**에 대해 자동 태깅 프로세스를 실행합니다. 대규모 서버 초기화 시 유용합니다.

## 🛠️ 기술 스택

-   **런타임**: Node.js, TypeScript
-   **프레임워크**: [discord.js](https://discord.js.org/) (v14)
-   **AI**: [Google Gemini API](https://ai.google.dev/) (`gemini-2.5-flash`), [GemBack](https://www.npmjs.com/package/gemback)
-   **데이터베이스**: [Firebase Firestore](https://firebase.google.com/docs/firestore) (`firebase-admin`)

## 🚀 시작하기

### 필수 조건
-   Node.js (v18 이상)
-   Discord 봇 토큰 ([Discord 개발자 포털](https://discord.com/developers/applications))
-   Google Gemini API 키 ([Google AI Studio](https://aistudio.google.com/))
-   Firebase 프로젝트 및 서비스 계정 JSON

### 특권 게이트웨이 인텐트 (Privileged Gateway Intents)
이 봇이 올바르게 작동하려면(멤버 가져오기, 메시지 읽기) [Discord 개발자 포털](https://discord.com/developers/applications)에서 다음 인텐트를 **반드시** 활성화해야 합니다:
1.  애플리케이션으로 이동 → **Bot** 탭.
2.  아래로 스크롤하여 **Privileged Gateway Intents** 섹션으로 이동.
3.  **Server Members Intent** 활성화.
4.  **Message Content Intent** 활성화.
5.  **Save Changes** 클릭.

### 설치

1.  **저장소 복제**
    ```bash
    git clone https://github.com/yourusername/matchmaker-bot.git
    cd matchmaker-bot
    ```

2.  **의존성 설치**
    ```bash
    npm install
    ```

3.  **환경 설정**
    `.env.example`을 기반으로 `.env` 파일을 생성합니다:
    ```env
    DISCORD_TOKEN=your_discord_token
    CLIENT_ID=your_client_id
    GEMINI_API_KEY=your_gemini_key
    GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
    ```

4.  **Firebase 자격 증명 설정**
    -   Firebase Admin SDK 서비스 계정 JSON을 다운로드합니다.
    -   루트 디렉토리에 `service-account.json`이라는 이름으로 저장합니다 (또는 `.env`에서 경로 업데이트).

### 5. 서버에 봇 초대
Discord 서버에 봇을 추가하려면 초대 링크를 생성해야 합니다:
1.  [Discord 개발자 포털](https://discord.com/developers/applications)로 이동합니다.
2.  애플리케이션 선택 -> **OAuth2** -> **URL Generator**.
3.  **Integration Type**: **Guild Install** 선택.
4.  **Scopes**: `bot` 및 `applications.commands` 선택.
5.  **Permissions**: `Administrator` 선택 (또는 최소 권한: `Read Messages`, `Send Messages`, `Embed Links`, `Message Content`).
6.  생성된 URL을 복사하여 브라우저에서 열고 봇을 초대합니다.

### 봇 실행

1.  **슬래시 명령어 배포** (명령어가 변경될 때마다 또는 한 번 실행)
    ```bash
    npm run deploy
    ```

2.  **개발 서버 시작**
    ```bash
    npm run dev
    ```

3.  **프로덕션 빌드**
    ```bash
    npm run build
    npm start
    ```

## 🧪 테스트

API 키와 데이터베이스 연결이 작동하는지 확인하기 위한 검증 스크립트가 포함되어 있습니다:

-   **AI 검증 (Gemini)**: `npx ts-node test/verify-ai.ts`
-   **DB 검증 (Firestore)**: `npx ts-node test/verify-db.ts`

## 📂 프로젝트 구조

```
├── src/
│   ├── commands/       # 슬래시 명령어 정의 (/profile, /match)
│   ├── events/         # Discord 이벤트 핸들러 (messageCreate, interactionCreate)
│   ├── services/       # 외부 서비스 (Gemini AI)
│   ├── db/             # 데이터베이스 어댑터 (Firestore)
│   └── index.ts        # 진입점 (Entry point)
├── test/               # 검증 스크립트
└── PLAN.md             # 프로젝트 로드맵 및 아키텍처
```

## 📄 라이선스
MIT
