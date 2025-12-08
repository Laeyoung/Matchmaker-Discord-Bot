import { AIService } from '../src/services/ai';
import dotenv from 'dotenv';
dotenv.config();

async function runTest() {
    console.log('--- Testing Manual Interest Extraction ---');

    if (!process.env.GEMINI_API_KEY) {
        console.error('❌ Error: GEMINI_API_KEY is missing in .env file.');
        return;
    }

    // User's example inputs
    // "나는 요즘에 시티팝을 듣고 있어요"
    // "그리고 요아소비 노래도 좋아하고"
    // "에스파하고 엔믹스, 뉴진스 노래를 좋아해요"
    // "최근에는 롤드컵을 봤어요"
    const messages = [
        "나는 요즘에 시티팝을 듣고 있어요",
        "그리고 요아소비 노래도 좋아하고",
        "에스파하고 엔믹스, 뉴진스 노래를 좋아해요",
        "최근에는 롤드컵을 봤어요"
    ];

    const currentInterests = ""; // Assuming no prior interests for this test

    console.log('Input Messages:', messages);

    console.log('Requesting Interest Suggestions...');
    const suggestions = await AIService.suggestInterests(messages, currentInterests);

    console.log('Suggestions Result:', suggestions);

    // Expected: ["시티팝", "요아소비", "여자아이돌", "리그 오브 레전드"] or similar specific terms
    // NOT: "음악"
}

runTest();
