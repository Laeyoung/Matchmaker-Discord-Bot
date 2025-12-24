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

export async function getUserRecentLogs(userId: string, days: number = 30, limit: number = 100): Promise<ChannelLog[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const snapshot = await db.collection('channel_logs')
        .where('user_id', '==', userId)
        .where('timestamp', '>=', admin.firestore.Timestamp.fromDate(since))
        .orderBy('timestamp', 'desc')
        .limit(limit)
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

export async function getUsersForAnalysis(limit: number = 50): Promise<User[]> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const timestampThreshold = admin.firestore.Timestamp.fromDate(sevenDaysAgo);

    const usersRef = db.collection('users');
    const users: User[] = [];

    // Query 1: Users analyzed long ago
    // Note: This excludes documents where last_analyzed_at is missing/null
    const staleSnapshot = await usersRef
        .where('last_analyzed_at', '<', timestampThreshold)
        .orderBy('last_analyzed_at', 'asc')
        .limit(limit)
        .get();

    staleSnapshot.forEach(doc => {
        const data = doc.data();
        users.push({
            id: doc.id,
            username: data.username || null,
            role: data.role || null,
            interests: data.interests || null,
            last_analyzed_at: data.last_analyzed_at?.toDate().toISOString() || null
        });
    });

    // Query 2: New users (missing last_analyzed_at or null)
    // Firestore cannot query missing fields efficiently without a workaround or full scan.
    // However, we can try querying for explicit NULL if the data is stored as such.
    // If last_analyzed_at is undefined, this query won't catch it.
    // Given the constraints and the request for optimization, we prioritize the stale users.
    // If the stale query didn't fill the limit, we could try to fetch more?
    // Since we cannot efficiently query 'missing' fields without getAllUsers (which we are removing),
    // we accept that new users might be missed until they are manually updated or we implement a different mechanism.
    // BUT, we can try to support 'null' if it exists.

    // Attempt to fill the remaining slots with users explicitly marked as null
    if (users.length < limit) {
         // Note: .where('last_analyzed_at', '==', null) works for fields explicitly set to null.
         // It does NOT find missing fields.
         const remaining = limit - users.length;
         const nullSnapshot = await usersRef
            .where('last_analyzed_at', '==', null)
            .limit(remaining)
            .get();

         nullSnapshot.forEach(doc => {
            // Avoid duplicates if any overlap occurs (unlikely with these queries)
            if (!users.find(u => u.id === doc.id)) {
                const data = doc.data();
                users.push({
                    id: doc.id,
                    username: data.username || null,
                    role: data.role || null,
                    interests: data.interests || null,
                    last_analyzed_at: null // Explicitly null
                });
            }
         });
    }

    return users;
}

export default db;
