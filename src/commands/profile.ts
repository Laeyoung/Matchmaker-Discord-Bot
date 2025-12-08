import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { updateUser, getUser, getUserRecentLogs } from '../db';
import { AIService } from '../services/ai';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('Manage your profile')
        .addSubcommand(subcommand =>
            subcommand
                .setName('update')
                .setDescription('Update your bio and interests')
                .addStringOption(option => option.setName('bio').setDescription('A short bio about yourself').setRequired(true))
                .addStringOption(option => option.setName('interests').setDescription('Comma separated interests (e.g. AI, Gaming, Hiking)').setRequired(true))
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('auto-tag')
                .setDescription('Analyze your recent messages and auto-update your interests using AI')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View your current profile')
        ),
    async execute(interaction: ChatInputCommandInteraction) {
        if (interaction.options.getSubcommand() === 'update') {
            const bio = interaction.options.getString('bio', true);
            const interests = interaction.options.getString('interests', true);
            const userId = interaction.user.id;
            const username = interaction.user.username;

            try {
                await updateUser(userId, username, bio, interests);
                await interaction.reply({ content: 'Profile updated successfully!', ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: 'Failed to update profile.', ephemeral: true });
            }
        } else if (interaction.options.getSubcommand() === 'auto-tag') {
            await interaction.deferReply({ ephemeral: true });
            const userId = interaction.user.id;
            const username = interaction.user.username;

            try {
                // 1. Get current user data
                const user = await getUser(userId);
                const currentBio = user?.bio || '';
                const currentInterests = user?.interests || '';

                // 2. Fetch recent logs
                const logs = await getUserRecentLogs(userId, 100);
                if (logs.length < 5) { // Lower threshold for manual trigger than background job
                    await interaction.editReply("You haven't sent enough messages recently for me to analyze. Chat a bit more!");
                    return;
                }

                const messages = logs.map(l => l.content);

                // 3. Ask AI
                const suggestions = await AIService.suggestInterests(messages, currentInterests);

                if (suggestions.length === 0) {
                    await interaction.editReply("I analyzed your recent messages but didn't find any strong new signals for new interests right now.");
                    return;
                }

                // 4. Merge and Update
                // valid CSV string
                const existingList = currentInterests.split(',').map(s => s.trim()).filter(s => s.length > 0);
                // Filter out duplicates (case-insensitive check might be better but simple strict check for now)
                const newTags = suggestions.filter(s => !existingList.includes(s));

                if (newTags.length === 0) {
                    await interaction.editReply("I found some topics, but you already have them in your interests!");
                    return;
                }

                const updatedInterests = [...existingList, ...newTags].join(', ');

                await updateUser(userId, username, currentBio, updatedInterests);
                await interaction.editReply(`✅ I've updated your profile! Added: **${newTags.join(', ')}**`);

            } catch (error) {
                console.error("Error in auto-tag:", error);
                await interaction.editReply("Something went wrong while analyzing your profile.");
            }
        } else if (interaction.options.getSubcommand() === 'view') {
            await interaction.deferReply({ ephemeral: true });
            const userId = interaction.user.id;

            try {
                const user = await getUser(userId);

                if (!user) {
                    await interaction.editReply({
                        content: "You don't have a profile yet. Use `/profile update` to create one!",
                    });
                    return;
                }

                const embed = new EmbedBuilder()
                    .setTitle(`${user.username || 'User'}'s Profile`)
                    .setColor(0x0099FF)
                    .addFields(
                        { name: 'Bio', value: user.bio || '*No bio set*' },
                        { name: 'Interests', value: user.interests || '*No interests set*' },
                        { name: 'Last Analyzed', value: user.last_analyzed_at ? new Date(user.last_analyzed_at).toLocaleString() : 'Never' }
                    )
                    .setTimestamp();

                await interaction.editReply({ embeds: [embed] });

            } catch (error) {
                console.error("Error in profile view:", error);
                await interaction.editReply("Failed to load profile.");
            }
        }
    },
};
