import db, { getUserRecentLogs } from '../src/db';
import * as admin from 'firebase-admin';

async function debugUser(targetUsername: string) {
    console.log(`Searching for logs with username: "${targetUsername}"...`);

    // 1. Find User ID from logs (since we don't have it directly)
    const snapshot = await db.collection('channel_logs')
        .where('user_name', '==', targetUsername)
        .get();

    if (snapshot.empty) {
        console.log("No logs found match this username exactly.");
        return;
    }

    console.log(`Found ${snapshot.size} total logs for this username.`);

    // Group by User ID to be sure
    const userIds = new Set<string>();
    snapshot.forEach((doc: any) => userIds.add(doc.data().user_id));

    if (userIds.size > 1) {
        console.warn("Warning: Multiple User IDs found for this username:", Array.from(userIds));
    }

    const userId = Array.from(userIds)[0];
    console.log(`Target User ID: ${userId}`);

    // 2. Check Timestamps of all logs
    const now = new Date();
    const logs = snapshot.docs.map((doc: any) => {
        const data = doc.data();
        const ts = data.timestamp.toDate();
        return ts;
    }).sort((a: Date, b: Date) => b.getTime() - a.getTime());

    console.log(`\n--- Log Timestamps (Showing top 10 of ${logs.length}) ---`);
    logs.slice(0, 10).forEach((date: Date, i: number) => {
        const diffDays = (now.getTime() - date.getTime()) / (1000 * 3600 * 24);
        console.log(`Log ${i + 1}: ${date.toISOString()} (${diffDays.toFixed(2)} days ago)`);
    });

    // 3. Test `getUserRecentLogs` with default 7 days vs 30 days
    console.log("\n--- Testing getUserRecentLogs ---");

    // Debug helper
    const check = async (d: number) => {
        const since = new Date();
        since.setDate(since.getDate() - d);
        console.log(`Checking logs since: ${since.toISOString()} (${d} days ago)`);
        const res = await getUserRecentLogs(userId, d);
        console.log(`getUserRecentLogs(userId, ${d}) returned: ${res.length} logs`);
    };

    await check(7);
    await check(30);
    await check(60);
    await check(365);


}

// Run
const target = ".jeonbyeongmin";
debugUser(target).then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
