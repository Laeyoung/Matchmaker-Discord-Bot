import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { getAllUsers, getRecentLogs } from '../db';
import { AIService } from '../services/ai';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('match')
        .setDescription('Find people or conversations')
        .addSubcommand(subcommand =>
            subcommand
                .setName('people')
                .setDescription('Find people with specific interests')
                .addStringOption(option => option.setName('topic').setDescription('What are you looking for?').setRequired(true))
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('lounge')
                .setDescription('Get a summary of what is happening in this channel')
        ),
    async execute(interaction: ChatInputCommandInteraction) {
        if (interaction.options.getSubcommand() === 'people') {
            await interaction.deferReply({ ephemeral: true });
            const topic = interaction.options.getString('topic', true);

            const allUsers = await getAllUsers();
            // Filter out empty profiles if needed, or let AI handle it.
            // We pass formatted profiles to AI
            const profiles = allUsers.map((u: any) => ({
                id: u.id,
                bio: u.bio || '',
                interests: u.interests || ''
            }));

            const matchedIds = await AIService.matchPeople(topic, profiles);

            if (matchedIds.length === 0) {
                await interaction.editReply('No matching profiles found.');
                return;
            }

            const mentions = matchedIds.map(id => `<@${id}>`).join(', ');
            await interaction.editReply(`Here are some people interested in **${topic}**: ${mentions}`);
        } else if (interaction.options.getSubcommand() === 'lounge') {
            await interaction.deferReply();
            const logs = await getRecentLogs(interaction.channelId, 50);
            if (logs.length === 0) {
                await interaction.editReply("It's quiet here. No recent messages found.");
                return;
            }

            const logTexts = logs.map((l: any) => `${l.user_name}: ${l.content}`);
            const summary = await AIService.summarizeChat(logTexts);

            await interaction.editReply(`**Current Vibe**: ${summary}`);
        }
    },
};
