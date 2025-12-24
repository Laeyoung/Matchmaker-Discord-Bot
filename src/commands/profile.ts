import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { updateUser, getUser, getUserRecentLogs } from '../db';
import { AIService } from '../services/ai';
import { ProfileService } from '../services/profile';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('프로필을 관리합니다')
        .addSubcommand(subcommand =>
            subcommand
                .setName('update')
                .setDescription('자기소개와 관심사를 업데이트합니다')
                .addStringOption(option =>
                    option.setName('role')
                        .setDescription('당신의 역할을 선택해주세요')
                        .setRequired(true)
                        .addChoices(
                            { name: '💼 문제 보유자', value: '💼 문제 보유자' },
                            { name: '🌈 연결자', value: '🌈 연결자' },
                            { name: '⚒️ 문제 해결자', value: '⚒️ 문제 해결자' }
                        )
                )
                .addStringOption(option => option.setName('interests').setDescription('관심사 (쉼표로 구분, 예: AI, 게임, 등산)').setRequired(true))
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('auto-tag')
                .setDescription('최근 메시지를 분석하여 관심사를 자동으로 업데이트합니다 (AI 사용)')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('현재 프로필을 확인합니다')
        ),
    async execute(interaction: ChatInputCommandInteraction) {
        if (interaction.options.getSubcommand() === 'update') {
            const role = interaction.options.getString('role', true);
            const rawInterests = interaction.options.getString('interests', true);

            // UX Polish: Clean up interests input (normalize separators to comma+space)
            const interests = rawInterests
                .split(',')
                .map(s => s.trim())
                .filter(s => s.length > 0)
                .join(', ');

            const userId = interaction.user.id;
            const username = interaction.user.username;

            // Security: Validate input length
            if (interests.length > 200) {
                await interaction.reply({ content: '관심사는 200자 이내로 입력해주세요.', ephemeral: true });
                return;
            }

            try {
                await updateUser(userId, username, role, interests);

                // UX Improvement: Show immediate feedback with formatted result
                const embed = new EmbedBuilder()
                    .setTitle('✅ 프로필이 업데이트되었습니다!')
                    .setColor(0x00FF00) // Green for success
                    .addFields(
                        { name: '역할', value: role, inline: true },
                        { name: '관심사', value: interests || '*없음*', inline: false }
                    );

                await interaction.reply({ embeds: [embed], ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: '프로필 업데이트에 실패했습니다.', ephemeral: true });
            }
        } else if (interaction.options.getSubcommand() === 'auto-tag') {
            await interaction.deferReply({ ephemeral: true });
            const userId = interaction.user.id;
            const username = interaction.user.username;

            const result = await ProfileService.autoTagUser(userId, username, true);
            await interaction.editReply(result.message);
        } else if (interaction.options.getSubcommand() === 'view') {
            await interaction.deferReply({ ephemeral: true });
            const userId = interaction.user.id;

            try {
                const user = await getUser(userId);

                if (!user) {
                    await interaction.editReply({
                        content: "아직 프로필이 없습니다. `/profile update` 명령어로 프로필을 생성해보세요!",
                    });
                    return;
                }

                const lastAnalyzed = user.last_analyzed_at
                    ? `<t:${Math.floor(new Date(user.last_analyzed_at).getTime() / 1000)}:R>`
                    : '*없음*';

                const embed = new EmbedBuilder()
                    .setTitle(`${user.username || '사용자'}님의 프로필`)
                    .setColor(0x0099FF)
                    .setThumbnail(interaction.user.displayAvatarURL())
                    .addFields(
                        { name: '역할', value: user.role || '*역할 없음*', inline: true },
                        { name: '최근 분석', value: lastAnalyzed, inline: true },
                        { name: '관심사', value: user.interests || '*관심사 없음*', inline: false }
                    )
                    .setTimestamp();

                await interaction.editReply({ embeds: [embed] });

            } catch (error) {
                console.error("Error in profile view:", error);
                await interaction.editReply("프로필을 불러오는데 실패했습니다.");
            }
        }
    },
};
