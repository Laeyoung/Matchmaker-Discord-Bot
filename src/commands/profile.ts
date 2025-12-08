import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { updateUser } from '../db';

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
        }
    },
};
