import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { getAllUsers, getRecentLogs } from '../db';
import { AIService } from '../services/ai';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('match')
        .setDescription('사람이나 대화를 찾습니다')
        .addSubcommand(subcommand =>
            subcommand
                .setName('people')
                .setDescription('특정 관심사를 가진 사람들을 찾습니다')
                .addStringOption(option => option.setName('topic').setDescription('어떤 주제를 찾고 계신가요?').setRequired(true))
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('lounge')
                .setDescription('현재 채널의 대화 요약을 확인합니다')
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
                role: u.role || '',
                interests: u.interests || ''
            }));

            const matchedIds = await AIService.matchPeople(topic, profiles);

            if (matchedIds.length === 0) {
                await interaction.editReply('일치하는 프로필을 찾을 수 없습니다.');
                return;
            }

            const mentions = matchedIds.map(id => `<@${id}>`).join(', ');
            await interaction.editReply(`**${topic}**에 관심 있는 분들을 찾았습니다: ${mentions}`);
        } else if (interaction.options.getSubcommand() === 'lounge') {
            await interaction.deferReply();
            const logs = await getRecentLogs(interaction.channelId, 50);
            if (logs.length === 0) {
                await interaction.editReply("너무 조용하네요. 최근 대화가 없습니다.");
                return;
            }

            const logTexts = logs.map((l: any) => `${l.user_name}: ${l.content}`);
            const summary = await AIService.summarizeChat(logTexts);

            await interaction.editReply(`**현재 분위기**: ${summary}`);
        }
    },
};
