import { AIService } from '../src/services/ai';
import dotenv from 'dotenv';
dotenv.config();

async function runTest() {
    console.log('--- Testing Gemini API Integration ---');

    if (!process.env.GEMINI_API_KEY) {
        console.error('❌ Error: GEMINI_API_KEY is missing in .env file.');
        return;
    }

    console.log('✅ API Key found.');

    // Test 1: Summarization
    console.log('\n[Test 1] Summarization');
    const logs = [
        'UserA: I think React is great.',
        'UserB: But Vue is easier to learn.',
        'UserA: True, but the ecosystem for React is huge.',
        'UserC: Has anyone tried Svelte?'
    ];
    console.log('Input Logs:', logs);
    const summary = await AIService.summarizeChat(logs);
    console.log('Summary Result:', summary);

    if (summary && summary !== 'Failed to generate summary.') {
        console.log('✅ Summarization Test Passed');
    } else {
        console.error('❌ Summarization Test Failed');
    }

    // Test 2: Matching
    console.log('\n[Test 2] Matching');
    const profiles = [
        { id: '1', bio: 'I love coding and hiking', interests: 'Typescript, Nature' },
        { id: '2', bio: 'Gaming is life', interests: 'FPS, RPG, League' },
        { id: '3', bio: 'Frontend dev looking for friends', interests: 'React, CSS, Design' }
    ];
    const query = 'Programming';
    console.log(`Query: "${query}"`);
    console.log('Profiles:', profiles);

    const matches = await AIService.matchPeople(query, profiles);
    console.log('Matches Result:', matches);

    if (matches.includes('1') || matches.includes('3')) {
        console.log('✅ Matching Test Passed');
    } else {
        console.error('❌ Matching Test Failed (Expected ID 1 or 3)');
    }
}

runTest();
