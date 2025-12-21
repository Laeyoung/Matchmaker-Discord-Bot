import cron from 'node-cron';
import { Client, EmbedBuilder } from 'discord.js';
import { getUsersToAnalyze, getUserRecentLogs, updateUserLastAnalyzed } from '../db';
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

async function runAutoTagging(client: Client) {
    // Optimization: Only fetch users who haven't been analyzed in the last 7 days.
    // Fetch up to 50 users per run to avoid rate limits and timeouts.
    const users = await getUsersToAnalyze(50, 7);
    console.log(`Found ${users.length} users needing analysis.`);

    for (const user of users) {
        // user.last_analyzed_at check is implicit in the query now.

        try {
            // Fetch recent messages
            const logs = await getUserRecentLogs(user.id, 100);

            // Require a minimum amount of activity to analyze
            if (logs.length < 20) continue;

            const messages = logs.map(l => l.content);
            const currentInterests = user.interests || '';

            // Ask AI for suggestions
            const suggestions = await AIService.suggestInterests(messages, currentInterests);

            if (suggestions.length > 0) {
                // Fetch the Discord User to DM
                const discordUser = await client.users.fetch(user.id);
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

                    await discordUser.send({ embeds: [embed] });
                    console.log(`Sent suggestions to User ${user.id}: ${suggestions.join(', ')}`);
                }
            }

            // Update last_analyzed_at regardless of whether suggestions were found
            // This prevents re-analyzing the same messages immediately
            await updateUserLastAnalyzed(user.id);

        } catch (error) {
            console.error(`Failed to process user ${user.id}:`, error);
        }
    }
}
