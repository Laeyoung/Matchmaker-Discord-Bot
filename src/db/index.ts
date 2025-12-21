import * as admin from 'firebase-admin';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

// Initialize Firebase Admin
if (!admin.apps.length) {
    try {
        admin.initializeApp({
            credential: admin.credential.applicationDefault()
            // This looks for GOOGLE_APPLICATION_CREDENTIALS env var
        });
        console.log('Firebase Admin Initialized');
    } catch (error) {
        console.error('Error initializing Firebase Admin:', error);
    }
}

const db = admin.firestore();

// Interfaces
export interface User {
    id: string;
    username: string | null;
    role: string | null;
    interests: string | null;
    last_analyzed_at?: string | null;
}

export interface ChannelLog {
    id: string; // Firestore IDs are strings
    guild_id: string;
    channel_id: string;
    user_id: string;
    user_name: string;
    content: string;
    timestamp: string; // ISO string
}

// User Operations
export async function getUser(id: string): Promise<User | undefined> {
    const doc = await db.collection('users').doc(id).get();
    if (!doc.exists) return undefined;
    const data = doc.data();
    return {
        id: doc.id,
        username: data?.username || null,
        role: data?.role || null,
        interests: data?.interests || null,
        last_analyzed_at: data?.last_analyzed_at?.toDate().toISOString() || null
    };
}

// NOTE: Changed to async, callers must await!
export async function updateUser(id: string, username: string, role: string, interests: string) {
    await db.collection('users').doc(id).set({
        username,
        role,
        interests,
        updated_at: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
}

export async function updateUserLastAnalyzed(id: string) {
    await db.collection('users').doc(id).set({
        last_analyzed_at: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
}

// Channel Operations
export async function updateChannel(id: string, guildId: string, name: string) {
    await db.collection('channels').doc(id).set({
        guild_id: guildId,
        name,
        last_scanned_at: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
}

// Logging Operations
// Logging Operations
export async function logMessage(guildId: string, channelId: string, userId: string, userName: string, content: string, messageId: string) {
    await db.collection('channel_logs').doc(messageId).set({
        guild_id: guildId,
        channel_id: channelId,
        user_id: userId,
        user_name: userName,
        content: content,
        timestamp: admin.firestore.FieldValue.serverTimestamp()
    });
}

export async function backfillLog(guildId: string, channelId: string, userId: string, userName: string, content: string, timestamp: Date, messageId: string) {
    await db.collection('channel_logs').doc(messageId).set({
        guild_id: guildId,
        channel_id: channelId,
        user_id: userId,
        user_name: userName,
        content: content,
        timestamp: admin.firestore.Timestamp.fromDate(timestamp)
    });
}

export async function getRecentLogs(channelId: string, limit: number = 50): Promise<ChannelLog[]> {
    const snapshot = await db.collection('channel_logs')
        .where('channel_id', '==', channelId)
        .orderBy('timestamp', 'desc')
        .limit(limit)
        .get();

    return snapshot.docs.map(doc => {
        const data = doc.data();
        // handling Firestore timestamp to ISO string
        const ts = data.timestamp && data.timestamp.toDate ? data.timestamp.toDate().toISOString() : new Date().toISOString();
        return {
            id: doc.id,
            guild_id: data.guild_id || '',
            channel_id: data.channel_id,
            user_id: data.user_id,
            user_name: data.user_name,
            content: data.content,
            timestamp: ts
        };
    }).reverse();
}

export async function getUserRecentLogs(userId: string, days: number = 30): Promise<ChannelLog[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const snapshot = await db.collection('channel_logs')
        .where('user_id', '==', userId)
        .where('timestamp', '>=', admin.firestore.Timestamp.fromDate(since))
        .orderBy('timestamp', 'desc')
        .get();

    return snapshot.docs.map(doc => {
        const data = doc.data();
        const ts = data.timestamp && data.timestamp.toDate ? data.timestamp.toDate().toISOString() : new Date().toISOString();
        return {
            id: doc.id,
            guild_id: data.guild_id || '',
            channel_id: data.channel_id,
            user_id: data.user_id,
            user_name: data.user_name,
            content: data.content,
            timestamp: ts
        };
    }).reverse();
}

export async function getAllUsers(): Promise<User[]> {
    const snapshot = await db.collection('users').get();
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            username: data.username || null,
            role: data.role || null,
            interests: data.interests || null,
            last_analyzed_at: data.last_analyzed_at?.toDate().toISOString() || null
        };
    });
}

/**
 * Fetches users who haven't been analyzed recently.
 *
 * Performance Optimization:
 * Instead of fetching all users (which is expensive and slow),
 * we only fetch users where last_analyzed_at is older than `olderThanDays`.
 *
 * Note: This query does NOT return users who have never been analyzed (last_analyzed_at is missing).
 * Those users should be handled separately or initialized with a default date.
 */
export async function getUsersToAnalyze(limit: number = 50, olderThanDays: number = 7): Promise<User[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - olderThanDays);
    const timestamp = admin.firestore.Timestamp.fromDate(cutoff);

    // Query 1: Users with last_analyzed_at < cutoff
    const oldAnalyzedPromise = db.collection('users')
        .where('last_analyzed_at', '<', timestamp)
        .orderBy('last_analyzed_at', 'asc')
        .limit(limit)
        .get();

    // Query 2: Users with NO last_analyzed_at (never analyzed)
    // Firestore doesn't support querying for missing fields easily combined with other filters.
    // However, if we assume 'last_analyzed_at' is null/missing for new users.
    // We can't query "missing" directly efficiently without an index exemption or hack.
    // But we CAN query for "updated_at" (active users) and filter manually? No that defeats the purpose.

    // Workaround: We fetch a batch of "old analysis" users.
    // If we have space in the limit, we try to fetch some "new" users?
    // Actually, simpler: split the limit. 80% old, 20% new.
    // Query for "never analyzed": we can use `where('last_analyzed_at', '==', null)` if the field exists and is null.
    // If the field is MISSING, it won't match.
    // But let's assume we want to handle at least the ones where it IS null.

    // For "missing" field, the only scalable way is to ensure the field is set.
    // BUT, we can try to query users ordered by 'updated_at' descending (active users)
    // and just check if they are missing analysis.

    const [oldSnapshot] = await Promise.all([oldAnalyzedPromise]);

    let users = oldSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            username: data.username || null,
            role: data.role || null,
            interests: data.interests || null,
            last_analyzed_at: data.last_analyzed_at?.toDate().toISOString() || null
        };
    });

    // Strategy: If we didn't find enough "old" users, fill the buffer with "recently active" users
    // who might be new.
    if (users.length < limit) {
         // This is a heuristic. We fetch recently updated users.
         // Most active users will have updated_at.
         const recentSnapshot = await db.collection('users')
             .orderBy('updated_at', 'desc')
             .limit(limit - users.length)
             .get();

         const recentUsers = recentSnapshot.docs
            .map(doc => {
                 const data = doc.data();
                 return {
                     id: doc.id,
                     username: data.username || null,
                     role: data.role || null,
                     interests: data.interests || null,
                     last_analyzed_at: data.last_analyzed_at?.toDate().toISOString() || null
                 };
            })
            // Filter out those who ARE analyzed recently (since they might overlap)
            .filter(u => !u.last_analyzed_at || new Date(u.last_analyzed_at) < cutoff);

         // Dedup by ID
         const existingIds = new Set(users.map(u => u.id));
         for (const u of recentUsers) {
             if (!existingIds.has(u.id)) {
                 users.push(u);
             }
         }
    }

    return users;
}

export default db;
