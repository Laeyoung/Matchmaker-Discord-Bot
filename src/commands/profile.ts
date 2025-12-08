import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { updateUser, getUser, getUserRecentLogs } from '../db';
import { AIService } from '../services/ai';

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
            const interests = interaction.options.getString('interests', true);
            const userId = interaction.user.id;
            const username = interaction.user.username;

            try {
                await updateUser(userId, username, role, interests);
                await interaction.reply({ content: '프로필이 성공적으로 업데이트되었습니다!', ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: '프로필 업데이트에 실패했습니다.', ephemeral: true });
            }
        } else if (interaction.options.getSubcommand() === 'auto-tag') {
            await interaction.deferReply({ ephemeral: true });
            const userId = interaction.user.id;
            const username = interaction.user.username;

            try {
                // 1. Get current user data
                const user = await getUser(userId);
                const currentRole = user?.role || '';
                const currentInterests = user?.interests || '';

                // 2. Fetch recent logs
                const logs = await getUserRecentLogs(userId, 100);
                if (logs.length < 5) { // Lower threshold for manual trigger than background job
                    await interaction.editReply("분석할 최근 메시지가 충분하지 않습니다. 대화를 좀 더 나눠보세요!");
                    return;
                }

                const messages = logs.map(l => l.content);

                // 3. Ask AI
                const suggestions = await AIService.suggestInterests(messages, currentInterests);

                if (suggestions.length === 0) {
                    await interaction.editReply("최근 메시지를 분석했지만 새로운 관심사를 찾지 못했습니다.");
                    return;
                }

                // 4. Merge and Update
                // valid CSV string
                const existingList = currentInterests.split(',').map(s => s.trim()).filter(s => s.length > 0);
                // Filter out duplicates (case-insensitive check might be better but simple strict check for now)
                const newTags = suggestions.filter(s => !existingList.includes(s));

                if (newTags.length === 0) {
                    await interaction.editReply("관심사 주제를 찾았지만, 이미 프로필에 등록되어 있습니다!");
                    return;
                }

                const updatedInterests = [...existingList, ...newTags].join(', ');

                await updateUser(userId, username, currentRole, updatedInterests);
                await interaction.editReply(`✅ 프로필이 업데이트되었습니다! 추가됨: **${newTags.join(', ')}**`);

            } catch (error) {
                console.error("Error in auto-tag:", error);
                await interaction.editReply("프로필을 분석하는 동안 문제가 발생했습니다.");
            }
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

                const embed = new EmbedBuilder()
                    .setTitle(`${user.username || '사용자'}님의 프로필`)
                    .setColor(0x0099FF)
                    .addFields(
                        { name: '역할', value: user.role || '*역할 없음*' },
                        { name: '관심사', value: user.interests || '*관심사 없음*' },
                        { name: '최근 분석', value: user.last_analyzed_at ? new Date(user.last_analyzed_at).toLocaleString('ko-KR') : '없음' }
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
