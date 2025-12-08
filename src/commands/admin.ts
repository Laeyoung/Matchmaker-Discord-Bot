import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, TextChannel, Message, GuildTextBasedChannel, ChannelType, MessageFlags } from 'discord.js';
import { backfillLog } from '../db';
import { ProfileService } from '../services/profile';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('admin')
        .setDescription('관리자 전용 명령어입니다')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand
                .setName('backfill')
                .setDescription('최근 채팅 기록을 데이터베이스에 채워넣습니다')
                .addIntegerOption(option =>
                    option.setName('days')
                        .setDescription('가져올 기간 (일 단위, 기본값 7, 최대 365)')
                        .setMinValue(1)
                        .setMaxValue(365)
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('run-auto-tag-all')
                .setDescription('서버의 모든 유저에 대해 자동 태그 작업을 실행합니다 (오래 걸릴 수 있음)')
                .addIntegerOption(option =>
                    option.setName('days')
                        .setDescription('분석할 기간 (일 단위, 기본값 7, 최대 365)')
                        .setMinValue(1)
                        .setMaxValue(365)
                        .setRequired(false)
                )
        ),
    async execute(interaction: ChatInputCommandInteraction) {
        if (interaction.options.getSubcommand() === 'backfill') {
            await interaction.deferReply({ flags: MessageFlags.Ephemeral });

            const days = interaction.options.getInteger('days') || 7;
            const channel = interaction.channel;

            if (!channel || !channel.isTextBased() || channel.isDMBased()) {
                await interaction.editReply("텍스트 기반 채널에서만 사용할 수 있습니다.");
                return;
            }

            try {
                await interaction.editReply(`최근 ${days}일간의 대화를 가져오는 중입니다...`);
                // Safe to cast because we checked isTextBased and !isDMBased
                const count = await backfillChannel(channel as GuildTextBasedChannel, days);
                await interaction.editReply(`✅ 완료! 최근 ${days}일간의 메시지 ${count}개를 저장했습니다.`);
            } catch (error) {
                console.error("Error in backfill:", error);
                await interaction.editReply("대화 기록을 가져오는 중 오류가 발생했습니다.");
            }

        } else if (interaction.options.getSubcommand() === 'run-auto-tag-all') {
            await interaction.deferReply({ flags: MessageFlags.Ephemeral });

            if (!interaction.guild) {
                await interaction.editReply("이 명령어는 서버 내에서만 실행할 수 있습니다.");
                return;
            }

            try {
                const days = interaction.options.getInteger('days') || 7;

                // --- Step 1: Auto-Backfill All Text Channels ---
                await interaction.editReply(`🔄 (1/2) 모든 채널의 최근 ${days}일 채팅 기록을 백업 중...`);

                const channels = await interaction.guild.channels.fetch();
                // Filter for any text-based channel (Text, News/Announcement, Voice, Thread)
                const textChannels = channels.filter(c => c && c.isTextBased() && !c.isDMBased()) as unknown as GuildTextBasedChannel[];

                let totalBackfilled = 0;
                let channelCount = 0;

                for (const channel of textChannels.values()) {
                    try {
                        const count = await backfillChannel(channel, days);
                        totalBackfilled += count;
                        channelCount++;
                        console.log(`Backfilled ${count} messages from ${channel.name}`);
                    } catch (err) {
                        console.error(`Failed to backfill channel ${channel.name}:`, err);
                    }
                }

                await interaction.editReply(`✅ (1/2) 백업 완료! ${channelCount}개 채널에서 총 ${totalBackfilled}개 메시지 저장.\n🔄 (2/2) 유저 분석 시작...`);

                // --- Step 2: Auto-Tag Users ---
                await interaction.editReply("서버 멤버를 가져오는 중...");
                const members = await interaction.guild.members.fetch();
                const totalMembers = members.size;
                let processedCount = 0;
                let updatedCount = 0;
                let skippedCount = 0;

                await interaction.editReply(`총 ${totalMembers}명의 유저를 찾았습니다. 분석을 시작합니다...`);

                for (const [id, member] of members) {
                    if (member.user.bot) continue;

                    try {
                        // Using false for manualTrigger to reduce spamming logs/warnings for skipped users
                        const result = await ProfileService.autoTagUser(id, member.user.username, false, days);

                        if (result.success) {
                            updatedCount++;
                        } else {
                            skippedCount++;
                        }

                        // Console log for detailed tracking
                        console.log(`[AutoTag] Processed: ${member.user.username} (${id}) | Success: ${result.success}`);

                    } catch (err) {
                        console.error(`Failed to auto-tag user ${id}:`, err);
                    }

                    processedCount++;

                    // Update progress every 10 users
                    if (processedCount % 10 === 0) {
                        await interaction.editReply(`진행 중... (${processedCount}/${totalMembers}) | 업데이트됨: ${updatedCount}`);
                    }

                    // Simple rate limit protection: 1 sec delay between calls
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

                await interaction.editReply(`✅ 모든 작업 완료!\n- 메시지 백업: ${totalBackfilled}개\n- 유저 분석: ${processedCount}명\n- **프로필 업데이트: ${updatedCount}명**`);

            } catch (error) {
                console.error("Error in run-auto-tag-all:", error);
                await interaction.editReply("작업 수행 중 오류가 발생했습니다.");
            }
        }
    },
};

// Helper function to backfill a single channel
async function backfillChannel(channel: GuildTextBasedChannel, days: number): Promise<number> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    let backfilledCount = 0;
    let lastId: string | undefined;
    let hasMore = true;

    while (hasMore) {
        const options: { limit: number; before?: string } = { limit: 100 };
        if (lastId) {
            options.before = lastId;
        }

        const messages = await channel.messages.fetch(options);
        if (messages.size === 0) {
            hasMore = false;
            break;
        }

        for (const msg of messages.values()) {
            if (msg.createdTimestamp < startDate.getTime()) {
                hasMore = false;
                continue;
            }

            if (msg.author.bot) continue;

            if (msg.createdAt >= startDate) {
                await backfillLog(
                    msg.guildId || '',
                    msg.channelId,
                    msg.author.id,
                    msg.author.username,
                    msg.content,
                    msg.createdAt,
                    msg.id // Pass the message ID
                );
                backfilledCount++;
            }
        }

        lastId = messages.last()?.id;

        if (messages.last()!.createdTimestamp < startDate.getTime()) {
            hasMore = false;
        }
    }
    return backfilledCount;
}
