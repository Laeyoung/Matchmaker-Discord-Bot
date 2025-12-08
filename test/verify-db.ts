import { updateUser, getUser, logMessage, getRecentLogs } from '../src/db';

async function verifyDB() {
    console.log('--- Testing Firestore Integration ---');

    const testUserId = 'audit-test-user-1';

    // 1. Write User
    console.log('1. Writing User...');
    try {
        await updateUser(testUserId, 'I am a test user', 'Testing, Firestore');
        console.log('✅ User written.');
    } catch (e) {
        console.error('❌ Failed to write user. (Likely missing credentials)', e);
        return; // Stop if write fails
    }

    // 2. Read User
    console.log('2. Reading User...');
    const user = await getUser(testUserId);
    if (user && user.id === testUserId) {
        console.log('✅ User read:', user);
    } else {
        console.error('❌ Failed to read user.');
    }

    // 3. Log Message
    console.log('3. Logging Message...');
    await logMessage('test-channel', testUserId, 'Test User', 'Hello Firestore');
    console.log('✅ Message logged.');

    // 4. Read Logs
    console.log('4. Reading Logs...');
    const logs = await getRecentLogs('test-channel', 5);
    if (logs.length > 0) {
        console.log(`✅ Read ${logs.length} logs.`);
    } else {
        console.warn('⚠️ No logs found (might be eventual consistency delay).');
    }
}

verifyDB();
