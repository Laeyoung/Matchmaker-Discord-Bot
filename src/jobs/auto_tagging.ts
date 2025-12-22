import cron from 'node-cron';
import { Client, EmbedBuilder } from 'discord.js';
import { getAllUsers, getUserRecentLogs, updateUserLastAnalyzed } from '../db';
import { AIService } from '../services/ai';

export function startAutoTaggingJob(client: Client) {
    // Run every day at 10:00 AM
    // For testing, you might want to use '* * * * *' (every minute) temporarily
    cron.schedule('0 10 * * *', async () => {
        console.log('Running Auto-Profile Tagging Job...');
        try {
            await runAutoTagging(client);
        } catch (error) {
            console.error('Error in Auto-Profile Tagging Job:', error);
        }
    });
}

// Exported for testing
export async function runAutoTagging(client: Client) {
    const users = await getAllUsers();
    console.log(`Found ${users.length} users to check.`);

    // Process users in batches to improve performance via concurrency
    // Batch size of 5 prevents overwhelming the database or AI service
    const BATCH_SIZE = 5;

    for (let i = 0; i < users.length; i += BATCH_SIZE) {
        const batch = users.slice(i, i + BATCH_SIZE);

        await Promise.all(batch.map(async (user) => {
            // Skip if analyzed recently (e.g., within last 7 days)
            if (user.last_analyzed_at) {
                const lastAnalyzed = new Date(user.last_analyzed_at);
                const now = new Date();
                const diffDays = (now.getTime() - lastAnalyzed.getTime()) / (1000 * 3600 * 24);
                if (diffDays < 7) {
                    return;
                }
            }

            try {
                // Fetch recent messages (Last 100 days, but max 100 messages)
                const logs = await getUserRecentLogs(user.id, 100, 100);

                // Require a minimum amount of activity to analyze
                if (logs.length < 20) return;

                const messages = logs.map(l => l.content);
                const currentInterests = user.interests || '';

                // Ask AI for suggestions
                const suggestions = await AIService.suggestInterests(messages, currentInterests);

                if (suggestions.length > 0) {
                    // Fetch the Discord User to DM
                    let discordUser;
                    try {
                        discordUser = await client.users.fetch(user.id);
                    } catch (e) {
                        console.error(`Could not fetch discord user ${user.id}:`, e);
                    }

                    if (discordUser) {
                        const embed = new EmbedBuilder()
                            .setTitle('✨ Profile Suggestion')
                            .setDescription(`I noticed you've been talking about **${suggestions.join(', ')}** a lot lately!`)
                            .addFields({
                                name: 'Action',
                                value: 'Would you like to add these to your profile interests? Use `/profile update` to add them!'
                            })
                            .setColor('#00b0f4')
                            .setFooter({ text: 'Matchmaker Bot Concierge' });

                        try {
                            await discordUser.send({ embeds: [embed] });
                            console.log(`Sent suggestions to User ${user.id}: ${suggestions.join(', ')}`);
                        } catch (e) {
                             console.error(`Could not send DM to user ${user.id}:`, e);
                        }
                    }
                }

                // Update last_analyzed_at regardless of whether suggestions were found
                // This prevents re-analyzing the same messages immediately
                await updateUserLastAnalyzed(user.id);

            } catch (error) {
                console.error(`Failed to process user ${user.id}:`, error);
            }
        }));
    }
}
