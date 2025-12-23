import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { getAllUsers, getRecentLogs, getUser } from '../db';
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
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('auto')
                .setDescription('나와 비슷한 관심사를 가진 사람들을 자동으로 찾습니다')
        ),
    async execute(interaction: ChatInputCommandInteraction) {
        if (interaction.options.getSubcommand() === 'people') {
            await interaction.deferReply({ ephemeral: true });
            const topic = interaction.options.getString('topic', true);

            const allUsers = await getAllUsers();
            const profiles = allUsers.map((u: any) => ({
                id: u.id,
                role: u.role || '',
                interests: u.interests || ''
            }));

            try {
                const matchedIds = await AIService.matchPeople(topic, profiles);

                if (matchedIds.length === 0) {
                    const embed = new EmbedBuilder()
                        .setTitle('매칭 결과 없음')
                        .setDescription(`아쉽게도 **${topic}** 관련 프로필을 찾지 못했어요. 😢\n조금 더 넓은 주제로 검색해보시거나, 다른 키워드를 시도해보세요!`)
                        .setColor(0x95A5A6); // Gray
                    await interaction.editReply({ embeds: [embed] });
                    return;
                }

                const mentions = matchedIds.map(id => `<@${id}>`).join(', ');
                const embed = new EmbedBuilder()
                    .setTitle(`"${topic}" 매칭 결과`)
                    .setDescription(`**${topic}**에 관심 있는 분들을 찾았습니다!`)
                    .addFields({ name: '매칭된 멤버', value: mentions })
                    .setColor(0x5865F2); // Blurple

                await interaction.editReply({ embeds: [embed] });
            } catch (error: any) {
                if (error.name === 'QuotaExceededError') {
                    await interaction.editReply("지금 AI 사용량이 많아 잠시 쉬고 있어요. 잠시 후 다시 시도해 주세요! (Quota Exceeded)");
                } else {
                    console.error(error);
                    await interaction.editReply("죄송합니다, 매칭 중에 문제가 발생했어요. 😵\n잠시 후 다시 시도해주시겠어요?");
                }
            }
        } else if (interaction.options.getSubcommand() === 'lounge') {
            await interaction.deferReply();
            const logs = await getRecentLogs(interaction.channelId, 50);
            if (logs.length === 0) {
                await interaction.editReply("너무 조용하네요. 최근 대화가 없습니다.");
                return;
            }

            const logTexts = logs.map((l: any) => `${l.user_name}: ${l.content}`);

            try {
                const summary = await AIService.summarizeChat(logTexts);

                const embed = new EmbedBuilder()
                    .setTitle('🍸 라운지 브리핑')
                    .setDescription(summary)
                    .setColor(0x00FF99) // Mint
                    .setFooter({ text: '최근 50개 메시지 기반 분석' })
                    .setTimestamp();

                await interaction.editReply({ embeds: [embed] });
            } catch (error: any) {
                if (error.name === 'QuotaExceededError') {
                    await interaction.editReply("지금 AI 사용량이 많아 잠시 쉬고 있어요. 잠시 후 다시 시도해 주세요! (Quota Exceeded)");
                } else {
                    console.error(error);
                    await interaction.editReply("죄송합니다, 요약을 생성하는 중에 문제가 발생했어요. 😵\n잠시 후 다시 시도해주시겠어요?");
                }
            }
        } else if (interaction.options.getSubcommand() === 'auto') {
            await interaction.deferReply({ ephemeral: true });

            const user = await getUser(interaction.user.id);
            if (!user || (!user.interests && !user.role)) {
                await interaction.editReply("프로필 정보가 부족해요! 먼저 `/profile update` 명령어로 본인을 소개해 주세요.");
                return;
            }

            const allUsers = await getAllUsers();
            const candidates = allUsers
                .filter((u: any) => u.id !== interaction.user.id)
                .map((u: any) => ({
                    id: u.id,
                    username: u.username || 'Unknown',
                    role: u.role || '',
                    interests: u.interests || ''
                }));

            if (candidates.length === 0) {
                await interaction.editReply("매칭할 다른 유저가 아직 없어요 ㅠㅠ");
                return;
            }

            try {
                const matchedIds = await AIService.matchSimilarUsers(
                    { role: user.role || '', interests: user.interests || '' },
                    candidates
                );

                if (matchedIds.length === 0) {
                    const embed = new EmbedBuilder()
                        .setTitle('매칭 결과 없음')
                        .setDescription("아직 비슷한 관심사를 가진 분을 찾지 못했어요. 😢\n`/profile update` 명령어로 프로필을 더 자세히 작성하면 매칭 확률이 올라가요!")
                        .setColor(0x95A5A6); // Gray
                    await interaction.editReply({ embeds: [embed] });
                    return;
                }

                const matchedProfiles = candidates.filter(c => matchedIds.includes(c.id));

                const embed = new EmbedBuilder()
                    .setTitle('💘 추천 매칭')
                    .setDescription(`**${interaction.user.username}**님과 관심사가 비슷한 분들을 찾았습니다!`)
                    .setColor(0xEB459E); // Pink

                matchedProfiles.forEach(p => {
                    const roleStr = p.role ? `(${p.role})` : '';
                    embed.addFields({
                        name: `${p.username} ${roleStr}`,
                        value: `관심사: ${p.interests || '없음'}`,
                        inline: false
                    });
                });

                await interaction.editReply({ embeds: [embed] });
            } catch (error: any) {
                if (error.name === 'QuotaExceededError') {
                    await interaction.editReply("지금 AI 사용량이 많아 잠시 쉬고 있어요. 잠시 후 다시 시도해 주세요! (Quota Exceeded)");
                } else {
                    console.error(error);
                    await interaction.editReply("죄송합니다, 매칭 중에 문제가 발생했어요. 😵\n잠시 후 다시 시도해주시겠어요?");
                }
            }
        }
    },
};
